import { Task } from '../models/Task.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const getMonthlyCalendarTasks = asyncHandler(async (req, res) => {
  const now = new Date();
  const monthParam = req.query.month; // YYYY-MM

  let year = now.getFullYear();
  let monthIndex = now.getMonth();

  if (typeof monthParam === 'string' && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split('-').map(Number);
    year = y;
    monthIndex = m - 1;
  }

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));

  const conditions = [
    { $or: [{ createdBy: req.user._id }, { assignedTo: req.user._id }] },
    { dueDate: { $gte: start, $lte: end } },
  ];

  if (req.query.status && req.query.status !== 'all') {
    const status =
      req.query.status === 'in-progress' ? 'in_progress' : req.query.status;
    conditions.push({ status });
  }

  if (req.query.priority && req.query.priority !== 'all') {
    conditions.push({ priority: req.query.priority });
  }

  const tasks = await Task.find({ $and: conditions }).sort({ dueDate: 1 });

  const groupedByDate = {};
  tasks.forEach((task) => {
    if (!task.dueDate) return;
    const key = task.dueDate.toISOString().slice(0, 10);
    if (!groupedByDate[key]) groupedByDate[key] = [];
    groupedByDate[key].push(task);
  });

  const resolvedMonth = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  return sendSuccess(res, 200, 'Calendar tasks retrieved.', {
    month: resolvedMonth,
    tasks,
    groupedByDate,
  });
});
