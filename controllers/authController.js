import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { generateAccessToken, generateRefreshToken } from "../utils/generateTokens.js";

// Signup
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: "User already exists" });

    const user = await User.create({ name, email, password });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save refresh token in DB
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days    

    user.refreshTokens.push({ token: refreshToken, expiresAt });
    await user.save();

    res.json({
      user: { id: user._id, name: user.name, email: user.email },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login
export const login = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    const expiresAt = rememberMe
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    user.refreshTokens.push({ token: refreshToken, expiresAt });
    await user.save();

    res.json({
      user: { id: user._id, name: user.name, email: user.email },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Refresh token
export const refresh = async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(403).json({ message: "Refresh token required" });

  try {
    const user = await User.findOne({ "refreshTokens.token": token });
    if (!user) return res.status(403).json({ message: "Invalid refresh token" });

    const storedToken = user.refreshTokens.find((t) => t.token === token);
    if (new Date() > storedToken.expiresAt) {
      // Remove expired token
      user.refreshTokens = user.refreshTokens.filter((t) => t.token !== token);
      await user.save();
      return res.status(403).json({ message: "Refresh token expired" });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const accessToken = generateAccessToken(decoded.id);

    res.json({ accessToken });
  } catch (err) {
    res.status(403).json({ message: "Invalid refresh token" });
  }
};

// Logout
export const logout = async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ message: "Refresh token required" });

  try {
    const user = await User.findOne({ "refreshTokens.token": token });
    if (!user) return res.status(400).json({ message: "Token not found" });

    user.refreshTokens = user.refreshTokens.filter((t) => t.token !== token);
    await user.save();

    res.json({ message: "Logged out successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
