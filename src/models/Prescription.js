const mongoose = require("mongoose");

const prescriptionMedicationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    dosage: {
      type: String,
      required: true,
    },
    frequency: {
      type: String,
      required: true,
    },
    duration: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
    },
  },
  { _id: false },
);

const prescriptionSchema = new mongoose.Schema(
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
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
    },
    date: {
      type: Date,
      default: Date.now,
    },
    medications: {
      type: [prescriptionMedicationSchema],
      required: [true, "Please provide prescribed medications"],
    },
    status: {
      type: String,
      enum: ["active", "filled", "expired"],
      default: "active",
    },
    fulfilledAt: {
      type: Date,
    },
    fulfilledBy: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

const Prescription = mongoose.model("Prescription", prescriptionSchema);
module.exports = Prescription;
