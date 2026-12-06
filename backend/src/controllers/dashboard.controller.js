import { Task } from '../models/Task.model.js';
import { ActivityLog } from '../models/ActivityLog.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';

function buildTaskAccessMatch(userId) {
  return {
    $or: [{ createdBy: userId }, { assignedTo: userId }],
  };
}

export const getDashboardStats = asyncHandler(async (req, res) => {
  const matchFilter = buildTaskAccessMatch(req.user._id);
  const now = new Date();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [summaryRows, planRows, createdRows, completedRows, recentActivities] =
    await Promise.all([
      Task.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: null,
            totalTasks: { $sum: 1 },
            completedTasks: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            inProgressTasks: {
              $sum: {
                $cond: [
                  { $in: ['$status', ['in_progress', 'in-progress']] },
                  1,
                  0,
                ],
              },
            },
            todoTasks: {
              $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
            },
            overdueTasks: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$status', 'completed'] },
                      { $ne: ['$dueDate', null] },
                      { $lt: ['$dueDate', now] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Task.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: { $ifNull: ['$planType', 'daily'] },
            total: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
          },
        },
      ]),
      Task.aggregate([
        {
          $match: {
            ...matchFilter,
            createdAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      Task.aggregate([
        {
          $match: {
            ...matchFilter,
            status: 'completed',
            updatedAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      ActivityLog.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(8)
        .select('action entityType entityId metadata createdAt'),
    ]);

  const summary = summaryRows[0];
  const totalTasks = summary?.totalTasks || 0;
  const completedTasks = summary?.completedTasks || 0;
  const inProgressTasks = summary?.inProgressTasks || 0;
  const pendingTasks = (summary?.todoTasks || 0) + inProgressTasks;
  const overdueTasks = summary?.overdueTasks || 0;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const planMap = Object.fromEntries(
    planRows.map((row) => [
      row._id,
      {
        total: row.total,
        completed: row.completed,
        percentage:
          row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0,
      },
    ])
  );

  const planProgress = {
    daily: planMap.daily || { total: 0, completed: 0, percentage: 0 },
    weekly: planMap.weekly || { total: 0, completed: 0, percentage: 0 },
    monthly: planMap.monthly || { total: 0, completed: 0, percentage: 0 },
    yearly: planMap.yearly || { total: 0, completed: 0, percentage: 0 },
  };

  const createdMap = Object.fromEntries(createdRows.map((r) => [r._id, r.count]));
  const completedMap = Object.fromEntries(
    completedRows.map((r) => [r._id, r.count])
  );

  const weeklyChart = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
    weeklyChart.push({
      date: iso,
      day: dayLabel,
      completed: completedMap[iso] || 0,
      created: createdMap[iso] || 0,
    });
  }

  return sendSuccess(res, 200, 'Dashboard statistics retrieved.', {
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    completionPercentage,
    planProgress,
    weeklyChart,
    recentActivities,
  });
});

export const getRecentTasks = asyncHandler(async (req, res) => {
  const matchFilter = buildTaskAccessMatch(req.user._id);
  const tasks = await Task.find(matchFilter)
    .sort({ updatedAt: -1 })
    .limit(5);

  return sendSuccess(res, 200, 'Recent tasks retrieved.', { tasks });
});

export const getUpcomingDeadlines = asyncHandler(async (req, res) => {
  const matchFilter = buildTaskAccessMatch(req.user._id);
  const tasks = await Task.find({
    $and: [
      matchFilter,
      { status: { $ne: 'completed' } },
      { dueDate: { $ne: null } },
    ],
  })
    .sort({ dueDate: 1 })
    .limit(5);

  return sendSuccess(res, 200, 'Upcoming deadlines retrieved.', { tasks });
});
