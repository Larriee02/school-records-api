import { body, param } from "express-validator";

export const linkAccountValidator = [
  param("id").isUUID().withMessage("Invalid student ID."),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("A valid email is required.")
    .normalizeEmail(),
];

export const unlinkAccountValidator = [
  param("id").isUUID().withMessage("Invalid student ID."),
];
