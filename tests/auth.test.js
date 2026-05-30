const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");

require("./setup");

describe("Auth & User Registration API", () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  it("should successfully register a new patient user", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "Password123",
      phone: "123-456-7890",
      dateOfBirth: "1990-01-01",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
    expect(res.body.data.email).toBe("john.doe@example.com");
    expect(res.body.data.role).toBe("patient");
  });

  it("should reject registration if email is already taken", async () => {
    await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "Password123",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Jane Doe",
      email: "john.doe@example.com",
      password: "Password456",
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("exists");
  });

  it("should successfully login and issue JWT token", async () => {
    await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "Password123",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "john.doe@example.com",
      password: "Password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty("token");
  });

  it("should reject login with wrong password credentials", async () => {
    await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "Password123",
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "john.doe@example.com",
      password: "WrongPassword",
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Invalid");
  });

  it("should successfully retrieve current profile with valid JWT bearer token", async () => {
    const signupRes = await request(app).post("/api/auth/register").send({
      name: "John Doe",
      email: "john.doe@example.com",
      password: "Password123",
    });

    const token = signupRes.body.data.token;

    const res = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("John Doe");
  });
});
