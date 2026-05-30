const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    clinician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dateTime: {
      type: Date,
      required: [true, "Please provide an appointment date and time"],
    },
    durationMinutes: {
      type: Number,
      default: 30,
      min: [10, "Appointment duration must be at least 10 minutes"],
    },
    status: {
      type: String,
      enum: ["scheduled", "cancelled", "completed", "no-show"],
      default: "scheduled",
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

appointmentSchema.index({ clinician: 1, dateTime: 1 });
appointmentSchema.index({ patient: 1, dateTime: 1 });

const Appointment = mongoose.model("Appointment", appointmentSchema);
module.exports = Appointment;
