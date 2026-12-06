import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import "./tenantGuard.js";

const Teacher = sequelize.define(
  "Teacher",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // Owning school (tenant). Nullable only until the one-time backfill has run
    // (scripts/backfillDefaultSchool.js); the stage E migration makes it NOT NULL.
    schoolId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: "schools",
        key: "id",
      },
    },

    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },

    staffId: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    department: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    phone: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    qualification: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    tableName: "teachers",
    timestamps: true,
    indexes: [
      { unique: true, name: "teachers_school_staff_unique", fields: ["schoolId", "staffId"] },
      { unique: true, name: "teachers_school_phone_unique", fields: ["schoolId", "phone"] },
    ],
  }
);

export default Teacher;