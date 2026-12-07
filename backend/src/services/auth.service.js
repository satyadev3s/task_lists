import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { User } from '../models/User.model.js';
import { ActivityLog } from '../models/ActivityLog.model.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../utils/generateToken.js';

const AVATAR_PALETTES = [
  { avatarColor: '#DBEAFE', avatarInk: '#1E40AF' },
  { avatarColor: '#E0E7FF', avatarInk: '#3730A3' },
  { avatarColor: '#DCFCE7', avatarInk: '#166534' },
  { avatarColor: '#FEF3C7', avatarInk: '#92400E' },
  { avatarColor: '#FCE7F3', avatarInk: '#9D174D' },
];

function digestRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueTokensAndPersist(user) {
  const payload = { userId: user._id.toString(), email: user.email };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  // Digest first so bcrypt never truncates a >72-byte JWT
  const refreshTokenHash = await bcrypt.hash(
    digestRefreshToken(refreshToken),
    10
  );
  await User.findByIdAndUpdate(user._id, { refreshTokenHash });

  return { accessToken, refreshToken };
}

function createMailTransporter() {
  const host = process.env.EMAIL_HOST || process.env.SMTP_HOST;
  const port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587);
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASS;

  if (!host || !user) return null;
  return nodemailer.createTransport({
    host,
    port,
    auth: { user, pass },
  });
}

function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const count = await User.countDocuments();
  const palette = AVATAR_PALETTES[count % AVATAR_PALETTES.length];
  const otp = generateOtpCode();
  const otpCodeHash = digestRefreshToken(otp);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role: count === 0 ? 'Product Lead' : 'Member',
    systemRole: count === 0 ? 'owner' : 'member',
    isVerified: false,
    otpCodeHash,
    otpExpires: new Date(Date.now() + 15 * 60 * 1000),
    ...palette,
  });

  const transporter = createMailTransporter();
  if (transporter) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_FROM || 'noreply@taskflow.io',
      to: user.email,
      subject: 'TaskFlow Email Verification OTP',
      text: `Your TaskFlow verification code is: ${otp}. It expires in 15 minutes.`,
    });
  }

  const { accessToken, refreshToken } = await issueTokensAndPersist(user);

  await ActivityLog.create({
    user: user._id,
    action: 'user.registered',
    entityType: 'auth',
    entityId: user._id,
  });

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    ...(process.env.NODE_ENV !== 'production' ? { verificationOtp: otp } : {}),
  };
}

export async function verifyEmailOtp({ email, otp }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+otpCodeHash +otpExpires'
  );
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  if (user.isVerified) {
    return { user: user.toJSON(), alreadyVerified: true };
  }
  if (
    !user.otpCodeHash ||
    !user.otpExpires ||
    user.otpExpires < new Date() ||
    user.otpCodeHash !== digestRefreshToken(otp)
  ) {
    throw new ApiError(400, 'Verification OTP is invalid or expired.');
  }

  user.isVerified = true;
  user.otpCodeHash = undefined;
  user.otpExpires = undefined;
  await user.save();

  return { user: user.toJSON(), verified: true };
}

export async function resendEmailOtp(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return { sent: true };
  }
  if (user.isVerified) {
    return { sent: false, alreadyVerified: true };
  }

  const otp = generateOtpCode();
  user.otpCodeHash = digestRefreshToken(otp);
  user.otpExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const transporter = createMailTransporter();
  if (transporter) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_FROM || 'noreply@taskflow.io',
      to: user.email,
      subject: 'TaskFlow Email Verification OTP',
      text: `Your new TaskFlow verification code is: ${otp}.`,
    });
  }

  return {
    sent: true,
    ...(process.env.NODE_ENV !== 'production' ? { verificationOtp: otp } : {}),
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+password'
  );
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (user.accountStatus === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const { accessToken, refreshToken } = await issueTokensAndPersist(user);

  await ActivityLog.create({
    user: user._id,
    action: 'user.logged_in',
    entityType: 'auth',
    entityId: user._id,
  });

  return { user: user.toJSON(), accessToken, refreshToken };
}

export async function refreshAccessToken(refreshToken) {
  if (!refreshToken || typeof refreshToken !== 'string') {
    throw new ApiError(401, 'Refresh token is missing.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Refresh token is invalid or expired.');
  }

  const user = await User.findById(decoded.userId).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw new ApiError(401, 'Session is no longer valid.');
  }

  const matches = await bcrypt.compare(
    digestRefreshToken(refreshToken),
    user.refreshTokenHash
  );
  if (!matches) {
    throw new ApiError(401, 'Refresh token mismatch.');
  }

  const tokens = await issueTokensAndPersist(user);
  return { user: user.toJSON(), ...tokens };
}

export async function logoutUser(userId) {
  if (userId) {
    await User.findByIdAndUpdate(userId, { $unset: { refreshTokenHash: 1 } });
  }
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return { sent: true };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`;

  const transporter = createMailTransporter();
  if (transporter) {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_FROM || 'noreply@taskflow.io',
      to: user.email,
      subject: 'TaskFlow Password Reset',
      text: `Reset your TaskFlow password using this link: ${resetUrl}`,
    });
  }

  return {
    sent: true,
    ...(process.env.NODE_ENV !== 'production' ? { resetToken: rawToken } : {}),
  };
}

export async function resetPassword({ token, password }) {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or expired.');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return { message: 'Password has been reset successfully.' };
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();
  return { message: 'Password updated successfully.' };
}
