import { createSchoolUser, listSchoolUsers, resetSchoolUserPassword } from "../services/userService.js";

// Create a teacher or student login in the admin's own school
export const create = async (req, res, next) => {
  try {
    const result = await createSchoolUser(req.user, req.body);

    return res.status(201).json({
      success: true,
      message: "User created successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// List the users of the admin's own school
export const list = async (req, res, next) => {
  try {
    const users = await listSchoolUsers(req.user.schoolId, req.query.role);

    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

// Reset a teacher's or student's password in the admin's own school
export const resetPassword = async (req, res, next) => {
  try {
    const result = await resetSchoolUserPassword(req.params.id, req.body.newPassword);

    return res.status(200).json({
      success: true,
      message: "Password reset.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
