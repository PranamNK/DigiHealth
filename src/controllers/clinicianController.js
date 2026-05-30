const ClinicianProfile = require("../models/ClinicianProfile");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const logAudit = require("../middleware/auditLogger");

const upsertClinicianProfile = async (req, res, next) => {
  try {
    const { specialty, qualifications, availability } = req.body;
    let targetUserId = req.user._id;

    if (req.user.role === "admin" && req.body.userId) {
      targetUserId = req.body.userId;
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser || targetUser.role !== "clinician") {
      return res.status(400).json({
        success: false,
        message:
          "Profile owner must be an existing user with the clinician role",
      });
    }

    let profile = await ClinicianProfile.findOne({ user: targetUserId });

    if (profile) {
      profile.specialty = specialty || profile.specialty;
      profile.qualifications = qualifications || profile.qualifications;
      profile.availability = availability || profile.availability;
      await profile.save();
    } else {
      profile = await ClinicianProfile.create({
        user: targetUserId,
        specialty,
        qualifications,
        availability,
      });
    }

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "ClinicianProfile",
      targetId: profile._id,
      changes: { specialty, availability },
    });

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

const listClinicians = async (req, res, next) => {
  try {
    const clinicians = await ClinicianProfile.find().populate(
      "user",
      "name email phone",
    );
    res.json({
      success: true,
      data: clinicians,
    });
  } catch (error) {
    next(error);
  }
};

const assignPatient = async (req, res, next) => {
  try {
    const { patientId } = req.body;
    const clinicianUserId = req.params.id;

    const patientUser = await User.findById(patientId);
    if (!patientUser || patientUser.role !== "patient") {
      return res.status(404).json({
        success: false,
        message: "Patient user not found or user is not a patient",
      });
    }

    let profile = await ClinicianProfile.findOne({ user: clinicianUserId });
    if (!profile) {
      profile = await ClinicianProfile.create({
        user: clinicianUserId,
        specialty: "General Medicine",
      });
    }

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== clinicianUserId
    ) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You can only assign patients to your own profile",
      });
    }

    if (profile.assignedPatients.includes(patientId)) {
      return res.status(400).json({
        success: false,
        message: "Patient is already assigned to this clinician",
      });
    }

    profile.assignedPatients.push(patientId);
    await profile.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "ClinicianProfile",
      targetId: profile._id,
      changes: { assignedPatients: profile.assignedPatients },
    });

    res.json({
      success: true,
      message: "Patient successfully assigned to clinician",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

const unassignPatient = async (req, res, next) => {
  try {
    const { patientId } = req.body;
    const clinicianUserId = req.params.id;

    const profile = await ClinicianProfile.findOne({ user: clinicianUserId });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Clinician profile not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== clinicianUserId
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Forbidden: You can only unassign patients from your own profile",
      });
    }

    if (!profile.assignedPatients.includes(patientId)) {
      return res.status(400).json({
        success: false,
        message: "Patient is not assigned to this clinician",
      });
    }

    profile.assignedPatients = profile.assignedPatients.filter(
      (id) => id.toString() !== patientId,
    );
    await profile.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "ClinicianProfile",
      targetId: profile._id,
      changes: { assignedPatients: profile.assignedPatients },
    });

    res.json({
      success: true,
      message: "Patient successfully unassigned from clinician",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

const getClinicianSchedule = async (req, res, next) => {
  try {
    const clinicianUserId = req.params.id;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please provide a date parameter in YYYY-MM-DD format",
      });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const appointments = await Appointment.find({
      clinician: clinicianUserId,
      dateTime: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: "cancelled" },
    })
      .populate("patient", "name email phone")
      .sort({ dateTime: 1 });

    res.json({
      success: true,
      data: {
        date,
        appointments: appointments.map((appt) => ({
          _id: appt._id,
          patient: appt.patient,
          dateTime: appt.dateTime,
          durationMinutes: appt.durationMinutes,
          status: appt.status,
          notes: appt.notes,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  upsertClinicianProfile,
  listClinicians,
  assignPatient,
  unassignPatient,
  getClinicianSchedule,
};
