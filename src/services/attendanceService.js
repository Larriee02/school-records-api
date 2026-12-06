import Attendance from "../models/attendanceModel.js";
import Student from "../models/studentModel.js";
import sequelize from "../config/database.js";

// Mark attendance
export async function createAttendance(attendanceData) {
  const { studentId, date } = attendanceData;

  // Ensure the student exists
  const student = await Student.findByPk(studentId);

  if (!student) {
    const error = new Error("Student not found.");
    error.statusCode = 404;
    throw error;
  }

  // Prevent duplicate attendance for the same date
  const existingAttendance = await Attendance.findOne({ where: {studentId, date}});

  if (existingAttendance) {
    const error = new Error("Attendance has already been marked for this student on the selected date.");
    error.statusCode = 409;
    throw error;
  }

  return await Attendance.create(attendanceData);
}

// Get attendance records, optionally filtered by class and/or date
export async function getAllAttendance({ classId, date } = {}) {
  const where = {};
  if (date) where.date = date;

  const studentInclude = {
    model: Student,
    attributes: ["id", "firstName", "lastName", "admissionNumber", "classId"],
  };

  // Filtering by class means joining on Student and keeping only matching rows
  if (classId) {
    studentInclude.where = { classId };
    studentInclude.required = true;
  }

  return await Attendance.findAll({
    where,
    include: [studentInclude],
    order: [["date", "DESC"]],
  });
}

// Mark (or correct) attendance for many students on one date, atomically.
// Existing records for that date are updated, missing ones are created.
export async function bulkMarkAttendance({ date, records }) {
  // If a student appears twice, the last entry wins
  const latest = new Map(records.map((r) => [r.studentId, r.status]));
  const studentIds = [...latest.keys()];

  const students = await Student.findAll({
    where: { id: studentIds },
    attributes: ["id"],
  });

  if (students.length !== studentIds.length) {
    const error = new Error("One or more students were not found.");
    error.statusCode = 404;
    throw error;
  }

  return await sequelize.transaction(async (transaction) => {
    const existing = await Attendance.findAll({
      where: { date, studentId: studentIds },
      transaction,
    });
    const existingByStudent = new Map(existing.map((a) => [a.studentId, a]));

    let created = 0;
    let updated = 0;

    for (const [studentId, status] of latest) {
      const current = existingByStudent.get(studentId);

      if (!current) {
        await Attendance.create({ studentId, date, status }, { transaction });
        created++;
      } else if (current.status !== status) {
        await current.update({ status }, { transaction });
        updated++;
      }
    }

    return {
      date,
      created,
      updated,
      unchanged: latest.size - created - updated,
    };
  });
}

// Get attendance by ID
export async function getAttendanceById(id) {
  return await Attendance.findByPk(id, {
    include: [
        {
            model: Student,
            attributes: [
            "id",
            "firstName",
            "lastName",
            "admissionNumber",
            ]
        }
    ]
  });
}

// Get attendance history for one student
export async function getAttendanceByStudent(studentId) {
  return await Attendance.findAll({
    where: {
      studentId,
    },
    order: [["date", "DESC"]],
  });
}

// Update attendance
export async function updateAttendance(id, updatedData) {
  const attendance = await Attendance.findByPk(id);

  if (!attendance) {
    const error = new Error("Attendance record not found.");
    error.statusCode = 404;
    throw error;
  }

  // Only the status and the date may change. studentId is never accepted here:
  // moving a record to another student could point it at another school.
  const { status, date } = updatedData || {};
  const changes = {};
  if (status !== undefined) changes.status = status;
  if (date !== undefined) changes.date = date;

  await attendance.update(changes);

  return attendance;
}

// Delete attendance
export async function deleteAttendance(id) {
  const attendance = await Attendance.findByPk(id);

  if (!attendance) {
    const error = new Error("Attendance record not found.");
    error.statusCode = 404;
    throw error;
  }

  await attendance.destroy();
}

// Attendance history of the student linked to the logged-in user
export async function getAttendanceForUser(userId) {
  const student = await Student.findOne({
    where: { userId },
    attributes: ["id"],
  });

  if (!student) {
    const error = new Error(
      "No student record is linked to this account yet. Please contact the school administrator."
    );
    error.statusCode = 404;
    throw error;
  }

  return await Attendance.findAll({
    where: { studentId: student.id },
    order: [["date", "DESC"]],
  });
}
