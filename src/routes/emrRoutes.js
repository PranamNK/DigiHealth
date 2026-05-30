const express = require("express");
const router = express.Router();
const {
  createEMR,
  updateEMR,
  getPatientEMR,
  getMyEMR,
} = require("../controllers/emrController");
const { protect, restrictTo } = require("../middleware/auth");
const { emrValidationRules } = require("../middleware/validation");

router.post(
  "/",
  protect,
  restrictTo("clinician"),
  emrValidationRules,
  createEMR,
);
router.put("/:id", protect, restrictTo("clinician", "admin"), updateEMR);
router.get("/patient/:patientId", protect, getPatientEMR);
router.get("/my-records", protect, restrictTo("patient"), getMyEMR);

module.exports = router;
