import crypto from "node:crypto";
import User from "../models/userModel.js";
import { hashPassword } from "../utils/hashPassword.js";
import { runUnscoped } from "../utils/tenantContext.js";

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// 12 random characters, shown to the admin once
function generatePassword() {
  return crypto.randomBytes(9).toString("base64url");
}

// A school admin creates a teacher or student login inside THEIR OWN school.
// The school comes from the caller (req.user), never from the request body.
export async function createSchoolUser(actor, { firstName, lastName, email, password, role }) {
  // Emails are unique across ALL schools, so this one check must not be school-scoped
  const existing = await runUnscoped(() => User.findOne({ where: { email } }));

  if (existing) {
    throw httpError("Email already exists.", 409);
  }

  const plainPassword = password || generatePassword();

  const user = await User.create({
    firstName,
    lastName,
    email,
    password: await hashPassword(plainPassword),
    role,
    schoolId: actor.schoolId,
  });

  const userResponse = user.toJSON();
  delete userResponse.password;

  return {
    user: userResponse,
    // Only present when the server generated the password
    ...(password ? {} : { temporaryPassword: plainPassword }),
  };
}

// Users of the caller's school (optionally one role)
export async function listSchoolUsers(schoolId, role) {
  return await User.findAll({
    where: { schoolId, ...(role ? { role } : {}) },
    attributes: { exclude: ["password"] },
    order: [["createdAt", "DESC"]],
  });
}

// A school admin resets the password of a teacher or student of THEIR school.
// (The user lookup is school-scoped, so another school's user is simply "not found".)
// Admin passwords are reset by the platform super admin only.
export async function resetSchoolUserPassword(userId, newPassword) {
  const user = await User.findByPk(userId);

  if (!user) {
    throw httpError("User not found.", 404);
  }

  if (user.role !== "teacher" && user.role !== "student") {
    throw httpError(
      "Admin passwords can only be reset by the platform administrator. Use Change password for your own account.",
      403
    );
  }

  const plain = newPassword || generatePassword();
  await user.update({ password: await hashPassword(plain) });

  return newPassword ? {} : { temporaryPassword: plain };
}
