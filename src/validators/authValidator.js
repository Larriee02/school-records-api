import { body } from "express-validator"

//validation rules for user login
export const loginValidator = [
    body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),

    body("password")
    .notEmpty()
    .withMessage("Provide a valid password")
]

//validation rules for changing your own password
export const changePasswordValidator = [
    body("currentPassword")
    .notEmpty()
    .withMessage("Current password is required"),

    body("newPassword")
    .isLength({ min: 8 })
    .withMessage("New password must be at least 8 characters long")
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage("New password must be different from the current password"),
]
