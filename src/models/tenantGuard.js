import { Op } from "sequelize";
import sequelize from "../config/database.js";
import { getTenant } from "../utils/tenantContext.js";

// TENANT GUARD
// ------------------------------------------------------------------------
// Every table that has a "schoolId" column belongs to one school. This file
// installs Sequelize hooks so that, for those tables:
//
//   * reads, counts, bulk updates and bulk deletes only ever see rows of the
//     caller's school (a "schoolId = <caller's school>" condition is added);
//   * new rows always get the caller's school, whatever the client sent;
//   * an existing row can never be moved to another school, and a row of
//     another school can never be updated or deleted;
//   * a query that runs with NO tenant context at all (not inside a request
//     and not inside runUnscoped()) throws, instead of silently returning
//     every school's data. Failing loudly is the point.
//
// It is installed once, from every tenant model file, so no code path can use
// a model without the guard. The School model has no schoolId and is exempt.

const isTenantModel = (Model) => !!Model && !!Model.rawAttributes?.schoolId;

function context(Model, action) {
  const ctx = getTenant();
  if (!ctx) {
    throw new Error(
      `Tenant context missing: ${Model.name}.${action} ran outside a request and outside runUnscoped().`
    );
  }
  return ctx;
}

function limitWhere(options, schoolId) {
  options.where = options.where
    ? { [Op.and]: [options.where, { schoolId }] }
    : { schoolId };
}

// Sequelize calls query hooks with the model as `this` (options.model is not
// always set for find/count), so these must be regular functions, not arrows.
function guardQuery(action) {
  return function (options) {
    const Model = this?.rawAttributes ? this : options?.model;
    if (!isTenantModel(Model)) return;
    const ctx = context(Model, action);
    if (ctx.unscoped) return;
    limitWhere(options, ctx.schoolId);
  };
}

function guardInstanceWrite(action) {
  return (instance) => {
    const Model = instance.constructor;
    if (!isTenantModel(Model)) return;
    const ctx = context(Model, action);
    if (ctx.unscoped) return;

    if (action === "create") {
      // The caller's school always wins over anything sent by the client
      instance.set("schoolId", ctx.schoolId);
      return;
    }

    // update / destroy of a loaded row: it must be the caller's, and update
    // may not move it to another school
    const original = instance.previous("schoolId") ?? instance.getDataValue("schoolId");
    if (original !== ctx.schoolId) {
      throw new Error(`Tenant guard: ${Model.name} ${action} blocked (row belongs to another school).`);
    }
    if (action === "update" && instance.getDataValue("schoolId") !== original) {
      instance.set("schoolId", original);
    }
  };
}

export function installTenantGuard() {
  if (sequelize.__tenantGuardInstalled) return;
  sequelize.__tenantGuardInstalled = true;

  sequelize.addHook("beforeFind", guardQuery("find"));
  sequelize.addHook("beforeCount", guardQuery("count"));

  sequelize.addHook("beforeBulkDestroy", guardQuery("destroy"));
  sequelize.addHook("beforeBulkUpdate", function (options) {
    const Model = this?.rawAttributes ? this : options?.model;
    if (!isTenantModel(Model)) return;
    const ctx = context(Model, "update");
    if (ctx.unscoped) return;
    limitWhere(options, ctx.schoolId);
    // values being written may not touch schoolId
    if (options.attributes) delete options.attributes.schoolId;
    if (Array.isArray(options.fields)) {
      options.fields = options.fields.filter((f) => f !== "schoolId");
    }
  });

  sequelize.addHook("beforeCreate", guardInstanceWrite("create"));
  sequelize.addHook("beforeUpdate", guardInstanceWrite("update"));
  sequelize.addHook("beforeDestroy", guardInstanceWrite("destroy"));

  sequelize.addHook("beforeBulkCreate", (instances) => {
    for (const instance of instances) guardInstanceWrite("create")(instance);
  });
}

installTenantGuard();
