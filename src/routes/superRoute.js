/**
 * @swagger
 * tags:
 *   - name: Super Admin
 *     description: Platform management of schools and their admins (super_admin only)
 *
 * /api/v1/super/schools:
 *   post:
 *     summary: Create a school (optionally with its first admin, atomically)
 *     description: If code is omitted one is generated from the name. If an admin object is sent, the school and the admin are created together or not at all. A generated admin password is returned once as temporaryPassword.
 *     tags: [Super Admin]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               code: { type: string, description: "2-20 letters, numbers or hyphens; stored upper-case" }
 *               email: { type: string, format: email }
 *               phone: { type: string }
 *               address: { type: string }
 *               admin:
 *                 type: object
 *                 required: [firstName, lastName, email]
 *                 properties:
 *                   firstName: { type: string }
 *                   lastName: { type: string }
 *                   email: { type: string, format: email }
 *                   password: { type: string, minLength: 8 }
 *     responses:
 *       201: { description: School created }
 *       400: { description: Invalid data }
 *       409: { description: Code or admin email already exists }
 *   get:
 *     summary: List all schools with counts
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: status, in: query, schema: { type: string, enum: [active, suspended] } }
 *       - { name: search, in: query, description: "Matches name or code", schema: { type: string } }
 *     responses:
 *       200: { description: Schools with counts of admins, teachers, students and classes }
 *
 * /api/v1/super/schools/{id}:
 *   get:
 *     summary: Get one school with counts and its admins
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: School retrieved }
 *       404: { description: School not found }
 *   put:
 *     summary: Edit a school
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: School updated }
 *       404: { description: School not found }
 *       409: { description: Code already exists }
 *   delete:
 *     summary: PERMANENTLY delete a school and all its data
 *     description: The school must be suspended first and the body must repeat the school's exact name. Deletes every user, teacher, student, class, subject, attendance record and result of that school. Cannot be undone.
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [confirmName]
 *             properties:
 *               confirmName: { type: string }
 *     responses:
 *       200: { description: School deleted; returns how many rows were removed }
 *       400: { description: Name does not match }
 *       404: { description: School not found }
 *       409: { description: School is not suspended }
 *
 * /api/v1/super/schools/{id}/suspend:
 *   patch:
 *     summary: Suspend a school (reversible)
 *     description: Its users are refused immediately, even with a valid token. No data is deleted.
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: School suspended }
 *       404: { description: School not found }
 *
 * /api/v1/super/schools/{id}/reactivate:
 *   patch:
 *     summary: Reactivate a suspended school
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: School reactivated }
 *       404: { description: School not found }
 *
 * /api/v1/super/schools/{id}/admins:
 *   get:
 *     summary: List a school's admins
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Admins retrieved }
 *   post:
 *     summary: Create an admin for a school
 *     description: The role is always admin. Without a password one is generated and returned once as temporaryPassword.
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       201: { description: Admin created }
 *       404: { description: School not found }
 *       409: { description: Email already exists }
 *
 * /api/v1/super/schools/{id}/admins/{userId}/reset-password:
 *   post:
 *     summary: Reset a school admin's password
 *     description: Sets newPassword, or generates one and returns it once as temporaryPassword.
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *       - { name: userId, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Password reset }
 *       404: { description: Admin not found in this school }
 *
 * /api/v1/super/schools/{id}/admins/{userId}:
 *   delete:
 *     summary: Remove an admin from a school
 *     description: Deletes that admin login. A school must keep at least one admin.
 *     tags: [Super Admin]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *       - { name: userId, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Admin removed }
 *       404: { description: Admin not found in this school }
 *       409: { description: Cannot remove the last admin }
 */

import { Router } from "express";
import {
  createSchool, listSchools, getSchool, updateSchool, suspendSchool, reactivateSchool, deleteSchool,
  listAdmins, createAdmin, resetAdminPassword, removeAdmin,
} from "../controllers/superController.js";
import {
  createSchoolValidator, updateSchoolValidator, listSchoolsValidator, idParamValidator,
  createAdminValidator, resetPasswordValidator, adminParamValidator, deleteSchoolValidator,
} from "../validators/schoolValidator.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { authenticateUser } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

// Everything under /super is for the platform's super admin only
router.use(authenticateUser, authorizeRoles("super_admin"));

router.post("/schools", createSchoolValidator, validateRequest, createSchool);
router.get("/schools", listSchoolsValidator, validateRequest, listSchools);
router.get("/schools/:id", idParamValidator, validateRequest, getSchool);
router.put("/schools/:id", updateSchoolValidator, validateRequest, updateSchool);
router.delete("/schools/:id", deleteSchoolValidator, validateRequest, deleteSchool);

router.patch("/schools/:id/suspend", idParamValidator, validateRequest, suspendSchool);
router.patch("/schools/:id/reactivate", idParamValidator, validateRequest, reactivateSchool);

router.get("/schools/:id/admins", idParamValidator, validateRequest, listAdmins);
router.post("/schools/:id/admins", createAdminValidator, validateRequest, createAdmin);
router.post("/schools/:id/admins/:userId/reset-password", resetPasswordValidator, validateRequest, resetAdminPassword);
router.delete("/schools/:id/admins/:userId", adminParamValidator, validateRequest, removeAdmin);

export default router;
