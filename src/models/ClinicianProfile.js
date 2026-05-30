const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
  },
  { _id: false },
);

const clinicianProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    specialty: {
      type: String,
      required: [true, "Please provide a specialty"],
      trim: true,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    availability: {
      type: [availabilitySchema],
      default: [],
    },
    assignedPatients: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  },
);

const ClinicianProfile = mongoose.model(
  "ClinicianProfile",
  clinicianProfileSchema,
);
module.exports = ClinicianProfile;
