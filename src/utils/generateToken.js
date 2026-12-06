import jwt from "jsonwebtoken"
import dotenv from "dotenv"

dotenv.config()

export function generateToken(user){
    return jwt.sign(
        {
            //data stored in the token payload
            id: user.id,
            role: user.role,
            // null for the super admin. The server never trusts this value for
            // access decisions (authMiddleware re-reads it from the database);
            // it is only there so the frontend can see which school it is in.
            schoolId: user.schoolId ?? null
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    )
}
