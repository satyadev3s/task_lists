import { z } from 'zod';

const statusEnum = z.enum(['todo', 'in_progress', 'in-progress', 'completed']);
const priorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);
const planTypeEnum = z.enum(['daily', 'weekly', 'monthly', 'yearly']);

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(2, 'Task title must be at least 2 characters')
    .max(200, 'Task title must be at most 200 characters'),
  description: z.string().trim().max(2000).optional().default(''),
  status: statusEnum.optional().default('todo'),
  priority: priorityEnum.optional().default('medium'),
  planType: planTypeEnum.optional().default('daily'),
  dueDate: z.string().trim().optional().nullable(),
  assignedTo: z.string().trim().optional().nullable(),
  assigneeId: z.string().trim().optional().nullable(),
  projectId: z.string().trim().optional().nullable(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  status: statusEnum.optional(),
  priority: priorityEnum.optional(),
  planType: planTypeEnum.optional(),
  dueDate: z.string().trim().optional().nullable(),
  assignedTo: z.string().trim().optional().nullable(),
  assigneeId: z.string().trim().optional().nullable(),
  projectId: z.string().trim().optional().nullable(),
});

export const taskQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  priority: z.string().trim().optional(),
  planType: z.string().trim().optional(),
  projectId: z.string().trim().optional(),
  assignedTo: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  sortBy: z
    .enum(['dueDate', 'createdAt', 'updatedAt', 'priority', 'title'])
    .optional()
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
