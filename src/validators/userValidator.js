import { body, param, query } from "express-validator";

// A school admin may only create teacher and student accounts
export const createUserValidator = [
  body("firstName").trim().notEmpty().withMessage("First name is required."),

  body("lastName").trim().notEmpty().withMessage("Last name is required."),

  body("email")
    .trim()
    .isEmail()
    .withMessage("Provide a valid email address.")
    .normalizeEmail(),

  // Optional: when omitted the server generates one and returns it once
  body("password")
    .optional()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long."),

  body("role")
    .isIn(["teacher", "student"])
    .withMessage("Role must be teacher or student."),
];

export const listUsersValidator = [
  query("role")
    .optional()
    .isIn(["admin", "teacher", "student"])
    .withMessage("Role must be admin, teacher or student."),
];

export const resetUserPasswordValidator = [
  param("id").isUUID().withMessage("Invalid user ID."),

  body("newPassword")
    .optional()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long."),
];
