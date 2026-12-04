import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Student = sequelize.define(
  "Student",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    firstName: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    lastName: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    gender: {
      type: DataTypes.ENUM("Male", "Female"),
      allowNull: false,
    },

    dateOfBirth: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },

    admissionNumber: {
  type: DataTypes.STRING,
  allowNull: false,
  unique: true,
},

  classId: {
  type: DataTypes.UUID,
  allowNull: false,
  references: {
    model: "classes",
    key: "id",
  },
},

  email: {
  type: DataTypes.STRING,
  allowNull: false,
  unique: true,
  validate: {
    isEmail: true,
  },
},

  // Login account of this student (set by an admin via PUT /students/:id/link-account).
  // Nullable: students created before this change have no account yet.
  userId: {
  type: DataTypes.UUID,
  allowNull: true,
  unique: true,
  references: {
    model: "users",
    key: "id",
  },
},
  },
  {
    tableName: "students",
    timestamps: true,
  }
);

export default Student;