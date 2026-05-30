const mongoose = require("mongoose");

const medicationSchema = new mongoose.Schema(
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
  },
  { _id: false },
);

const labResultSchema = new mongoose.Schema(
  {
    testName: {
      type: String,
      required: true,
    },
    result: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const emrSchema = new mongoose.Schema(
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
    visitDate: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      required: [true, "Please provide visit notes"],
    },
    diagnoses: {
      type: [String],
      default: [],
    },
    medications: {
      type: [medicationSchema],
      default: [],
    },
    labResults: {
      type: [labResultSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

const EMR = mongoose.model("EMR", emrSchema);
module.exports = EMR;
