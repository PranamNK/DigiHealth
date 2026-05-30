const jwt = require("jsonwebtoken");
const User = require("../models/User");
const logAudit = require("../middleware/auditLogger");

const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || "fallback-super-secret-key-12345",
    {
      expiresIn: "24h",
    },
  );
};

const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, dateOfBirth } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({
        success: false,
        message: "A user with this email address already exists",
      });
    }

    const userCount = await User.countDocuments({});
    let finalRole = role || "patient";

    if (finalRole !== "patient" && userCount > 0) {
      let tempUser;
      if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
      ) {
        try {
          const token = req.headers.authorization.split(" ")[1];
          const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || "fallback-super-secret-key-12345",
          );
          tempUser = await User.findById(decoded.id);
        } catch (error) {}
      }

      if (!tempUser || tempUser.role !== "admin") {
        return res.status(403).json({
          success: false,
          message:
            "Forbidden: Only administrators can register clinicians or other administrators.",
        });
      }

      req.user = tempUser;
    }

    const user = await User.create({
      name,
      email,
      password,
      role: finalRole,
      phone,
      dateOfBirth,
    });

    if (user) {
      if (req.user && req.user.role === "admin") {
        await logAudit({
          action: "CREATE",
          req,
          targetModel: "User",
          targetId: user._id,
          changes: { role: finalRole, email },
        });
      }

      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          dateOfBirth: user.dateOfBirth,
          token: generateToken(user._id),
        },
      });
    } else {
      res.status(400).json({
        success: false,
        message: "Invalid user data provided",
      });
    }
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message:
          "Your account has been deactivated/blocked. Contact an administrator.",
      });
    }

    req.user = user;
    await logAudit({
      action: "LOGIN",
      req,
      targetModel: "User",
      targetId: user._id,
      changes: { email: user.email },
    });

    res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      res.json({
        success: true,
        data: user,
      });
    } else {
      res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }
  } catch (error) {
    next(error);
  }
};

const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.phone = req.body.phone || user.phone;
      user.dateOfBirth = req.body.dateOfBirth || user.dateOfBirth;

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        success: true,
        data: {
          _id: updatedUser._id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
          phone: updatedUser.phone,
          dateOfBirth: updatedUser.dateOfBirth,
        },
      });
    } else {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
};
