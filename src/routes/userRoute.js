/**
 * @swagger
 * tags:
 *   - name: Users
 *     description: Login accounts inside a school (school admin only)
 *
 * /api/v1/users:
 *   post:
 *     summary: Create a teacher or student login in your school
 *     description: The new user always belongs to the caller's school. If no password is sent, one is generated and returned once as temporaryPassword.
 *     tags:
 *       - Users
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, role]
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *               role:
 *                 type: string
 *                 enum: [teacher, student]
 *     responses:
 *       201:
 *         description: User created
 *       400:
 *         description: Invalid data
 *       403:
 *         description: Only school admins can create users
 *       409:
 *         description: Email already exists
 *   get:
 *     summary: List the users of your school
 *     tags:
 *       - Users
 *     parameters:
 *       - name: role
 *         in: query
 *         required: false
 *         schema:
 *           type: string
 *           enum: [admin, teacher, student]
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       403:
 *         description: Only school admins can list users
 *
 * /api/v1/users/{id}/reset-password:
 *   post:
 *     summary: Reset a teacher's or student's password
 *     description: Admin only, inside your own school. Sets newPassword, or generates one and returns it once as temporaryPassword. Admin passwords can only be reset by the super admin.
 *     tags:
 *       - Users
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Password reset
 *       403:
 *         description: Target is an admin
 *       404:
 *         description: User not found in this school
 */

import { Router } from "express";
import { create, list, resetPassword } from "../controllers/userController.js";
import { createUserValidator, listUsersValidator, resetUserPasswordValidator } from "../validators/userValidator.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { authenticateUser } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = Router();

router.post(
  "/",
  authenticateUser,
  authorizeRoles("admin"),
  createUserValidator,
  validateRequest,
  create
);

router.get(
  "/",
  authenticateUser,
  authorizeRoles("admin"),
  listUsersValidator,
  validateRequest,
  list
);

router.post(
  "/:id/reset-password",
  authenticateUser,
  authorizeRoles("admin"),
  resetUserPasswordValidator,
  validateRequest,
  resetPassword
);

export default router;
