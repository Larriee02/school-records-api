import { body } from "express-validator";

// Login normalizes the email a person types (lower-case, and for some providers
// dots and +tags are removed) BEFORE looking the account up. An account must
// therefore be stored under that same normalized form. This helper runs the
// exact same sanitizer, so it can never drift from the login validators.
// Returns the normalized email, or null if it is not a valid email.
export async function normalizeLoginEmail(raw) {
  const fakeRequest = { body: { email: raw } };
  await body("email").trim().isEmail().normalizeEmail().run(fakeRequest);
  const value = fakeRequest.body.email;
  return typeof value === "string" && value.includes("@") ? value : null;
}
