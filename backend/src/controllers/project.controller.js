import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as projectService from '../services/project.service.js';

export const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.user._id, req.body);
  return sendSuccess(res, 201, 'Project created successfully.', { project });
});

export const getProjects = asyncHandler(async (req, res) => {
  const projects = await projectService.getAccessibleProjects(req.user._id);
  return sendSuccess(res, 200, 'Projects retrieved successfully.', {
    projects,
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectDetails(
    req.params.id,
    req.user._id
  );
  return sendSuccess(res, 200, 'Project retrieved successfully.', { project });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(
    req.params.id,
    req.user._id,
    req.body
  );
  return sendSuccess(res, 200, 'Project updated successfully.', { project });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const result = await projectService.deleteProject(
    req.params.id,
    req.user._id
  );
  return sendSuccess(res, 200, 'Project deleted successfully.', result);
});

export const addMember = asyncHandler(async (req, res) => {
  const project = await projectService.addProjectMember(
    req.params.id,
    req.user._id,
    req.body
  );
  return sendSuccess(res, 200, 'Member added to project.', { project });
});

export const removeMember = asyncHandler(async (req, res) => {
  const project = await projectService.removeProjectMember(
    req.params.id,
    req.user._id,
    req.params.memberId
  );
  return sendSuccess(res, 200, 'Member removed from project.', { project });
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const project = await projectService.updateProjectMemberRole(
    req.params.id,
    req.user._id,
    req.params.memberId,
    req.body.role
  );
  return sendSuccess(res, 200, 'Member role updated.', { project });
});
