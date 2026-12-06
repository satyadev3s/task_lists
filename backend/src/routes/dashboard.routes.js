import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/stats', dashboardController.getDashboardStats);
router.get('/recent-tasks', dashboardController.getRecentTasks);
router.get('/upcoming-deadlines', dashboardController.getUpcomingDeadlines);

export default router;
