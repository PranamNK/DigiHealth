const express = require("express");
const router = express.Router();
const {
  upsertClinicianProfile,
  listClinicians,
  assignPatient,
  unassignPatient,
  getClinicianSchedule,
} = require("../controllers/clinicianController");
const { protect, restrictTo } = require("../middleware/auth");

router.get("/", protect, listClinicians);
router.post(
  "/profile",
  protect,
  restrictTo("clinician", "admin"),
  upsertClinicianProfile,
);
router.post(
  "/:id/assign",
  protect,
  restrictTo("clinician", "admin"),
  assignPatient,
);
router.post(
  "/:id/unassign",
  protect,
  restrictTo("clinician", "admin"),
  unassignPatient,
);
router.get("/:id/schedule", protect, getClinicianSchedule);

module.exports = router;
