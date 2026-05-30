const { connectDB, disconnectDB } = require("../src/config/db");

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  await connectDB();
});

afterAll(async () => {
  await disconnectDB();
});
