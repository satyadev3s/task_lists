import mongoose from 'mongoose';
import { Project } from '../models/Project.model.js';
import { Task } from '../models/Task.model.js';
import { User } from '../models/User.model.js';
import { ActivityLog } from '../models/ActivityLog.model.js';
import { ApiError } from '../utils/ApiError.js';
import { createNotification } from './notification.service.js';

export function getUserProjectRole(project, userId) {
  const uid = userId.toString();
  const ownerId = project.owner?._id
    ? project.owner._id.toString()
    : project.owner.toString();
  if (ownerId === uid) return 'owner';

  const entry = (project.members || []).find((m) => {
    const mid = m.user?._id ? m.user._id.toString() : m.user.toString();
    return mid === uid;
  });

  return entry ? entry.role : null;
}

export async function assertProjectAccess(
  projectId,
  userId,
  allowedRoles = ['owner', 'admin', 'member']
) {
  if (!mongoose.isValidObjectId(projectId)) {
    throw new ApiError(400, 'Invalid project ID.');
  }

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const role = getUserProjectRole(project, userId);
  if (!role || !allowedRoles.includes(role)) {
    throw new ApiError(
      403,
      'You do not have permission to perform this action on the project.'
    );
  }

  return { project, role };
}

export async function getAccessibleProjectIds(userId) {
  const projects = await Project.find({
    $or: [{ owner: userId }, { 'members.user': userId }],
  }).select('_id');
  return projects.map((p) => p._id);
}

export async function createProject(ownerId, payload) {
  const uniqueIds = Array.from(
    new Set((payload.memberIds || []).filter((id) => mongoose.isValidObjectId(id)))
  );

  const members = [
    { user: ownerId, role: 'owner' },
    ...uniqueIds
      .filter((id) => id !== ownerId.toString())
      .map((id) => ({ user: id, role: 'member' })),
  ];

  const project = await Project.create({
    name: payload.name,
    description: payload.description || '',
    status: payload.status || 'active',
    dueDate: payload.dueDate ? new Date(payload.dueDate) : undefined,
    owner: ownerId,
    members,
  });

  await ActivityLog.create({
    user: ownerId,
    action: 'project.created',
    entityType: 'project',
    entityId: project._id,
    metadata: { name: project.name },
  });

  await Promise.all(
    members
      .filter((m) => m.user.toString() !== ownerId.toString())
      .map((m) =>
        createNotification({
          recipient: m.user,
          actor: ownerId,
          title: 'Added to project',
          message: `You were added to "${project.name}" as ${m.role}.`,
          type: 'info',
          link: `/projects/${project._id}`,
          projectId: project._id,
        })
      )
  );

  return Project.findById(project._id)
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status');
}

export async function getAccessibleProjects(userId) {
  return Project.find({
    $or: [{ owner: userId }, { 'members.user': userId }],
  })
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status')
    .sort({ createdAt: -1 });
}

export async function getProjectDetails(projectId, userId) {
  await assertProjectAccess(projectId, userId, ['owner', 'admin', 'member']);
  return Project.findById(projectId)
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status');
}

export async function updateProject(projectId, userId, payload) {
  const { project } = await assertProjectAccess(projectId, userId, [
    'owner',
    'admin',
  ]);

  if (payload.name !== undefined) project.name = payload.name;
  if (payload.description !== undefined) project.description = payload.description;
  if (payload.status !== undefined) project.status = payload.status;
  if (payload.dueDate !== undefined) {
    project.dueDate = payload.dueDate ? new Date(payload.dueDate) : null;
  }

  if (Array.isArray(payload.memberIds)) {
    const ownerStr = project.owner.toString();
    const existingRoles = new Map(
      project.members.map((m) => [m.user.toString(), m.role])
    );
    const validIds = Array.from(
      new Set(payload.memberIds.filter((id) => mongoose.isValidObjectId(id)))
    );

    const nextMembers = [{ user: project.owner, role: 'owner' }];
    validIds.forEach((id) => {
      if (id !== ownerStr) {
        nextMembers.push({
          user: id,
          role: existingRoles.get(id) === 'admin' ? 'admin' : 'member',
        });
      }
    });
    project.members = nextMembers;
  }

  await project.save();
  return Project.findById(project._id)
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status');
}

export async function deleteProject(projectId, userId) {
  await assertProjectAccess(projectId, userId, ['owner']);
  await Task.updateMany({ projectId }, { $unset: { projectId: 1 } });
  await Project.findByIdAndDelete(projectId);
  return { deletedId: projectId };
}

export async function addProjectMember(projectId, actorId, { userId, role }) {
  const { project } = await assertProjectAccess(projectId, actorId, [
    'owner',
    'admin',
  ]);

  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new ApiError(404, 'User not found.');
  }

  const alreadyMember = project.members.some(
    (m) => m.user.toString() === userId
  );
  if (alreadyMember) {
    throw new ApiError(409, 'User is already a member of this project.');
  }

  project.members.push({ user: userId, role: role || 'member' });
  await project.save();

  if (userId.toString() !== actorId.toString()) {
    await createNotification({
      recipient: userId,
      actor: actorId,
      title: 'Added to project',
      message: `You were added to "${project.name}" as ${role || 'member'}.`,
      type: 'info',
      link: `/projects/${project._id}`,
      projectId: project._id,
    });
  }

  return Project.findById(project._id)
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status');
}

export async function removeProjectMember(projectId, actorId, memberUserId) {
  const { project } = await assertProjectAccess(projectId, actorId, [
    'owner',
    'admin',
  ]);

  if (project.owner.toString() === memberUserId) {
    throw new ApiError(400, 'Project owner cannot be removed.');
  }

  project.members = project.members.filter(
    (m) => m.user.toString() !== memberUserId
  );
  await project.save();

  return Project.findById(project._id)
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status');
}

export async function updateProjectMemberRole(
  projectId,
  actorId,
  memberUserId,
  role
) {
  const { project } = await assertProjectAccess(projectId, actorId, ['owner']);

  if (project.owner.toString() === memberUserId) {
    throw new ApiError(400, 'Owner role cannot be modified.');
  }

  const member = project.members.find(
    (m) => m.user.toString() === memberUserId
  );
  if (!member) {
    throw new ApiError(404, 'Member not found in this project.');
  }

  member.role = role;
  await project.save();

  if (memberUserId.toString() !== actorId.toString()) {
    await createNotification({
      recipient: memberUserId,
      actor: actorId,
      title: 'Project role updated',
      message: `Your role in "${project.name}" was updated to ${role}.`,
      type: 'info',
      link: `/projects/${project._id}`,
      projectId: project._id,
    });
  }

  return Project.findById(project._id)
    .populate('owner', 'name email role avatarColor avatarInk status')
    .populate('members.user', 'name email role avatarColor avatarInk status');
}
