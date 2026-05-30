const mongoose = require("mongoose");
const dotenv = require("dotenv");
const User = require("./models/User");
const ClinicianProfile = require("./models/ClinicianProfile");
const EMR = require("./models/EMR");
const Appointment = require("./models/Appointment");
const Prescription = require("./models/Prescription");
const AuditLog = require("./models/AuditLog");

dotenv.config();

const seedDB = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      console.log(
        "No MONGODB_URI found in .env. Falling back to seeding a temporary in-memory database instance (purely for sanity check)...",
      );
      const { MongoMemoryServer } = require("mongodb-memory-server");
      const mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB for seeding...");

    await User.deleteMany({});
    await ClinicianProfile.deleteMany({});
    await EMR.deleteMany({});
    await Appointment.deleteMany({});
    await Prescription.deleteMany({});
    await AuditLog.deleteMany({});
    console.log("Cleared existing data.");

    const admin = await User.create({
      name: "System Administrator",
      email: "admin@digihealth.com",
      password: "Admin@123",
      role: "admin",
      phone: "1-800-555-0199",
    });
    console.log("Seeded Admin: admin@digihealth.com (Password: Admin@123)");

    const drSmithUser = await User.create({
      name: "Dr. Aaron Smith",
      email: "dr.smith@digihealth.com",
      password: "Clinician@123",
      role: "clinician",
      phone: "555-0144",
      dateOfBirth: new Date("1978-04-12"),
    });

    const drSmithProfile = await ClinicianProfile.create({
      user: drSmithUser._id,
      specialty: "Cardiology",
      qualifications: ["MD", "FACC"],
      availability: [
        { dayOfWeek: 1, startTime: "09:00", endTime: "17:00" },
        { dayOfWeek: 3, startTime: "09:00", endTime: "17:00" },
        { dayOfWeek: 5, startTime: "09:00", endTime: "17:00" },
      ],
    });

    const drJonesUser = await User.create({
      name: "Dr. Sarah Jones",
      email: "dr.jones@digihealth.com",
      password: "Clinician@123",
      role: "clinician",
      phone: "555-0166",
      dateOfBirth: new Date("1983-09-24"),
    });

    const drJonesProfile = await ClinicianProfile.create({
      user: drJonesUser._id,
      specialty: "Pediatrics",
      qualifications: ["MD", "FAAP"],
      availability: [
        { dayOfWeek: 2, startTime: "10:00", endTime: "16:00" },
        { dayOfWeek: 4, startTime: "10:00", endTime: "16:00" },
      ],
    });
    console.log(
      "Seeded Clinicians: dr.smith@digihealth.com & dr.jones@digihealth.com",
    );

    const patientJohn = await User.create({
      name: "John Doe",
      email: "john.doe@gmail.com",
      password: "Patient@123",
      role: "patient",
      phone: "555-0211",
      dateOfBirth: new Date("1990-05-15"),
    });

    const patientJane = await User.create({
      name: "Jane Doe",
      email: "jane.doe@gmail.com",
      password: "Patient@123",
      role: "patient",
      phone: "555-0222",
      dateOfBirth: new Date("1992-11-08"),
    });
    console.log("Seeded Patients: john.doe@gmail.com & jane.doe@gmail.com");

    drSmithProfile.assignedPatients.push(patientJohn._id);
    await drSmithProfile.save();
    drJonesProfile.assignedPatients.push(patientJane._id);
    await drJonesProfile.save();

    const nextMonday = new Date();
    nextMonday.setDate(
      nextMonday.getDate() + ((1 + 7 - nextMonday.getDay()) % 7 || 7),
    );
    nextMonday.setHours(10, 0, 0, 0);

    const appt1 = await Appointment.create({
      patient: patientJohn._id,
      clinician: drSmithUser._id,
      dateTime: nextMonday,
      durationMinutes: 30,
      status: "scheduled",
      notes: "Routine cardiovascular checkup and ECG review.",
    });

    const nextTuesday = new Date();
    nextTuesday.setDate(
      nextTuesday.getDate() + ((2 + 7 - nextTuesday.getDay()) % 7 || 7),
    );
    nextTuesday.setHours(11, 30, 0, 0);

    const appt2 = await Appointment.create({
      patient: patientJane._id,
      clinician: drJonesUser._id,
      dateTime: nextTuesday,
      durationMinutes: 30,
      status: "scheduled",
      notes: "Childhood immunization check.",
    });
    console.log("Seeded Upcoming Appointments.");

    const emr1 = await EMR.create({
      patient: patientJohn._id,
      clinician: drSmithUser._id,
      visitDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      notes:
        "Patient reports mild shortness of breath during heavy cardiovascular exercise. EKG shows normal sinus rhythm. Heart rate is 72 bpm. Blood pressure is 128/82 mmHg.",
      diagnoses: ["Mild Hypertension", "Exercise-Induced Dyspnea"],
      medications: [
        {
          name: "Lisinopril",
          dosage: "10mg",
          frequency: "Once daily",
          duration: "30 days",
        },
      ],
      labResults: [
        {
          testName: "Lipid Panel",
          result: "Cholesterol: 198 mg/dL (Normal)",
          date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      ],
    });
    console.log("Seeded EMR Medical Records.");

    const rx1 = await Prescription.create({
      patient: patientJohn._id,
      clinician: drSmithUser._id,
      appointment: appt1._id,
      medications: [
        {
          name: "Lisinopril",
          dosage: "10mg",
          frequency: "Once daily",
          duration: "30 days",
          notes: "Take in the morning with food",
        },
      ],
      status: "active",
    });
    console.log("Seeded Prescriptions.");

    await AuditLog.create({
      action: "LOGIN",
      performedBy: admin._id,
      userRole: "admin",
      targetModel: "User",
      targetId: admin._id,
      changes: { email: admin.email },
      ipAddress: "127.0.0.1",
    });

    await AuditLog.create({
      action: "CREATE",
      performedBy: drSmithUser._id,
      userRole: "clinician",
      targetModel: "EMR",
      targetId: emr1._id,
      changes: { patient: patientJohn._id, diagnoses: emr1.diagnoses },
      ipAddress: "127.0.0.1",
    });
    console.log("Seeded initial Audit Compliance logs.");

    console.log("===================================================");
    console.log(" DigiHealth Seed Complete! Database contains clean models.");
    console.log("===================================================");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error.message);
    process.exit(1);
  }
};

seedDB();
