import { body, query } from "express-validator";

// Validation rules for creating attendance
export const createAttendanceValidator = [
  body("studentId")
    .notEmpty()
    .withMessage("Student ID is required.")
    .isUUID()
    .withMessage("Student ID must be a valid UUID."),

  body("date")
    .notEmpty()
    .withMessage("Date is required.")
    .isISO8601()
    .withMessage("Date must be a valid date."),

  body("status")
    .notEmpty()
    .withMessage("Attendance status is required.")
    .isIn(["Present", "Absent", "Late"])
    .withMessage("Status must be Present, Absent, or Late."),
];

// Validation rules for updating attendance
export const updateAttendanceValidator = [
  body("date")
    .optional()
    .isISO8601()
    .withMessage("Date must be a valid date."),

  body("status")
    .optional()
    .isIn(["Present", "Absent", "Late"])
    .withMessage("Status must be Present, Absent, or Late.")
];

// Validation rules for bulk marking
export const bulkAttendanceValidator = [
  body("date")
    .notEmpty()
    .withMessage("Date is required.")
    .isISO8601()
    .withMessage("Date must be a valid date."),

  body("records")
    .isArray({ min: 1, max: 200 })
    .withMessage("Records must be an array of 1 to 200 entries."),

  body("records.*.studentId")
    .isUUID()
    .withMessage("Each record needs a valid student ID."),

  body("records.*.status")
    .isIn(["Present", "Absent", "Late"])
    .withMessage("Status must be Present, Absent, or Late."),
];

// Validation rules for the optional filters on GET /attendance
export const attendanceFilterValidator = [
  query("classId")
    .optional()
    .isUUID()
    .withMessage("classId must be a valid UUID."),

  query("date")
    .optional()
    .isISO8601()
    .withMessage("date must be a valid date."),
];
