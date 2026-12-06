// ONE-TIME migration for a database that already holds data from before schools existed.
// Creates a school and attaches every existing row that has no school yet to it.
//
//   DEFAULT_SCHOOL_NAME="My School" DEFAULT_SCHOOL_CODE=MYSCH node scripts/backfillDefaultSchool.js
//
// Run it after deploying the version that adds schoolId (the server's startup
// sync adds the columns) and BEFORE anyone logs in: until then, existing users
// have no school and are refused with "not attached to a school".
// Safe to run again: it only touches rows whose schoolId is still empty.
// Take a database backup first.
import dotenv from "dotenv";
import { Op } from "sequelize";
import sequelize from "../src/config/database.js";
import {
  School,
  User,
  Student,
  Teacher,
  SchoolClass,
  Subject,
  Attendance,
  Result,
} from "../src/models/index.js";
import { runUnscoped } from "../src/utils/tenantContext.js";

dotenv.config();

async function main() {
  const name = process.env.DEFAULT_SCHOOL_NAME || "Default School";
  const code = (process.env.DEFAULT_SCHOOL_CODE || "DEFAULT").trim().toUpperCase();

  await sequelize.authenticate();

  await sequelize.transaction(async (transaction) => {
    const [school, created] = await School.findOrCreate({
      where: { code },
      defaults: { name },
      transaction,
    });
    console.log(`${created ? "Created" : "Using existing"} school "${school.name}" (${school.code}).`);

    const tables = [
      ["users", User, { schoolId: null, role: { [Op.ne]: "super_admin" } }],
      ["students", Student, { schoolId: null }],
      ["teachers", Teacher, { schoolId: null }],
      ["classes", SchoolClass, { schoolId: null }],
      ["subjects", Subject, { schoolId: null }],
      ["attendance", Attendance, { schoolId: null }],
      ["results", Result, { schoolId: null }],
    ];

    for (const [label, Model, where] of tables) {
      const [count] = await Model.update(
        { schoolId: school.id },
        { where, transaction }
      );
      console.log(`  ${label}: ${count} row(s) attached`);
    }
  });

  console.log("Done.");
}

// maintenance script: deliberately not limited to one school
runUnscoped(main)
  .catch((error) => {
    console.error(`Failed (nothing was changed): ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
