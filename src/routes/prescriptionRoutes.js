const express = require("express");
const router = express.Router();
const {
  createPrescription,
  getPatientPrescriptions,
  getMyPrescriptions,
  fulfillPrescription,
} = require("../controllers/prescriptionController");
const { protect, restrictTo } = require("../middleware/auth");
const { prescriptionValidationRules } = require("../middleware/validation");

router.post(
  "/",
  protect,
  restrictTo("clinician"),
  prescriptionValidationRules,
  createPrescription,
);
router.get("/patient/:patientId", protect, getPatientPrescriptions);
router.get(
  "/my-prescriptions",
  protect,
  restrictTo("patient"),
  getMyPrescriptions,
);
router.patch("/:id/fulfill", protect, fulfillPrescription);

module.exports = router;
