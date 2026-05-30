const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const EMR = require("../src/models/EMR");
const AuditLog = require("../src/models/AuditLog");
const ClinicianProfile = require("../src/models/ClinicianProfile");

require("./setup");

describe("EMR (Patient Records) & Auditing API", () => {
  let adminToken,
    patientToken1,
    patientToken2,
    clinicianToken,
    clinicianUser,
    patientUser1,
    patientUser2;

  beforeEach(async () => {
    await User.deleteMany({});
    await EMR.deleteMany({});
    await AuditLog.deleteMany({});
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
    clinicianToken = clinRes.body.data.token;

    await request(app)
      .post("/api/clinicians/profile")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        userId: clinicianUser._id,
        specialty: "Cardiology",
        qualifications: ["MD"],
      });

    const patRes1 = await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "PatientPassword123",
    });
    patientUser1 = patRes1.body.data;
    patientToken1 = patRes1.body.data.token;

    const patRes2 = await request(app).post("/api/auth/register").send({
      name: "Jane Doe",
      email: "jane.doe@example.com",
      password: "PatientPassword123",
    });
    patientUser2 = patRes2.body.data;
    patientToken2 = patRes2.body.data.token;
  });

  it("should allow clinician to successfully create EMR for patient", async () => {
    const res = await request(app)
      .post("/api/emr")
      .set("Authorization", `Bearer ${clinicianToken}`)
      .send({
        patient: patientUser1._id,
        notes: "Patient exhibits normal blood pressure. Regular checkup.",
        diagnoses: ["Healthy checkup"],
        medications: [],
        labResults: [],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.notes).toContain("normal blood pressure");
    expect(res.body.data.clinician).toBe(clinicianUser._id);
  });

  it("should automatically write an audit log entry on EMR modification", async () => {
    const emrRes = await request(app)
      .post("/api/emr")
      .set("Authorization", `Bearer ${clinicianToken}`)
      .send({
        patient: patientUser1._id,
        notes: "Initial visit.",
        diagnoses: ["Pending testing"],
      });
    const emrId = emrRes.body.data._id;

    const updateRes = await request(app)
      .put(`/api/emr/${emrId}`)
      .set("Authorization", `Bearer ${clinicianToken}`)
      .send({
        notes: "Updated visit notes post laboratory review.",
        diagnoses: ["Mild Hypertension"],
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.success).toBe(true);

    const audits = await AuditLog.find({ targetId: emrId });
    expect(audits.length).toBeGreaterThan(0);

    const updateAudit = audits.find((log) => log.action === "UPDATE");
    expect(updateAudit).toBeDefined();
    expect(updateAudit.userRole).toBe("clinician");
    expect(updateAudit.changes).toHaveProperty("notes");
  });

  it("should block a patient from viewing another patient medical record file", async () => {
    const emrRes = await request(app)
      .post("/api/emr")
      .set("Authorization", `Bearer ${clinicianToken}`)
      .send({
        patient: patientUser1._id,
        notes: "Highly confidential records of Patient 1.",
      });
    expect(emrRes.status).toBe(201);

    const viewRes = await request(app)
      .get(`/api/emr/patient/${patientUser1._id}`)
      .set("Authorization", `Bearer ${patientToken2}`);

    expect(viewRes.status).toBe(403);
    expect(viewRes.body.success).toBe(false);
    expect(viewRes.body.message).toContain("Forbidden");
  });

  it("should allow a patient to fetch their own medical record history", async () => {
    await request(app)
      .post("/api/emr")
      .set("Authorization", `Bearer ${clinicianToken}`)
      .send({
        patient: patientUser1._id,
        notes: "Patient 1 visit details.",
      });

    const res = await request(app)
      .get("/api/emr/my-records")
      .set("Authorization", `Bearer ${patientToken1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].notes).toBe("Patient 1 visit details.");
  });
});
