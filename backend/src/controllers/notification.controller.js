import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as notificationService from '../services/notification.service.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unreadOnly === 'true';
  const result = await notificationService.getUserNotifications(req.user._id, {
    unreadOnly,
  });
  return sendSuccess(res, 200, 'Notifications retrieved.', result);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationAsRead(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, 200, 'Notification marked as read.', {
    notification,
  });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await notificationService.markAllNotificationsAsRead(req.user._id);
  return sendSuccess(res, 200, 'All notifications marked as read.', null);
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const result = await notificationService.deleteNotificationById(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, 200, 'Notification deleted.', result);
});

export const clearNotifications = asyncHandler(async (req, res) => {
  await notificationService.clearUserNotifications(req.user._id);
  return sendSuccess(res, 200, 'Notifications cleared.', null);
});
