import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import "./tenantGuard.js";

const Subject = sequelize.define(
  "Subject",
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

    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    code: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    teacherId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    tableName: "subjects",
    timestamps: true,
    indexes: [
      { unique: true, name: "subjects_school_name_unique", fields: ["schoolId", "name"] },
      { unique: true, name: "subjects_school_code_unique", fields: ["schoolId", "code"] },
    ],
  }
);

export default Subject;