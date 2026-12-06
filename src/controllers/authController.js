import { loginUser, changePassword } from "../services/authService.js"

// Login an existing user
export const login = async(req, res, next) => {
  try {
    const result = await loginUser(req.body)

    return res.status(200).json({success: true, message: "Login successful.", data: result })
  } catch (error) {
    next(error)
  }
}

// Change the logged-in user's password
export const updatePassword = async(req, res, next) => {
  try {
    await changePassword(req.user.id, req.body)

    return res.status(200).json({ success: true, message: "Password changed successfully." })
  } catch (error) {
    next(error)
  }
}
