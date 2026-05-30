const Prescription = require("../models/Prescription");
const User = require("../models/User");
const ClinicianProfile = require("../models/ClinicianProfile");
const logAudit = require("../middleware/auditLogger");

const createPrescription = async (req, res, next) => {
  const { patient, appointment, medications } = req.body;

  try {
    const clinicianId = req.user._id;

    const patientUser = await User.findById(patient);
    if (!patientUser || patientUser.role !== "patient") {
      return res.status(404).json({
        success: false,
        message: "Patient user not found",
      });
    }

    const prescription = await Prescription.create({
      patient,
      clinician: clinicianId,
      appointment,
      medications,
    });

    await logAudit({
      action: "CREATE",
      req,
      targetModel: "Prescription",
      targetId: prescription._id,
      changes: { patient, medicationsCount: medications.length },
    });

    res.status(201).json({
      success: true,
      data: prescription,
    });
  } catch (error) {
    next(error);
  }
};

const getPatientPrescriptions = async (req, res, next) => {
  const { patientId } = req.params;

  try {
    if (req.user.role === "patient" && req.user._id.toString() !== patientId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only view your own prescriptions",
      });
    }

    if (req.user.role === "clinician") {
      const profile = await ClinicianProfile.findOne({ user: req.user._id });
      const isAssigned = profile
        ? profile.assignedPatients
            .map((id) => id.toString())
            .includes(patientId)
        : false;

      const hasPrescribed = await Prescription.findOne({
        patient: patientId,
        clinician: req.user._id,
      });

      if (!isAssigned && !hasPrescribed) {
        return res.status(403).json({
          success: false,
          message:
            "Forbidden: You can only view prescriptions of patients assigned to you",
        });
      }
    }

    const prescriptions = await Prescription.find({ patient: patientId })
      .populate("clinician", "name email specialty")
      .populate("patient", "name email")
      .sort({ date: -1 });

    res.json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    next(error);
  }
};

const getMyPrescriptions = async (req, res, next) => {
  try {
    const prescriptions = await Prescription.find({ patient: req.user._id })
      .populate("clinician", "name email specialty")
      .sort({ date: -1 });

    res.json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    next(error);
  }
};

const fulfillPrescription = async (req, res, next) => {
  const { id } = req.params;
  const { pharmacyName = "DigiHealth Central Pharmacy (Mock)" } = req.body;

  try {
    const prescription = await Prescription.findById(id);
    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    if (prescription.status === "filled") {
      return res.status(400).json({
        success: false,
        message: "Prescription is already fulfilled",
      });
    }

    prescription.status = "filled";
    prescription.fulfilledAt = new Date();
    prescription.fulfilledBy = pharmacyName;

    await prescription.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "Prescription",
      targetId: prescription._id,
      changes: { status: "filled", fulfilledBy: pharmacyName },
    });

    res.json({
      success: true,
      message: "Prescription marked as fulfilled successfully",
      data: prescription,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPrescription,
  getPatientPrescriptions,
  getMyPrescriptions,
  fulfillPrescription,
};
