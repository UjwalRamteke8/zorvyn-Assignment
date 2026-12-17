import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import admin from "../config/firebaseAdmin.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";

export const createToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Please provide name, email, and password" });
  }

  const userExists = await User.findOne({ email });

  if (userExists) {
    return res.status(400).json({ message: "User already exists with this email" });
  }

  const assignedRole = ["Admin", "Analyst", "Viewer"].includes(role)
    ? role
    : "Viewer";

  const user = await User.create({
    name,
    email,
    password,
    role: assignedRole,
    status: "Active",
  });

  if (user) {
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      token: createToken(user._id, user.role),
    });
  } else {
    res.status(400).json({ message: "Invalid user data received" });
  }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Please provide an email and password" });
  }

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (user.status === "Inactive") {
    return res.status(403).json({ message: "Your account is deactivated. Please contact an Admin." });
  }

  res.status(200).json({
    success: true,
    message: "Login successful",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
    token: createToken(user._id, user.role),
  });
});

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
export const getProfile = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required." });
  }

  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      status: req.user.status,
    },
  });
});

// @desc    Dashboard login with Firebase token
// @route   POST /api/auth/dashboard-login
// @access  Public
export const dashboardLogin = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Missing token" });
  }

  const idToken = authHeader.split(" ")[1];

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    const user = await User.findOne({ email: decoded.email });

    if (!user) {
      return res.status(404).json({ message: "User not found in database" });
    }

    if (!["Admin", "Analyst", "Viewer"].includes(user.role)) {
      return res.status(403).json({ message: "Access denied: Invalid role assignment" });
    }

    if (user.status === "Inactive") {
      return res.status(403).json({ message: "Access denied: Account is currently inactive" });
    }

    res.status(200).json({
      success: true,
      message: "User verified successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      token: createToken(user._id, user.role),
    });
  } catch (err) {
    console.error("Verify user error:", err);
    res.status(401).json({ message: "Invalid token or authentication error" });
  }
});