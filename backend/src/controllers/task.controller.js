import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as taskService from '../services/task.service.js';

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.user._id, req.body);
  return sendSuccess(res, 201, 'Task created successfully.', { task });
});

export const getTasks = asyncHandler(async (req, res) => {
  const result = await taskService.getTasks(req.user._id, req.query);
  return sendSuccess(res, 200, 'Tasks retrieved successfully.', result);
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Task retrieved successfully.', { task });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(
    req.params.id,
    req.user._id,
    req.body
  );
  return sendSuccess(res, 200, 'Task updated successfully.', { task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const result = await taskService.deleteTask(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Task deleted successfully.', result);
});
