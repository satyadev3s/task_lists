import { Notification } from '../models/Notification.model.js';
import { Task } from '../models/Task.model.js';
import { ApiError } from '../utils/ApiError.js';

export async function createNotification({
  recipient,
  actor,
  title,
  message,
  type = 'info',
  link = '/tasks',
  taskId,
  projectId,
  expiresAt,
}) {
  if (!recipient) return null;
  const defaultExpiry = new Date();
  defaultExpiry.setHours(23, 59, 59, 999);

  return Notification.create({
    recipient,
    actor,
    title,
    message,
    type,
    link,
    taskId,
    projectId,
    expiresAt: expiresAt || defaultExpiry,
  });
}

export async function syncDueTaskReminders(userId) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const endOfTomorrow = new Date(endOfToday.getTime() + 24 * 60 * 60 * 1000);

  const dueTasks = await Task.find({
    $or: [{ createdBy: userId }, { assignedTo: userId }],
    status: { $ne: 'completed' },
    dueDate: { $ne: null, $lte: endOfTomorrow },
  }).limit(25);

  for (const task of dueTasks) {
    const isOverdue = task.dueDate < startOfToday;
    const isDueTomorrow = task.dueDate > endOfToday;

    const reminderTitle = isOverdue
      ? 'Overdue task reminder'
      : isDueTomorrow
      ? 'Task due tomorrow'
      : 'Task due today';

    const timingText = isOverdue
      ? 'is overdue'
      : isDueTomorrow
      ? 'is due tomorrow'
      : 'is due today';

    const existing = await Notification.exists({
      recipient: userId,
      taskId: task._id,
      title: reminderTitle,
      createdAt: { $gte: startOfToday },
    });

    if (!existing) {
      await Notification.create({
        recipient: userId,
        title: reminderTitle,
        message: `"${task.title}" (${task.planType || 'daily'} plan) ${timingText}.`,
        type: isOverdue ? 'warning' : 'info',
        link: `/plans/${task.planType || 'daily'}`,
        taskId: task._id,
        expiresAt: endOfToday,
      });
    }
  }
}

export async function purgeExpiredNotifications(userId) {
  await Notification.deleteMany({
    recipient: userId,
    expiresAt: { $lte: new Date() },
  });
}

export async function getUserNotifications(userId, { unreadOnly = false } = {}) {
  await purgeExpiredNotifications(userId);
  await syncDueTaskReminders(userId);

  const filter = { recipient: userId };
  if (unreadOnly) {
    filter.read = false;
  }
  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(50);
  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    read: false,
  });
  return { notifications, unreadCount };
}

export async function markNotificationAsRead(userId, notificationId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { read: true },
    { new: true }
  );
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }
  return notification;
}

export async function markAllNotificationsAsRead(userId) {
  await Notification.updateMany(
    { recipient: userId, read: false },
    { read: true }
  );
  return { updated: true };
}

export async function deleteNotificationById(userId, notificationId) {
  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
  });
  if (!deleted) {
    throw new ApiError(404, 'Notification not found.');
  }
  return { deletedId: notificationId };
}

export async function clearUserNotifications(userId) {
  await Notification.deleteMany({ recipient: userId });
  return { cleared: true };
}
