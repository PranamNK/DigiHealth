const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const Appointment = require("../src/models/Appointment");
const ClinicianProfile = require("../src/models/ClinicianProfile");

require("./setup");

describe("Appointment Booking & Overlap Prevention API", () => {
  let adminToken, patientToken, clinicianUser, patientUser;

  beforeEach(async () => {
    await User.deleteMany({});
    await Appointment.deleteMany({});
    await ClinicianProfile.deleteMany({});

    const adminRes = await request(app).post("/api/auth/register").send({
      name: "System Admin",
      email: "admin@digihealth.com",
      password: "AdminPassword123",
      role: "admin",
    });
    adminToken = adminRes.body.data.token;

    const clinRes = await request(app)
      .post("/api/auth/register")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Dr. Aaron Smith",
        email: "dr.smith@digihealth.com",
        password: "DoctorPassword123",
        role: "clinician",
      });
    clinicianUser = clinRes.body.data;

    await request(app)
      .post("/api/clinicians/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        userId: clinicianUser._id,
        specialty: "Cardiology",
        qualifications: ["MD"],
        availability: [{ dayOfWeek: 1, startTime: "09:00", endTime: "17:00" }],
      });

    const patRes = await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "PatientPassword123",
    });
    patientUser = patRes.body.data;
    patientToken = patRes.body.data.token;
  });

  it("should successfully book an appointment for a patient", async () => {
    const bookingDate = new Date();
    bookingDate.setDate(bookingDate.getDate() + 2);
    bookingDate.setHours(10, 0, 0, 0);

    const res = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({
        clinician: clinicianUser._id,
        dateTime: bookingDate.toISOString(),
        durationMinutes: 30,
        notes: "General cardiac consult.",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.patient).toBe(patientUser._id);
    expect(res.body.data.status).toBe("scheduled");
  });

  it("should prevent double booking an overlapping appointment slot", async () => {
    const bookingDate = new Date();
    bookingDate.setDate(bookingDate.getDate() + 2);
    bookingDate.setHours(14, 0, 0, 0);

    const appt1 = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({
        clinician: clinicianUser._id,
        dateTime: bookingDate.toISOString(),
        durationMinutes: 30,
      });
    expect(appt1.status).toBe(201);

    const overlapDate = new Date(bookingDate.getTime() + 15 * 60000);
    const appt2 = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({
        clinician: clinicianUser._id,
        dateTime: overlapDate.toISOString(),
        durationMinutes: 30,
      });

    expect(appt2.status).toBe(409);
    expect(appt2.body.success).toBe(false);
    expect(appt2.body.message).toContain("Conflict");
  });

  it("should successfully book an appointment immediately after an existing one", async () => {
    const bookingDate = new Date();
    bookingDate.setDate(bookingDate.getDate() + 2);
    bookingDate.setHours(15, 0, 0, 0);

    const appt1 = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({
        clinician: clinicianUser._id,
        dateTime: bookingDate.toISOString(),
        durationMinutes: 30,
      });
    expect(appt1.status).toBe(201);

    const nonOverlapDate = new Date(bookingDate.getTime() + 30 * 60000);
    const appt2 = await request(app)
      .post("/api/appointments")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({
        clinician: clinicianUser._id,
        dateTime: nonOverlapDate.toISOString(),
        durationMinutes: 30,
      });

    expect(appt2.status).toBe(201);
    expect(appt2.body.success).toBe(true);
  });
});
