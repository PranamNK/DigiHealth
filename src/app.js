const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const dotenv = require("dotenv");
const routes = require("./routes");
const errorHandler = require("./middleware/errorHandler");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.use("/api", routes);

app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Not Found - Path ${req.originalUrl} does not exist`,
  });
});

app.use(errorHandler);

module.exports = app;
