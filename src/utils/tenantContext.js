import { AsyncLocalStorage } from "node:async_hooks";

// Who is running the current piece of code, as far as school data is concerned.
//
//   { schoolId: "<uuid>", unscoped: false }  a school user's request
//   { schoolId: null,     unscoped: true  }  deliberately NOT limited to one school
//                                            (login, the super admin, maintenance scripts)
//
// The tenant guard (models/tenantGuard.js) reads this on every database call
// to a school-owned table.
const storage = new AsyncLocalStorage();

// Run fn with every school-owned query limited to this school
export function runWithTenant(schoolId, fn) {
  if (!schoolId) {
    throw new Error("runWithTenant needs a schoolId. Use runUnscoped() on purpose if none applies.");
  }
  return storage.run({ schoolId, unscoped: false }, fn);
}

// Run fn WITHOUT school limits. Use only where crossing schools is intended
// and safe, and keep the block as small as possible.
export function runUnscoped(fn) {
  return storage.run({ schoolId: null, unscoped: true }, fn);
}

export function getTenant() {
  return storage.getStore();
}
