import * as schools from "../services/schoolService.js";

const wrap = (handler, status = 200, message) => async (req, res, next) => {
  try {
    const data = await handler(req);
    return res.status(status).json({ success: true, ...(message ? { message } : {}), data });
  } catch (error) {
    next(error);
  }
};

export const createSchool = wrap((req) => schools.createSchool(req.body), 201, "School created successfully.");
export const listSchools = wrap((req) => schools.listSchools(req.query));
export const getSchool = wrap((req) => schools.getSchool(req.params.id));
export const updateSchool = wrap((req) => schools.updateSchool(req.params.id, req.body), 200, "School updated successfully.");
export const suspendSchool = wrap((req) => schools.setSchoolStatus(req.params.id, "suspended"), 200, "School suspended.");
export const reactivateSchool = wrap((req) => schools.setSchoolStatus(req.params.id, "active"), 200, "School reactivated.");
export const deleteSchool = wrap((req) => schools.deleteSchool(req.params.id, req.body.confirmName), 200, "School permanently deleted.");

export const listAdmins = wrap((req) => schools.listAdmins(req.params.id));
export const createAdmin = wrap((req) => schools.createAdmin(req.params.id, req.body), 201, "Admin created successfully.");
export const resetAdminPassword = wrap(
  (req) => schools.resetAdminPassword(req.params.id, req.params.userId, req.body.newPassword),
  200,
  "Password reset."
);
export const removeAdmin = wrap(async (req) => { await schools.removeAdmin(req.params.id, req.params.userId); return null; }, 200, "Admin removed.");
