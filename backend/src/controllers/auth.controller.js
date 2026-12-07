import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as authService from '../services/auth.service.js';

function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/auth',
  };
}

function setRefreshCookie(res, refreshToken) {
  res.cookie('refreshToken', refreshToken, {
    ...getRefreshCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, verificationOtp } =
    await authService.registerUser(req.body);
  setRefreshCookie(res, refreshToken);
  return sendSuccess(res, 201, 'Account created successfully.', {
    user,
    accessToken,
    token: accessToken,
    refreshToken,
    ...(verificationOtp ? { verificationOtp } : {}),
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmailOtp(req.body);
  return sendSuccess(res, 200, 'Email verified successfully.', result);
});

export const resendOtp = asyncHandler(async (req, res) => {
  const result = await authService.resendEmailOtp(req.body.email);
  return sendSuccess(res, 200, 'Verification OTP sent.', result);
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(
    req.body
  );
  setRefreshCookie(res, refreshToken);
  return sendSuccess(res, 200, 'Logged in successfully.', {
    user,
    accessToken,
    token: accessToken,
    refreshToken,
  });
});

export const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  const { user, accessToken, refreshToken: nextRefresh } =
    await authService.refreshAccessToken(token);
  setRefreshCookie(res, nextRefresh);
  return sendSuccess(res, 200, 'Token refreshed.', {
    user,
    accessToken,
    token: accessToken,
    refreshToken: nextRefresh,
  });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user?._id);
  res.clearCookie('refreshToken', getRefreshCookieOptions());
  return sendSuccess(res, 200, 'Logged out successfully.', null);
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Current user retrieved.', {
    user: req.user.toJSON(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  return sendSuccess(
    res,
    200,
    'If an account exists for that email, a reset link has been sent.',
    result
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  return sendSuccess(res, 200, result.message, null);
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeUserPassword(req.user._id, req.body);
  return sendSuccess(res, 200, result.message, null);
});
