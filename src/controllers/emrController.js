const EMR = require("../models/EMR");
const User = require("../models/User");
const ClinicianProfile = require("../models/ClinicianProfile");
const logAudit = require("../middleware/auditLogger");

const createEMR = async (req, res, next) => {
  const { patient, visitDate, notes, diagnoses, medications, labResults } =
    req.body;

  try {
    const clinicianId = req.user._id;

    const patientUser = await User.findById(patient);
    if (!patientUser || patientUser.role !== "patient") {
      return res.status(404).json({
        success: false,
        message: "Patient user not found",
      });
    }

    const emr = await EMR.create({
      patient,
      clinician: clinicianId,
      visitDate,
      notes,
      diagnoses,
      medications,
      labResults,
    });

    const profile = await ClinicianProfile.findOne({ user: clinicianId });
    if (profile && !profile.assignedPatients.includes(patient)) {
      profile.assignedPatients.push(patient);
      await profile.save();
    }

    await logAudit({
      action: "CREATE",
      req,
      targetModel: "EMR",
      targetId: emr._id,
      changes: { patient, diagnoses },
    });

    res.status(201).json({
      success: true,
      data: emr,
    });
  } catch (error) {
    next(error);
  }
};

const updateEMR = async (req, res, next) => {
  const { id } = req.params;
  const { notes, diagnoses, medications, labResults } = req.body;

  try {
    const emr = await EMR.findById(id);
    if (!emr) {
      return res.status(404).json({
        success: false,
        message: "Medical record not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      emr.clinician.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Forbidden: You are not authorized to update this medical record",
      });
    }

    const previousNotes = emr.notes;
    const previousDiagnoses = [...emr.diagnoses];

    if (notes !== undefined) emr.notes = notes;
    if (diagnoses !== undefined) emr.diagnoses = diagnoses;
    if (medications !== undefined) emr.medications = medications;
    if (labResults !== undefined) emr.labResults = labResults;

    await emr.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "EMR",
      targetId: emr._id,
      changes: {
        notes: { from: previousNotes, to: emr.notes },
        diagnoses: { from: previousDiagnoses, to: emr.diagnoses },
      },
    });

    res.json({
      success: true,
      data: emr,
    });
  } catch (error) {
    next(error);
  }
};

const getPatientEMR = async (req, res, next) => {
  const { patientId } = req.params;

  try {
    if (req.user.role === "patient" && req.user._id.toString() !== patientId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only access your own EMR",
      });
    }

    if (req.user.role === "clinician") {
      const profile = await ClinicianProfile.findOne({ user: req.user._id });
      const isAssigned = profile
        ? profile.assignedPatients
            .map((id) => id.toString())
            .includes(patientId)
        : false;

      const hasAuthored = await EMR.findOne({
        patient: patientId,
        clinician: req.user._id,
      });

      if (!isAssigned && !hasAuthored) {
        return res.status(403).json({
          success: false,
          message:
            "Forbidden: You can only access EMR of patients assigned to you",
        });
      }
    }

    const records = await EMR.find({ patient: patientId })
      .populate("clinician", "name email specialty")
      .populate("patient", "name email dateOfBirth phone")
      .sort({ visitDate: -1 });

    res.json({
      success: true,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

const getMyEMR = async (req, res, next) => {
  try {
    const records = await EMR.find({ patient: req.user._id })
      .populate("clinician", "name email specialty")
      .sort({ visitDate: -1 });

    res.json({
      success: true,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEMR,
  updateEMR,
  getPatientEMR,
  getMyEMR,
};
