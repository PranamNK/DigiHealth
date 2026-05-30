const express = require("express");
const router = express.Router();

const authRoutes = require("./authRoutes");
const clinicianRoutes = require("./clinicianRoutes");
const appointmentRoutes = require("./appointmentRoutes");
const emrRoutes = require("./emrRoutes");
const prescriptionRoutes = require("./prescriptionRoutes");
const adminRoutes = require("./adminRoutes");

router.use("/auth", authRoutes);
router.use("/clinicians", clinicianRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/emr", emrRoutes);
router.use("/prescriptions", prescriptionRoutes);
router.use("/admin", adminRoutes);

router.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "UP",
    timestamp: new Date(),
    environment: process.env.NODE_ENV || "development",
  });
});

module.exports = router;
