import request from 'supertest';
import app from '../src/app.js';

async function registerUser(name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return {
    user: res.body.data.user,
    token: res.body.data.accessToken,
  };
}

describe('Tasks, Pagination, Filtering & Dashboard API', () => {
  it('supports Task CRUD, filtering, pagination, and dashboard stats aggregation', async () => {
    const owner = await registerUser('Maya Lin', 'maya@taskflow.io');
    const assignee = await registerUser('Daniel Okafor', 'daniel@taskflow.io');

    const projectRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Realtime Sync',
        description: 'WebSocket sync engine',
        memberIds: [assignee.user.id],
      });
    const projectId = projectRes.body.data.project.id;

    // Create 3 tasks (1 completed, 1 overdue, 1 in_progress)
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Task Alpha',
        status: 'completed',
        priority: 'high',
        dueDate: '2026-12-20',
        assignedTo: assignee.user.id,
        projectId,
      });

    const overdueTaskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Task Beta Overdue',
        status: 'todo',
        priority: 'urgent',
        dueDate: '2020-01-01',
        assignedTo: assignee.user.id,
        projectId,
      });

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Task Gamma',
        status: 'in_progress',
        priority: 'low',
        dueDate: '2026-12-25',
        assignedTo: owner.user.id,
        projectId,
      });

    // Assignee should have received assignment notifications
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${assignee.token}`);
    expect(notifRes.statusCode).toBe(200);
    expect(notifRes.body.data.notifications.length).toBeGreaterThanOrEqual(2);

    // Filter by status=completed
    const filterRes = await request(app)
      .get('/api/tasks?status=completed')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(filterRes.statusCode).toBe(200);
    expect(filterRes.body.data.tasks.length).toBe(1);
    expect(filterRes.body.data.tasks[0].title).toBe('Task Alpha');

    // Pagination (limit=2, page=1)
    const pageRes = await request(app)
      .get('/api/tasks?limit=2&page=1')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(pageRes.statusCode).toBe(200);
    expect(pageRes.body.data.tasks.length).toBe(2);
    expect(pageRes.body.data.pagination.total).toBe(3);
    expect(pageRes.body.data.pagination.totalPages).toBe(2);

    // Update task status
    const taskId = overdueTaskRes.body.data.task.id;
    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${assignee.token}`)
      .send({ status: 'in_progress' });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.data.task.status).toBe('in_progress');

    // Dashboard stats aggregation
    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.totalTasks).toBe(3);
    expect(statsRes.body.data.completedTasks).toBe(1);
    expect(statsRes.body.data.overdueTasks).toBe(1);
    expect(statsRes.body.data.completionPercentage).toBe(33);

    // Delete task
    const delRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(delRes.statusCode).toBe(200);
  });

  it('filters tasks by planType (daily/weekly/monthly/yearly) and generates due tomorrow and due today reminders', async () => {
    const user = await registerUser('Planner User', 'planner@taskflow.io');
    const todayIso = new Date().toISOString().slice(0, 10);
    const tomorrowIso = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ title: 'Morning standup', planType: 'daily', dueDate: todayIso });

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ title: 'Prepare weekly report', planType: 'weekly', dueDate: tomorrowIso });

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ title: 'Annual goal', planType: 'yearly', dueDate: '2027-01-01' });

    const weeklyRes = await request(app)
      .get('/api/tasks?planType=weekly')
      .set('Authorization', `Bearer ${user.token}`);
    expect(weeklyRes.statusCode).toBe(200);
    expect(weeklyRes.body.data.tasks.length).toBe(1);
    expect(weeklyRes.body.data.tasks[0].title).toBe('Prepare weekly report');

    // Notifications should automatically include both due-today and due-tomorrow reminders
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${user.token}`);
    expect(notifRes.statusCode).toBe(200);
    const titles = notifRes.body.data.notifications.map((n) => n.title);
    expect(titles).toContain('Task due today');
    expect(titles).toContain('Task due tomorrow');

    // A second user must have completely isolated tasks, stats, and notifications
    const userB = await registerUser('Second User', 'userb@taskflow.io');
    const userBTasks = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(userBTasks.statusCode).toBe(200);
    expect(userBTasks.body.data.tasks.length).toBe(0);

    const userBStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(userBStats.statusCode).toBe(200);
    expect(userBStats.body.data.totalTasks).toBe(0);
  });
});
