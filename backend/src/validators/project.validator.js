import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z
    .string({ required_error: 'Project name is required' })
    .trim()
    .min(2, 'Project name must be at least 2 characters')
    .max(120, 'Project name must be at most 120 characters'),
  description: z.string().trim().max(1000).optional().default(''),
  status: z.enum(['active', 'on_hold', 'completed']).optional().default('active'),
  dueDate: z.string().trim().optional().nullable(),
  memberIds: z.array(z.string().trim()).optional().default([]),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(['active', 'on_hold', 'completed']).optional(),
  dueDate: z.string().trim().optional().nullable(),
  memberIds: z.array(z.string().trim()).optional(),
});

export const addMemberSchema = z.object({
  userId: z.string({ required_error: 'userId is required' }).trim().min(1),
  role: z.enum(['admin', 'member']).optional().default('member'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['admin', 'member']),
});
