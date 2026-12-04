import { fn, col, where } from "sequelize";
import Student from "../models/studentModel.js";
import SchoolClass from "../models/classModel.js";
import User from "../models/userModel.js";

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// The student record that belongs to a logged-in user (null if not linked)
export async function getStudentByUserId(userId) {
  return await Student.findOne({
    where: { userId },
    include: [{ model: SchoolClass, attributes: ["id", "name", "arm"] }],
  });
}

// Admin: connect a student record to an existing user account (matched by email)
export async function linkStudentAccount(studentId, email) {
  const student = await Student.findByPk(studentId);
  if (!student) throw httpError("Student not found.", 404);

  // Case-insensitive match; the validator has already normalized the email
  // the same way registration does
  const user = await User.findOne({
    where: where(fn("lower", col("email")), email.trim().toLowerCase()),
  });
  if (!user) throw httpError("No user account was found with that email.", 404);

  if (user.role !== "student") {
    throw httpError("That account does not have the student role.", 400);
  }

  const alreadyUsed = await Student.findOne({ where: { userId: user.id } });
  if (alreadyUsed && alreadyUsed.id !== student.id) {
    throw httpError("That account is already linked to another student.", 409);
  }

  if (student.userId && student.userId !== user.id) {
    throw httpError(
      "This student is already linked to a different account. Unlink it first.",
      409
    );
  }

  await student.update({ userId: user.id });
  return student;
}

// Admin: disconnect a student record from its account
export async function unlinkStudentAccount(studentId) {
  const student = await Student.findByPk(studentId);
  if (!student) throw httpError("Student not found.", 404);

  await student.update({ userId: null });
  return student;
}
