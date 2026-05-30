const express = require("express");
const router = express.Router();
const {
  bookAppointment,
  modifyAppointment,
  cancelAppointment,
  updateAppointmentStatus,
  listAppointments,
} = require("../controllers/appointmentController");
const { protect, restrictTo } = require("../middleware/auth");
const { appointmentValidationRules } = require("../middleware/validation");

router.post(
  "/",
  protect,
  restrictTo("patient", "admin"),
  appointmentValidationRules,
  bookAppointment,
);
router.put("/:id", protect, modifyAppointment);
router.delete("/:id", protect, cancelAppointment);
router.patch(
  "/:id/status",
  protect,
  restrictTo("clinician", "admin"),
  updateAppointmentStatus,
);
router.get("/", protect, listAppointments);

module.exports = router;
