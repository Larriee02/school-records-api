// ONE-TIME migration for stage B. Run it once on each database, AFTER the new
// backend has started at least once (the startup sync creates the new
// per-school unique indexes), and after the backfill.
//
//   node scripts/migratePerSchoolUniques.js
//
// What it does, in one transaction (all or nothing):
//  1. DROPS the old database-wide UNIQUE constraints on columns that must now
//     only be unique within one school:
//        classes.name, subjects.name, subjects.code, students.admissionNumber,
//        students.email, teachers.staffId, teachers.phone
//     (Without this, two schools still could not both have a class called
//     "JSS1" or an admission number "001".)
//  2. REMOVES duplicate copies of the UNIQUE constraints that must stay global
//     (users.email, schools.code, students.userId, teachers.userId), keeping one
//     of each. `sync({ alter: true })` adds another copy on every server start.
//
// Safe to run again. Prints what it changed. Take a backup first.
import dotenv from "dotenv";
import sequelize from "../src/config/database.js";

dotenv.config();

const DROP_ALL = [
  ["classes", "name"],
  ["subjects", "name"],
  ["subjects", "code"],
  ["students", "admissionNumber"],
  ["students", "email"],
  ["teachers", "staffId"],
  ["teachers", "phone"],
];

const KEEP_ONE = [
  ["users", "email"],
  ["schools", "code"],
  ["students", "userId"],
  ["teachers", "userId"],
];

// Every single-column UNIQUE constraint on table.column, oldest name first
async function singleColumnUniques(table, column, transaction) {
  const [rows] = await sequelize.query(
    `SELECT c.conname AS name
       FROM pg_constraint c
       JOIN pg_class t ON t.oid = c.conrelid
       JOIN pg_namespace n ON n.oid = t.relnamespace
       JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'u'
        AND array_length(c.conkey, 1) = 1
        AND n.nspname = current_schema()
        AND t.relname = :table
        AND a.attname = :column
      ORDER BY c.conname`,
    { replacements: { table, column }, transaction }
  );
  return rows.map((r) => r.name);
}

// Stand-alone unique indexes (not backing a constraint) on table.column
async function singleColumnUniqueIndexes(table, column, transaction) {
  const [rows] = await sequelize.query(
    `SELECT i.relname AS name
       FROM pg_index x
       JOIN pg_class i ON i.oid = x.indexrelid
       JOIN pg_class t ON t.oid = x.indrelid
       JOIN pg_namespace n ON n.oid = t.relnamespace
       JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = x.indkey[0]
      WHERE x.indisunique AND NOT x.indisprimary
        AND x.indnatts = 1 AND x.indpred IS NULL
        AND n.nspname = current_schema()
        AND t.relname = :table
        AND a.attname = :column
        AND NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conindid = x.indexrelid)
      ORDER BY i.relname`,
    { replacements: { table, column }, transaction }
  );
  return rows.map((r) => r.name);
}

async function main() {
  await sequelize.authenticate();

  await sequelize.transaction(async (transaction) => {
    for (const [table, column] of DROP_ALL) {
      for (const name of await singleColumnUniques(table, column, transaction)) {
        await sequelize.query(`ALTER TABLE "${table}" DROP CONSTRAINT "${name}"`, { transaction });
        console.log(`dropped  ${table}.${column}  ${name}`);
      }
      for (const name of await singleColumnUniqueIndexes(table, column, transaction)) {
        await sequelize.query(`DROP INDEX "${name}"`, { transaction });
        console.log(`dropped  ${table}.${column}  (index) ${name}`);
      }
    }

    for (const [table, column] of KEEP_ONE) {
      const names = await singleColumnUniques(table, column, transaction);
      for (const name of names.slice(1)) {
        await sequelize.query(`ALTER TABLE "${table}" DROP CONSTRAINT "${name}"`, { transaction });
        console.log(`removed duplicate  ${table}.${column}  ${name}  (kept ${names[0]})`);
      }
    }
  });

  console.log("Done.");
}

main()
  .catch((error) => {
    console.error(`Failed (nothing was changed): ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
