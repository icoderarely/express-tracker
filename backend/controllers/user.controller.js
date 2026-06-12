import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import z from "zod";
import jwt from "jsonwebtoken";

// register validation
const registerValidation = z.object({
  name: z.string().min(3).max(20).trim(),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(6).max(20).trim(),
});

// login validation
const loginValidation = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(6).max(20).trim(),
});

// register user
export const registerUser = async (req, res) => {
  const result = registerValidation.safeParse(req.body);
  if (!result.success) {
    return res
      .status(400)
      .json({ success: false, message: result.error.message });
  }
  const { name, email, password } = result.data;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res
      .status(400)
      .json({ success: false, message: "User already exists" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashedPassword });

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  res.cookie("token", token, cookieOptions);
  return res
    .status(201)
    .json({ success: true, message: "User created successfully", user, token });
};

// login user
export const loginUser = async (req, res) => {
  const result = loginValidation.safeParse(req.body);
  if (!result.success) {
    return res
      .status(400)
      .json({ success: false, message: result.error.message });
  }
  const { email, password } = result.data;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return res.status(400).json({ success: false, message: "User not found" });
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);
  if (!isPasswordCorrect) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid password" });
  }

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  res.cookie("token", token, cookieOptions);
  return res
    .status(200)
    .json({ success: true, message: "Login successful", user, token });
};

// logout user
export const logoutUser = async (req, res) => {
  res.clearCookie("token");
  return res.status(200).json({ success: true, message: "Logout successful" });
};

// get user profile
export const getUserProfile = async (req, res) => {
  const user = await User.findById(req.user.id).select("name email");
  if (!user) {
    return res.status(400).json({ success: false, message: "User not found" });
  }
  return res.status(200).json({ success: true, user });
};

// update user profile
export const updateUserProfile = async (req, res) => {
  const user = await User.findById(req.user.id).select("name email");
  if (!user) {
    return res.status(400).json({ success: false, message: "User not found" });
  }
  const { name, email } = req.body;
  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    { name, email },
    { new: true },
  ).select("name email");
  return res.status(200).json({ success: true, user: updatedUser });
};

// to change password
export const changePassword = async (req, res) => {
  const result = z
    .object({
      password: z.string().min(6).max(20).trim(),
      newPassword: z.string().min(6).max(20).trim(),
    })
    .safeParse(req.body);
  if (!result.success) {
    return res
      .status(400)
      .json({ success: false, message: result.error.message });
  }
  const { password, newPassword } = result.data;
  const user = await User.findById(req.user.id).select("password");
  if (!user) {
    return res.status(400).json({ success: false, message: "User not found" });
  }
  const isPasswordCorrect = await bcrypt.compare(password, user.password);
  if (!isPasswordCorrect) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid password" });
  }
  const hashedNewPassword = await bcrypt.hash(newPassword, 10);
  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    { password: hashedNewPassword },
    { new: true },
  ).select("name email");
  const token = jwt.sign({ userId: updatedUser._id }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  res.cookie("token", token, cookieOptions);
  return res.status(200).json({
    success: true,
    message: "Password changed successfully",
    user: updatedUser,
    token,
  });
};
