const User = require("../models/User");
const Appointment = require("../models/Appointment");
const EMR = require("../models/EMR");
const AuditLog = require("../models/AuditLog");
const logAudit = require("../middleware/auditLogger");

const listUsers = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const query = {};

    if (role) query.role = role;
    if (status) query.status = status;

    const users = await User.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

const toggleUserBlock = async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["active", "blocked"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid status. Choose active or blocked.",
    });
  }

  try {
    if (req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        message: "Conflict: Administrators cannot block their own accounts.",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const previousStatus = user.status;
    user.status = status;
    await user.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "User",
      targetId: user._id,
      changes: { status, previousStatus },
    });

    res.json({
      success: true,
      message: `User status successfully updated to ${status}`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentReport = async (req, res, next) => {
  try {
    const appointments = await Appointment.find();

    const stats = {
      total: appointments.length,
      scheduled: 0,
      cancelled: 0,
      completed: 0,
      noShow: 0,
      dailyBreakdown: {},
    };

    appointments.forEach((appt) => {
      if (appt.status === "scheduled") stats.scheduled++;
      else if (appt.status === "cancelled") stats.cancelled++;
      else if (appt.status === "completed") stats.completed++;
      else if (appt.status === "no-show") stats.noShow++;

      const dayKey = new Date(appt.dateTime).toISOString().split("T")[0];
      if (!stats.dailyBreakdown[dayKey]) {
        stats.dailyBreakdown[dayKey] = {
          total: 0,
          scheduled: 0,
          cancelled: 0,
          completed: 0,
          noShow: 0,
        };
      }
      stats.dailyBreakdown[dayKey].total++;
      if (appt.status === "scheduled") stats.dailyBreakdown[dayKey].scheduled++;
      else if (appt.status === "cancelled")
        stats.dailyBreakdown[dayKey].cancelled++;
      else if (appt.status === "completed")
        stats.dailyBreakdown[dayKey].completed++;
      else if (appt.status === "no-show") stats.dailyBreakdown[dayKey].noShow++;
    });

    stats.cancellationRate =
      stats.total > 0 ? (stats.cancelled / stats.total) * 100 : 0;

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

const getActivePatientsReport = async (req, res, next) => {
  try {
    const patients = await User.find({ role: "patient" });
    const totalEMRs = await EMR.countDocuments({});

    const activePatientIdsInBookings = await Appointment.distinct("patient");
    const activePatientIdsInEMRs = await EMR.distinct("patient");

    const activeSet = new Set([
      ...activePatientIdsInBookings.map((id) => id.toString()),
      ...activePatientIdsInEMRs.map((id) => id.toString()),
    ]);

    const activeCount = activeSet.size;

    res.json({
      success: true,
      data: {
        totalPatientsCount: patients.length,
        activePatientsCount: activeCount,
        inactivePatientsCount: patients.length - activeCount,
        totalElectronicMedicalRecords: totalEMRs,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find()
      .populate("performedBy", "name email role")
      .sort({ timestamp: -1 });

    res.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listUsers,
  toggleUserBlock,
  getAppointmentReport,
  getActivePatientsReport,
  getAuditLogs,
};
