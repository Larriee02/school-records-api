import { body, param, query } from "express-validator";

const CODE_RULE = /^[A-Za-z0-9-]{2,20}$/;

export const idParamValidator = [
  param("id").isUUID().withMessage("Invalid school ID."),
];

export const adminParamValidator = [
  param("id").isUUID().withMessage("Invalid school ID."),
  param("userId").isUUID().withMessage("Invalid user ID."),
];

const schoolFields = (required) => [
  required
    ? body("name").trim().notEmpty().withMessage("School name is required.")
    : body("name").optional().trim().notEmpty().withMessage("School name cannot be empty."),
  body("name").optional().isLength({ max: 120 }).withMessage("School name is too long."),

  body("code")
    .optional()
    .trim()
    .matches(CODE_RULE)
    .withMessage("Code must be 2 to 20 letters, numbers or hyphens.")
    .customSanitizer((value) => value.toUpperCase()),

  // Contact email of the school; NOT normalized (it is not a login)
  body("email").optional({ values: "falsy" }).trim().isEmail().withMessage("School email is not valid."),
  body("phone").optional({ values: "falsy" }).trim().isLength({ max: 30 }).withMessage("Phone number is too long."),
  body("address").optional({ values: "falsy" }).trim().isLength({ max: 255 }).withMessage("Address is too long."),
];

// First admin of the school. `when` (optional) makes the rules apply only if
// that condition holds; in express-validator .if() must come FIRST in the chain.
const adminFields = (prefix, when) => {
  const start = (field) => (when ? body(`${prefix}${field}`).if(when) : body(`${prefix}${field}`));
  return [
    start("firstName").trim().notEmpty().withMessage("Admin first name is required."),
    start("lastName").trim().notEmpty().withMessage("Admin last name is required."),
    start("email")
      .trim()
      .isEmail()
      .withMessage("A valid admin email is required.")
      .normalizeEmail(),
    body(`${prefix}password`)
      .optional()
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters long."),
  ];
};

export const createSchoolValidator = [
  ...schoolFields(true),
  body("admin").optional().isObject().withMessage("admin must be an object."),
  ...adminFields("admin.", body("admin").exists()),
];

export const updateSchoolValidator = [...idParamValidator, ...schoolFields(false)];

export const listSchoolsValidator = [
  query("status").optional().isIn(["active", "suspended"]).withMessage("Status must be active or suspended."),
  query("search").optional().isString().isLength({ max: 100 }),
];

export const createAdminValidator = [...idParamValidator, ...adminFields("")];

export const resetPasswordValidator = [
  ...adminParamValidator,
  body("newPassword")
    .optional()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long."),
];

export const deleteSchoolValidator = [
  ...idParamValidator,
  body("confirmName").isString().trim().notEmpty().withMessage("Type the school's name to confirm deletion."),
];
