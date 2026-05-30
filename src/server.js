const app = require("./app");
const { connectDB } = require("./config/db");

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    const server = app.listen(PORT, () => {
      console.log(`===================================================`);
      console.log(
        ` DigiHealth Secure Backend Running in ${process.env.NODE_ENV || "development"} mode`,
      );
      console.log(` Local Server: http://localhost:${PORT}`);
      console.log(` Health Check: http://localhost:${PORT}/api/health`);
      console.log(`===================================================`);
    });

    const shutdown = async () => {
      console.log("Shutting down server gracefully...");
      server.close(() => {
        console.log("Process terminated.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  })
  .catch((err) => {
    console.error(
      "Failed to start server due to database connection issue:",
      err.message,
    );
    process.exit(1);
  });
