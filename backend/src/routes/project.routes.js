import { Router } from 'express';
import * as projectController from '../controllers/project.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  addMemberSchema,
  createProjectSchema,
  updateMemberRoleSchema,
  updateProjectSchema,
} from '../validators/project.validator.js';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  validate(createProjectSchema),
  projectController.createProject
);
router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProjectById);
router.patch(
  '/:id',
  validate(updateProjectSchema),
  projectController.updateProject
);
router.delete('/:id', projectController.deleteProject);

router.post(
  '/:id/members',
  validate(addMemberSchema),
  projectController.addMember
);
router.delete('/:id/members/:memberId', projectController.removeMember);
router.patch(
  '/:id/members/:memberId',
  validate(updateMemberRoleSchema),
  projectController.updateMemberRole
);

export default router;
