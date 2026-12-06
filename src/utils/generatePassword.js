import crypto from "node:crypto";

// 12 random URL-safe characters (~72 bits). Shown to the person who asked for it once, never stored in plain text.
export function generatePassword() {
  return crypto.randomBytes(9).toString("base64url");
}
