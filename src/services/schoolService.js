import { Op } from "sequelize";
import sequelize from "../config/database.js";
import School from "../models/schoolModel.js";
import { User, Student, Teacher, SchoolClass, Subject, Attendance, Result } from "../models/index.js";
import { hashPassword } from "../utils/hashPassword.js";
import { generatePassword } from "../utils/generatePassword.js";

// Everything here is called by the SUPER ADMIN only (routes are closed to every
// other role). authenticateUser runs a super admin's request unscoped, so these
// queries deliberately see all schools.

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

const publicSchool = (school) => school.toJSON();

async function getSchoolOrThrow(id, options = {}) {
  const school = await School.findByPk(id, options);
  if (!school) throw httpError("School not found.", 404);
  return school;
}

// "Government High School, Buea" -> "GOVERNMENT-HIGH-SCHOOL-BUE" (max 20), made unique with -2, -3...
async function generateUniqueCode(name, transaction) {
  let base = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 16)
    .replace(/-+$/g, "");
  if (base.length < 2) base = "SCHOOL";

  let code = base;
  for (let n = 2; await School.findOne({ where: { code }, transaction }); n++) {
    code = `${base}-${n}`;
  }
  return code;
}

async function countsFor(schoolId) {
  const where = { schoolId };
  const [admins, teachers, students, classes, subjects] = await Promise.all([
    User.count({ where: { ...where, role: "admin" } }),
    Teacher.count({ where }),
    Student.count({ where }),
    SchoolClass.count({ where }),
    Subject.count({ where }),
  ]);
  return { admins, teachers, students, classes, subjects };
}

// counts for every school in a handful of grouped queries
async function countsForAll() {
  const grouped = async (Model, where) =>
    new Map((await Model.count({ where, group: ["schoolId"] })).map((r) => [r.schoolId, Number(r.count)]));

  const [admins, teachers, students, classes] = await Promise.all([
    grouped(User, { role: "admin" }),
    grouped(Teacher),
    grouped(Student),
    grouped(SchoolClass),
  ]);

  return (id) => ({
    admins: admins.get(id) ?? 0,
    teachers: teachers.get(id) ?? 0,
    students: students.get(id) ?? 0,
    classes: classes.get(id) ?? 0,
  });
}

// Create an admin login for a school (role is fixed to "admin"; nothing the client sends can change that)
async function createAdminUser(schoolId, { firstName, lastName, email, password }, transaction) {
  // Emails are unique across ALL schools
  const existing = await User.findOne({ where: { email }, transaction });
  if (existing) throw httpError("Email already exists.", 409);

  const plain = password || generatePassword();

  const user = await User.create(
    {
      firstName,
      lastName,
      email,
      password: await hashPassword(plain),
      role: "admin",
      schoolId,
    },
    { transaction }
  );

  const json = user.toJSON();
  delete json.password;

  return { user: json, ...(password ? {} : { temporaryPassword: plain }) };
}

// ---------------------------------------------------------------- schools

export async function createSchool({ name, code, email, phone, address, admin }) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const finalCode = code || (await generateUniqueCode(name, transaction));

      if (code && (await School.findOne({ where: { code: finalCode }, transaction }))) {
        throw httpError("A school with this code already exists.", 409);
      }

      const school = await School.create(
        { name, code: finalCode, email: email || null, phone: phone || null, address: address || null },
        { transaction }
      );

      // Created in the same transaction: if the admin cannot be created
      // (for example the email is taken) the school is not created either.
      const adminResult = admin ? await createAdminUser(school.id, admin, transaction) : null;

      return { school: publicSchool(school), ...(adminResult ? { admin: adminResult } : {}) };
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      throw httpError("A school with this code already exists.", 409);
    }
    throw error;
  }
}

export async function listSchools({ status, search } = {}) {
  const where = {};
  if (status) where.status = status;
  if (search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { code: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const [schools, counts] = await Promise.all([
    School.findAll({ where, order: [["name", "ASC"]] }),
    countsForAll(),
  ]);

  return schools.map((s) => ({ ...publicSchool(s), counts: counts(s.id) }));
}

export async function getSchool(id) {
  const school = await getSchoolOrThrow(id);
  const [counts, admins] = await Promise.all([countsFor(id), listAdmins(id)]);
  return { ...publicSchool(school), counts, admins };
}

export async function updateSchool(id, data) {
  const school = await getSchoolOrThrow(id);

  const changes = {};
  for (const field of ["name", "code", "email", "phone", "address"]) {
    if (data[field] !== undefined) changes[field] = data[field] === "" ? null : data[field];
  }
  if (changes.name === null) throw httpError("School name cannot be empty.", 400);
  if (changes.code === null) throw httpError("School code cannot be empty.", 400);

  if (changes.code && changes.code !== school.code) {
    if (await School.findOne({ where: { code: changes.code } })) {
      throw httpError("A school with this code already exists.", 409);
    }
  }

  await school.update(changes);
  return publicSchool(school);
}

// Suspend: the school's users are refused immediately (authMiddleware and login check the status). Nothing is deleted.
export async function setSchoolStatus(id, status) {
  const school = await getSchoolOrThrow(id);
  await school.update({ status });
  return publicSchool(school);
}

// PERMANENT. Removes the school and, through ON DELETE CASCADE, every user,
// teacher, student, class, subject, attendance record and result it owns.
export async function deleteSchool(id, confirmName) {
  const school = await getSchoolOrThrow(id);

  if (school.status !== "suspended") {
    throw httpError("Suspend the school before deleting it permanently.", 409);
  }

  if (confirmName.trim() !== school.name) {
    throw httpError("The name you typed does not match the school's name.", 400);
  }

  const counts = await countsFor(id);
  const [users, attendance, results] = await Promise.all([
    User.count({ where: { schoolId: id } }),
    Attendance.count({ where: { schoolId: id } }),
    Result.count({ where: { schoolId: id } }),
  ]);

  await school.destroy();

  return { deleted: { school: school.name, users, attendance, results, ...counts } };
}

// ---------------------------------------------------------------- school admins

export async function listAdmins(schoolId) {
  await getSchoolOrThrow(schoolId);
  return await User.findAll({
    where: { schoolId, role: "admin" },
    attributes: { exclude: ["password"] },
    order: [["createdAt", "ASC"]],
  });
}

export async function createAdmin(schoolId, data) {
  await getSchoolOrThrow(schoolId);
  return await createAdminUser(schoolId, data);
}

async function getAdminOrThrow(schoolId, userId) {
  const admin = await User.findOne({ where: { id: userId, schoolId, role: "admin" } });
  if (!admin) throw httpError("Admin not found in this school.", 404);
  return admin;
}

export async function resetAdminPassword(schoolId, userId, newPassword) {
  const admin = await getAdminOrThrow(schoolId, userId);
  const plain = newPassword || generatePassword();
  await admin.update({ password: await hashPassword(plain) });
  return newPassword ? {} : { temporaryPassword: plain };
}

export async function removeAdmin(schoolId, userId) {
  const admin = await getAdminOrThrow(schoolId, userId);

  const remaining = await User.count({ where: { schoolId, role: "admin" } });
  if (remaining <= 1) {
    throw httpError("A school must keep at least one admin. Create another admin first.", 409);
  }

  await admin.destroy();
}
