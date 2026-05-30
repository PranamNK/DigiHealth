const AuditLog = require("../models/AuditLog");

const logAudit = async ({ action, req, targetModel, targetId, changes }) => {
  try {
    if (!req || !req.user) {
      console.warn(
        "Audit logger triggered without request context or authenticated user.",
      );
      return;
    }

    const ipAddress =
      req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress;

    await AuditLog.create({
      action,
      performedBy: req.user._id,
      userRole: req.user.role,
      targetModel,
      targetId,
      changes,
      ipAddress,
    });
  } catch (error) {
    console.error("Audit logging failed:", error.message);
  }
};

module.exports = logAudit;
