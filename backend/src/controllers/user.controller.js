import mongoose from 'mongoose';
import { User } from '../models/User.model.js';
import { Project } from '../models/Project.model.js';
import { Task } from '../models/Task.model.js';
import { Notification } from '../models/Notification.model.js';
import { ActivityLog } from '../models/ActivityLog.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 200, 'Profile retrieved.', {
    user: req.user.toJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, role, bio, status } = req.body;

  if (email && email.toLowerCase() !== req.user.email) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'Email is already in use by another account.');
    }
  }

  const updated = await User.findByIdAndUpdate(
    req.user._id,
    {
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email: email.toLowerCase() } : {}),
      ...(role !== undefined ? { role } : {}),
      ...(bio !== undefined ? { bio } : {}),
      ...(status !== undefined ? { status } : {}),
    },
    { new: true, runValidators: true }
  );

  return sendSuccess(res, 200, 'Profile updated successfully.', {
    user: updated.toJSON(),
  });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file.');
  }
  const avatarUrl = `/uploads/${req.file.filename}`;
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { avatarUrl },
    { new: true }
  );
  return sendSuccess(res, 200, 'Profile picture updated.', {
    user: updated.toJSON(),
  });
});

export const getTeamMembers = asyncHandler(async (_req, res) => {
  const members = await User.find({})
    .select(
      'name email role systemRole status avatarUrl avatarColor avatarInk createdAt'
    )
    .sort({ name: 1 });
  return sendSuccess(res, 200, 'Team members retrieved.', { members });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (!['owner', 'admin'].includes(req.user.systemRole)) {
    throw new ApiError(403, 'Only administrators can delete users.');
  }

  const targetId = req.params.id;
  if (!mongoose.isValidObjectId(targetId)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  if (targetId === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot delete your own account.');
  }

  const targetUser = await User.findById(targetId);
  if (!targetUser) {
    throw new ApiError(404, 'User not found.');
  }

  if (targetUser.systemRole === 'owner' && req.user.systemRole !== 'owner') {
    throw new ApiError(403, 'Only an owner can delete an owner account.');
  }

  await Promise.all([
    Project.updateMany(
      { 'members.user': targetId },
      { $pull: { members: { user: targetId } } }
    ),
    Task.updateMany(
      { assignedTo: targetId },
      { $unset: { assignedTo: 1 } }
    ),
    Notification.deleteMany({ recipient: targetId }),
  ]);

  await User.findByIdAndDelete(targetId);

  return sendSuccess(res, 200, 'User deleted successfully.', {
    deletedId: targetId,
  });
});

export const deleteMyAccount = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  await Promise.all([
    Task.deleteMany({ createdBy: userId }),
    Notification.deleteMany({ recipient: userId }),
    ActivityLog.deleteMany({ user: userId }),
    Project.updateMany(
      { 'members.user': userId },
      { $pull: { members: { user: userId } } }
    ),
  ]);
  await User.findByIdAndDelete(userId);
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api/auth',
  });
  return sendSuccess(res, 200, 'Account deleted successfully.', null);
});
