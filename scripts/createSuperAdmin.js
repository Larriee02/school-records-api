// Creates (once) the platform's super admin. Run on the server, never through the API:
//
//   SUPER_ADMIN_EMAIL=you@example.com SUPER_ADMIN_PASSWORD='a-long-password' \
//   node scripts/createSuperAdmin.js
//
// Optional: SUPER_ADMIN_FIRST_NAME, SUPER_ADMIN_LAST_NAME.
// Safe to run again: it never changes an existing account.
// The server must have been started once so the tables (and the
// "super_admin" role value) exist.
import dotenv from "dotenv";
import { body } from "express-validator";
import sequelize from "../src/config/database.js";
import { User } from "../src/models/index.js";
import { hashPassword } from "../src/utils/hashPassword.js";
import { runUnscoped } from "../src/utils/tenantContext.js";

dotenv.config();

async function main() {
  const rawEmail = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!rawEmail || !password) {
    throw new Error("Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD.");
  }
  if (password.length < 12) {
    throw new Error("SUPER_ADMIN_PASSWORD must be at least 12 characters.");
  }

  // Login normalizes the email before looking it up, so store it the same way
  const fakeReq = { body: { email: rawEmail } };
  await body("email").isEmail().normalizeEmail().run(fakeReq);
  const email = fakeReq.body.email;
  if (!email || !email.includes("@")) {
    throw new Error("SUPER_ADMIN_EMAIL is not a valid email address.");
  }

  await sequelize.authenticate();

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    if (existing.role === "super_admin") {
      console.log(`Super admin ${email} already exists. Nothing changed.`);
    } else {
      throw new Error(
        `${email} already belongs to a ${existing.role}. Use a different email.`
      );
    }
    return;
  }

  await User.create({
    firstName: process.env.SUPER_ADMIN_FIRST_NAME || "Super",
    lastName: process.env.SUPER_ADMIN_LAST_NAME || "Admin",
    email,
    password: await hashPassword(password),
    role: "super_admin",
    schoolId: null,
  });

  console.log(`Super admin created: ${email}`);
}

// maintenance script: deliberately not limited to one school
runUnscoped(main)
  .catch((error) => {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
