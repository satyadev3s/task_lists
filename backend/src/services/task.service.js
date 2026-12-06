import mongoose from 'mongoose';
import { Task } from '../models/Task.model.js';
import { ActivityLog } from '../models/ActivityLog.model.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assertProjectAccess,
  getAccessibleProjectIds,
  getUserProjectRole,
} from './project.service.js';
import { createNotification } from './notification.service.js';
import { Project } from '../models/Project.model.js';
import { User } from '../models/User.model.js';

function normalizeStatusValue(status) {
  if (!status) return status;
  return status === 'in-progress' ? 'in_progress' : status;
}

function resolveAssignee(payload) {
  const raw = payload.assignedTo ?? payload.assigneeId;
  if (!raw || !mongoose.isValidObjectId(raw)) return undefined;
  return raw;
}

async function validateAssigneeForProject(assignedTo, project) {
  if (!assignedTo) return;
  const userExists = await User.exists({ _id: assignedTo });
  if (!userExists) {
    throw new ApiError(404, 'Assigned user does not exist.');
  }
  if (project) {
    const role = getUserProjectRole(project, assignedTo);
    if (!role) {
      throw new ApiError(
        400,
        'Assigned user must be a member of the target project.'
      );
    }
  }
}

function parseDueDate(raw) {
  if (!raw) return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

async function ensureTaskPermission(task, userId, { requireManager = false } = {}) {
  const uid = userId.toString();
  const isCreator = task.createdBy?.toString() === uid;
  const isAssignee = task.assignedTo?.toString() === uid;

  if (task.projectId) {
    const project = await Project.findById(task.projectId);
    if (project) {
      const role = getUserProjectRole(project, userId);
      if (!role) {
        throw new ApiError(403, 'You do not have access to this task.');
      }
      if (requireManager && !['owner', 'admin'].includes(role) && !isCreator) {
        throw new ApiError(
          403,
          'Only project owners, admins, or the task creator can delete this task.'
        );
      }
      return;
    }
  }

  if (requireManager && !isCreator) {
    throw new ApiError(403, 'Only the task creator can delete this task.');
  }
  if (!isCreator && !isAssignee) {
    throw new ApiError(403, 'You do not have access to this task.');
  }
}

export async function createTask(userId, payload) {
  let projectId;
  let targetProject = null;
  if (payload.projectId && mongoose.isValidObjectId(payload.projectId)) {
    const access = await assertProjectAccess(payload.projectId, userId, [
      'owner',
      'admin',
      'member',
    ]);
    targetProject = access.project;
    projectId = payload.projectId;
  }

  const assignedTo = resolveAssignee(payload) || userId;
  await validateAssigneeForProject(assignedTo, targetProject);

  const task = await Task.create({
    title: payload.title,
    description: payload.description || '',
    status: normalizeStatusValue(payload.status) || 'todo',
    priority: payload.priority || 'medium',
    planType: payload.planType || 'daily',
    dueDate: parseDueDate(payload.dueDate),
    assignedTo,
    projectId,
    createdBy: userId,
  });

  await ActivityLog.create({
    user: userId,
    action: 'task.created',
    entityType: 'task',
    entityId: task._id,
    metadata: { title: task.title },
  });

  if (assignedTo && assignedTo.toString() !== userId.toString()) {
    await createNotification({
      recipient: assignedTo,
      actor: userId,
      title: 'New task assigned',
      message: `You were assigned "${task.title}".`,
      type: 'info',
      link: '/tasks',
      taskId: task._id,
      projectId,
    });
  }

  return Task.findById(task._id)
    .populate('assignedTo', 'name email role avatarColor avatarInk')
    .populate('projectId', 'name');
}

export async function getTasks(userId, query) {
  const accessFilter = {
    $or: [{ createdBy: userId }, { assignedTo: userId }],
  };

  const conditions = [accessFilter];

  if (query.status && query.status !== 'all') {
    const normalized = normalizeStatusValue(query.status);
    if (normalized === 'in_progress') {
      conditions.push({ status: { $in: ['in_progress', 'in-progress'] } });
    } else {
      conditions.push({ status: normalized });
    }
  }
  if (query.priority && query.priority !== 'all') {
    conditions.push({ priority: query.priority });
  }
  if (query.planType && query.planType !== 'all') {
    conditions.push({ planType: query.planType });
  }
  if (query.projectId && mongoose.isValidObjectId(query.projectId)) {
    conditions.push({ projectId: query.projectId });
  }
  if (query.assignedTo && mongoose.isValidObjectId(query.assignedTo)) {
    conditions.push({ assignedTo: query.assignedTo });
  }
  if (query.dueDate) {
    const start = new Date(`${query.dueDate}T00:00:00.000Z`);
    const end = new Date(`${query.dueDate}T23:59:59.999Z`);
    if (!Number.isNaN(start.getTime())) {
      conditions.push({ dueDate: { $gte: start, $lte: end } });
    }
  }
  if (query.search) {
    const regex = new RegExp(query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    conditions.push({ $or: [{ title: regex }, { description: regex }] });
  }

  const finalFilter = conditions.length > 1 ? { $and: conditions } : accessFilter;

  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 50;
  const skip = (page - 1) * limit;
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const sortField = query.sortBy || 'createdAt';

  const [tasks, total] = await Promise.all([
    Task.find(finalFilter)
      .populate('assignedTo', 'name email role avatarColor avatarInk')
      .populate('projectId', 'name')
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(finalFilter),
  ]);

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getTaskById(taskId, userId) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new ApiError(400, 'Invalid task ID.');
  }

  const task = await Task.findById(taskId)
    .populate('assignedTo', 'name email role avatarColor avatarInk')
    .populate('projectId', 'name');

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  await ensureTaskPermission(task, userId);
  return task;
}

export async function updateTask(taskId, userId, payload) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new ApiError(400, 'Invalid task ID.');
  }

  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  await ensureTaskPermission(task, userId);

  const prevStatus = task.status;
  const prevAssignee = task.assignedTo?.toString();

  if (payload.projectId !== undefined) {
    if (payload.projectId && mongoose.isValidObjectId(payload.projectId)) {
      await assertProjectAccess(payload.projectId, userId, [
        'owner',
        'admin',
        'member',
      ]);
      task.projectId = payload.projectId;
    } else if (payload.projectId === null || payload.projectId === '') {
      task.projectId = undefined;
    }
  }

  if (payload.title !== undefined) task.title = payload.title;
  if (payload.description !== undefined) task.description = payload.description;
  if (payload.status !== undefined) {
    task.status = normalizeStatusValue(payload.status);
  }
  if (payload.priority !== undefined) task.priority = payload.priority;
  if (payload.planType !== undefined) task.planType = payload.planType;
  if (payload.dueDate !== undefined) {
    task.dueDate = parseDueDate(payload.dueDate);
  }

  const nextAssignee = resolveAssignee(payload);
  if (nextAssignee) {
    const targetProject = task.projectId
      ? await Project.findById(task.projectId)
      : null;
    await validateAssigneeForProject(nextAssignee, targetProject);
    task.assignedTo = nextAssignee;
  }

  await task.save();

  if (task.status !== prevStatus) {
    const statusLabel = task.status.replace('_', ' ');
    const notifType = task.status === 'completed' ? 'success' : 'info';

    if (task.assignedTo && task.assignedTo.toString() !== userId.toString()) {
      await createNotification({
        recipient: task.assignedTo,
        actor: userId,
        title: 'Task status updated',
        message: `"${task.title}" moved to ${statusLabel}.`,
        type: notifType,
        link: `/plans/${task.planType || 'daily'}`,
        taskId: task._id,
        projectId: task.projectId,
      });
    }

    if (task.createdBy && task.createdBy.toString() !== userId.toString()) {
      await createNotification({
        recipient: task.createdBy,
        actor: userId,
        title:
          task.status === 'completed'
            ? 'Task completed & submitted'
            : 'Task progress updated',
        message: `"${task.title}" was marked ${statusLabel}.`,
        type: notifType,
        link: `/plans/${task.planType || 'daily'}`,
        taskId: task._id,
        projectId: task.projectId,
      });
    }
  }

  if (
    nextAssignee &&
    nextAssignee !== prevAssignee &&
    nextAssignee !== userId.toString()
  ) {
    await createNotification({
      recipient: nextAssignee,
      actor: userId,
      title: 'Task assigned to you',
      message: `You were assigned "${task.title}".`,
      type: 'info',
      link: '/tasks',
      taskId: task._id,
      projectId: task.projectId,
    });
  }

  return Task.findById(task._id)
    .populate('assignedTo', 'name email role avatarColor avatarInk')
    .populate('projectId', 'name');
}

export async function deleteTask(taskId, userId) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw new ApiError(400, 'Invalid task ID.');
  }

  const task = await Task.findById(taskId);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  await ensureTaskPermission(task, userId, { requireManager: true });
  await Task.findByIdAndDelete(taskId);

  return { deletedId: taskId };
}
