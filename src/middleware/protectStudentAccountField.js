// userId may only be changed through PUT /students/:id/link-account (admin).
// Student create/update pass req.body straight to Sequelize, so drop it here.
export const protectStudentAccountField = (req, res, next) => {
  if (req.body && typeof req.body === "object") {
    delete req.body.userId;
  }
  next();
};
