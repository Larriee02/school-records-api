import Student from "../models/studentModel.js";
import Result from "../models/resultModel.js";

function forbidden(res, message) {
  return res.status(403).json({ success: false, message });
}

// Resolve the student record that belongs to the logged-in student user
async function ownStudentId(req) {
  const student = await Student.findOne({
    where: { userId: req.user.id },
    attributes: ["id"],
  });
  return student ? student.id : null;
}

// For routes with :studentId (transcript, report card).
// Admins and teachers pass; students may only read their own record.
export const restrictStudentToOwnRecord = async (req, res, next) => {
  try {
    if (req.user.role !== "student") return next();

    const ownId = await ownStudentId(req);
    if (!ownId || ownId !== req.params.studentId) {
      return forbidden(res, "You can only view your own records.");
    }
    next();
  } catch (error) {
    next(error);
  }
};

// For GET /results/:id: a student may only read results that belong to them.
export const restrictStudentToOwnResult = async (req, res, next) => {
  try {
    if (req.user.role !== "student") return next();

    const ownId = await ownStudentId(req);
    const result = await Result.findByPk(req.params.id, {
      attributes: ["id", "studentId"],
    });

    // Same answer whether the result is missing or someone else's,
    // so IDs cannot be probed
    if (!ownId || !result || result.studentId !== ownId) {
      return forbidden(res, "You can only view your own records.");
    }
    next();
  } catch (error) {
    next(error);
  }
};
