const Appointment = require("../models/Appointment");
const User = require("../models/User");
const logAudit = require("../middleware/auditLogger");

const bookingLocks = new Set();

const acquireLock = async (key) => {
  while (bookingLocks.has(key)) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  bookingLocks.add(key);
};

const releaseLock = (key) => {
  bookingLocks.delete(key);
};

const bookAppointment = async (req, res, next) => {
  const { clinician, dateTime, durationMinutes = 30, notes } = req.body;
  let patientId = req.user._id;

  if (req.user.role === "admin" && req.body.patient) {
    patientId = req.body.patient;
  }

  const clinicianUser = await User.findById(clinician);
  if (!clinicianUser || clinicianUser.role !== "clinician") {
    return res.status(404).json({
      success: false,
      message: "Clinician not found or user is not a clinician",
    });
  }

  const lockKey = clinician.toString();
  await acquireLock(lockKey);

  try {
    const requestedStart = new Date(dateTime);
    const requestedEnd = new Date(
      requestedStart.getTime() + durationMinutes * 60000,
    );

    const startOfDay = new Date(requestedStart);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(requestedStart);
    endOfDay.setHours(23, 59, 59, 999);

    const activeAppts = await Appointment.find({
      clinician,
      dateTime: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: "cancelled" },
    });

    const hasConflict = activeAppts.some((appt) => {
      const apptStart = new Date(appt.dateTime);
      const apptEnd = new Date(
        apptStart.getTime() + appt.durationMinutes * 60000,
      );
      return apptStart < requestedEnd && apptEnd > requestedStart;
    });

    if (hasConflict) {
      releaseLock(lockKey);
      return res.status(409).json({
        success: false,
        message:
          "Conflict: The clinician is already booked during this time slot.",
      });
    }

    const appointment = await Appointment.create({
      patient: patientId,
      clinician,
      dateTime: requestedStart,
      durationMinutes,
      notes,
    });

    await logAudit({
      action: "CREATE",
      req,
      targetModel: "Appointment",
      targetId: appointment._id,
      changes: { clinician, dateTime, durationMinutes },
    });

    releaseLock(lockKey);

    res.status(201).json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    releaseLock(lockKey);
    next(error);
  }
};

const modifyAppointment = async (req, res, next) => {
  const { id } = req.params;
  const { dateTime, durationMinutes, notes } = req.body;

  try {
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== appointment.patient.toString() &&
      req.user._id.toString() !== appointment.clinician.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not authorized to modify this appointment",
      });
    }

    const newStart = dateTime
      ? new Date(dateTime)
      : new Date(appointment.dateTime);
    const newDuration = durationMinutes || appointment.durationMinutes;
    const newEnd = new Date(newStart.getTime() + newDuration * 60000);

    if (dateTime || durationMinutes) {
      const clinician = appointment.clinician;
      const lockKey = clinician.toString();
      await acquireLock(lockKey);

      const startOfDay = new Date(newStart);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(newStart);
      endOfDay.setHours(23, 59, 59, 999);

      const activeAppts = await Appointment.find({
        _id: { $ne: id },
        clinician,
        dateTime: { $gte: startOfDay, $lte: endOfDay },
        status: { $ne: "cancelled" },
      });

      const hasConflict = activeAppts.some((appt) => {
        const apptStart = new Date(appt.dateTime);
        const apptEnd = new Date(
          apptStart.getTime() + appt.durationMinutes * 60000,
        );
        return apptStart < newEnd && apptEnd > newStart;
      });

      if (hasConflict) {
        releaseLock(lockKey);
        return res.status(409).json({
          success: false,
          message:
            "Conflict: The requested slot overlaps with another scheduled appointment.",
        });
      }

      releaseLock(lockKey);
    }

    const previousData = {
      dateTime: appointment.dateTime,
      durationMinutes: appointment.durationMinutes,
      notes: appointment.notes,
    };

    appointment.dateTime = newStart;
    appointment.durationMinutes = newDuration;
    if (notes !== undefined) appointment.notes = notes;

    await appointment.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "Appointment",
      targetId: appointment._id,
      changes: {
        previous: previousData,
        current: {
          dateTime: appointment.dateTime,
          durationMinutes: appointment.durationMinutes,
        },
      },
    });

    res.json({
      success: true,
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  const { id } = req.params;

  try {
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== appointment.patient.toString() &&
      req.user._id.toString() !== appointment.clinician.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not authorized to cancel this appointment",
      });
    }

    if (appointment.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Appointment is already cancelled",
      });
    }

    appointment.status = "cancelled";
    await appointment.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "Appointment",
      targetId: appointment._id,
      changes: { status: "cancelled" },
    });

    res.json({
      success: true,
      message: "Appointment successfully cancelled",
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["completed", "no-show", "scheduled"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid status state",
    });
  }

  try {
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== appointment.clinician.toString()
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Forbidden: Only the assigned clinician or administrator can update booking status",
      });
    }

    const previousStatus = appointment.status;
    appointment.status = status;
    await appointment.save();

    await logAudit({
      action: "UPDATE",
      req,
      targetModel: "Appointment",
      targetId: appointment._id,
      changes: { status, previousStatus },
    });

    res.json({
      success: true,
      message: `Appointment status updated to ${status}`,
      data: appointment,
    });
  } catch (error) {
    next(error);
  }
};

const listAppointments = async (req, res, next) => {
  try {
    const { date, patientId, clinicianId, status } = req.query;
    const query = {};

    if (req.user.role === "patient") {
      query.patient = req.user._id;
    } else if (req.user.role === "clinician") {
      query.clinician = req.user._id;
    } else if (req.user.role === "admin") {
      if (patientId) query.patient = patientId;
      if (clinicianId) query.clinician = clinicianId;
    }

    if (status) {
      query.status = status;
    }

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      query.dateTime = { $gte: startOfDay, $lte: endOfDay };
    }

    const appointments = await Appointment.find(query)
      .populate("patient", "name email phone")
      .populate("clinician", "name email phone")
      .sort({ dateTime: 1 });

    res.json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  modifyAppointment,
  cancelAppointment,
  updateAppointmentStatus,
  listAppointments,
};
