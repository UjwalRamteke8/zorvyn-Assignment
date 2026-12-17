// middleware/validatorMiddleware.js
import { body, validationResult } from "express-validator";

// 1. Define validation rules for creating/updating a finance record
export const validateFinanceRecord = [
  body("amount")
    .isNumeric().withMessage("Amount must be a valid number")
    .isFloat({ gt: 0 }).withMessage("Amount must be greater than zero"),

  body("type")
    .isIn(["Income", "Expense"]).withMessage("Type must be exactly 'Income' or 'Expense'"),

  body("category")
    .notEmpty().withMessage("Category is required")
    .trim(),

  body("date")
    .optional()
    .isISO8601().withMessage("Date must be a valid ISO 8601 format (e.g., YYYY-MM-DD)"),
];

// 2. Middleware to check the results of the rules above
export const checkValidationResult = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Input validation failed",
      errors: errors.array().map(err => ({ field: err.path, message: err.msg })),
    });
  }
  next();
};

// 3. Validation rules for user registration
export const validateUserRegistration = [
  body("name")
    .notEmpty().withMessage("Name is required")
    .isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),

  body("email")
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Must be a valid email address")
    .normalizeEmail(),

  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),

  body("role")
    .optional()
    .isIn(["Admin", "Analyst", "Viewer"]).withMessage("Role must be Admin, Analyst, or Viewer"),
];

// 4. Validation rules for user update
export const validateUserUpdate = [
  body("role")
    .optional()
    .isIn(["Admin", "Analyst", "Viewer"]).withMessage("Role must be Admin, Analyst, or Viewer"),

  body("status")
    .optional()
    .isIn(["Active", "Inactive"]).withMessage("Status must be Active or Inactive"),
];