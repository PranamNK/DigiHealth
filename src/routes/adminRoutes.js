const express = require("express");
const router = express.Router();
const {
  listUsers,
  toggleUserBlock,
  getAppointmentReport,
  getActivePatientsReport,
  getAuditLogs,
} = require("../controllers/adminController");
const { protect, restrictTo } = require("../middleware/auth");

router.use(protect, restrictTo("admin"));

router.get("/users", listUsers);
router.patch("/users/:id/status", toggleUserBlock);
router.get("/reports/appointments", getAppointmentReport);
router.get("/reports/active-patients", getActivePatientsReport);
router.get("/audit-logs", getAuditLogs);

module.exports = router;
