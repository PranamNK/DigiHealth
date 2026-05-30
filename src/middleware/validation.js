const { validationResult, body } = require("express-validator");

const validateResults = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

const registerValidationRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Please provide a valid email"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
  body("role")
    .optional()
    .isIn(["patient", "clinician", "admin"])
    .withMessage("Invalid role choice"),
  body("phone").optional().trim(),
  body("dateOfBirth")
    .optional()
    .isISO8601()
    .toDate()
    .withMessage("Please provide a valid Date (ISO8601)"),
  validateResults,
];

const loginValidationRules = [
  body("email").isEmail().withMessage("Please provide a valid email"),
  body("password").notEmpty().withMessage("Password is required"),
  validateResults,
];

const emrValidationRules = [
  body("patient").isMongoId().withMessage("Invalid patient ID"),
  body("notes").notEmpty().withMessage("Visit notes are required"),
  body("diagnoses")
    .optional()
    .isArray()
    .withMessage("Diagnoses must be an array of strings"),
  body("medications")
    .optional()
    .isArray()
    .withMessage("Medications must be an array"),
  body("medications.*.name")
    .notEmpty()
    .withMessage("Medication name is required"),
  body("medications.*.dosage")
    .notEmpty()
    .withMessage("Medication dosage is required"),
  body("medications.*.frequency")
    .notEmpty()
    .withMessage("Medication frequency is required"),
  body("medications.*.duration")
    .notEmpty()
    .withMessage("Medication duration is required"),
  body("labResults")
    .optional()
    .isArray()
    .withMessage("Lab results must be an array"),
  body("labResults.*.testName")
    .notEmpty()
    .withMessage("Lab test name is required"),
  body("labResults.*.result")
    .notEmpty()
    .withMessage("Lab result value is required"),
  validateResults,
];

const appointmentValidationRules = [
  body("clinician").isMongoId().withMessage("Invalid clinician ID"),
  body("dateTime")
    .isISO8601()
    .toDate()
    .withMessage("Appointment date/time must be a valid date"),
  body("durationMinutes")
    .optional()
    .isInt({ min: 10, max: 180 })
    .withMessage("Duration must be an integer between 10 and 180 minutes"),
  body("notes").optional().trim(),
  validateResults,
];

const prescriptionValidationRules = [
  body("patient").isMongoId().withMessage("Invalid patient ID"),
  body("appointment")
    .optional()
    .isMongoId()
    .withMessage("Invalid appointment ID"),
  body("medications")
    .isArray({ min: 1 })
    .withMessage("Medications array is required and cannot be empty"),
  body("medications.*.name")
    .notEmpty()
    .withMessage("Medication name is required"),
  body("medications.*.dosage")
    .notEmpty()
    .withMessage("Medication dosage is required"),
  body("medications.*.frequency")
    .notEmpty()
    .withMessage("Medication frequency is required"),
  body("medications.*.duration")
    .notEmpty()
    .withMessage("Medication duration is required"),
  body("medications.*.notes").optional().trim(),
  validateResults,
];

module.exports = {
  registerValidationRules,
  loginValidationRules,
  emrValidationRules,
  appointmentValidationRules,
  prescriptionValidationRules,
};
