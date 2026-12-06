import request from 'supertest';
import app from '../src/app.js';

async function registerUser(name, email, password = 'Password123!') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });
  return {
    user: res.body.data.user,
    token: res.body.data.accessToken,
    cookies: res.headers['set-cookie'],
  };
}

describe('Security, Users, Notifications & Edge Cases', () => {
  it('rotates refresh tokens on refresh and invalidates old refresh token', async () => {
    const agent = request.agent(app);
    const regRes = await agent.post('/api/auth/register').send({
      name: 'Token Tester',
      email: 'tokens@taskflow.io',
      password: 'Password123!',
    });

    const firstCookie = regRes.headers['set-cookie'];

    // First refresh succeeds and rotates cookie
    const refresh1 = await agent.post('/api/auth/refresh-token');
    expect(refresh1.statusCode).toBe(200);
    expect(refresh1.body.data.accessToken).toBeDefined();

    // Replaying the old refresh cookie must fail (SHA-256 + bcrypt check)
    const replayRes = await request(app)
      .post('/api/auth/refresh-token')
      .set('Cookie', firstCookie);
    expect(replayRes.statusCode).toBe(401);
  });

  it('invalidates session on logout and supports forgot/reset/change password', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/auth/register').send({
      name: 'Reset User',
      email: 'reset@taskflow.io',
      password: 'Password123!',
    });
    const accessToken = reg.body.data.accessToken;

    // Logout clears refreshTokenHash
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(logoutRes.statusCode).toBe(200);

    const afterLogoutRefresh = await agent.post('/api/auth/refresh-token');
    expect(afterLogoutRefresh.statusCode).toBe(401);

    // Forgot & reset password
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'reset@taskflow.io' });
    expect(forgotRes.statusCode).toBe(200);
    const rawResetToken = forgotRes.body.data.resetToken;
    expect(rawResetToken).toBeDefined();

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: rawResetToken, password: 'NewPassword456!' });
    expect(resetRes.statusCode).toBe(200);

    // Login with new password succeeds
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'reset@taskflow.io',
      password: 'NewPassword456!',
    });
    expect(loginRes.statusCode).toBe(200);
  });

  it('supports user profile update, team listing, and rejects invalid ObjectIds', async () => {
    const user = await registerUser('Priya Nair', 'priya@taskflow.io');

    const profileRes = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${user.token}`);
    expect(profileRes.statusCode).toBe(200);

    const patchRes = await request(app)
      .patch('/api/users/profile')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ role: 'Frontend Lead', bio: 'Building TaskFlow UI' });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.data.user.role).toBe('Frontend Lead');

    const teamRes = await request(app)
      .get('/api/users/team')
      .set('Authorization', `Bearer ${user.token}`);
    expect(teamRes.statusCode).toBe(200);
    expect(teamRes.body.data.members.length).toBeGreaterThanOrEqual(1);

    const invalidTaskRes = await request(app)
      .get('/api/tasks/not-a-valid-object-id')
      .set('Authorization', `Bearer ${user.token}`);
    expect(invalidTaskRes.statusCode).toBe(400);
  });

  it('enforces project member validation on task assignment and unsets projectId on project deletion', async () => {
    const owner = await registerUser('Owner', 'prjowner@taskflow.io');
    const outsider = await registerUser('Outsider', 'prjoutsider@taskflow.io');
    const member = await registerUser('Member', 'prjmember@taskflow.io');

    const prjRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Security Audit', description: 'MERN hardening' });
    const projectId = prjRes.body.data.project.id;

    // Cannot assign task to non-project member
    const badAssign = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Assign outsider test',
        projectId,
        assignedTo: outsider.user.id,
      });
    expect(badAssign.statusCode).toBe(400);

    // Owner adds member, promotes to admin, then removes
    const addMember = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ userId: member.user.id, role: 'member' });
    expect(addMember.statusCode).toBe(200);

    const promoteMember = await request(app)
      .patch(`/api/projects/${projectId}/members/${member.user.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ role: 'admin' });
    expect(promoteMember.statusCode).toBe(200);

    // Create task in project, then delete project and ensure task survives without dangling projectId
    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Surviving Task',
        projectId,
        assignedTo: member.user.id,
      });
    const taskId = taskRes.body.data.task.id;

    // Member checks notifications (added to project + role updated + task assigned) & marks read
    const notifList = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${member.token}`);
    expect(notifList.statusCode).toBe(200);
    expect(notifList.body.data.notifications.length).toBe(3);

    const notifId = notifList.body.data.notifications[0].id;
    const markOne = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(markOne.statusCode).toBe(200);
    expect(markOne.body.data.notification.read).toBe(true);

    const delProject = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(delProject.statusCode).toBe(200);

    const survivingTask = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(survivingTask.statusCode).toBe(200);
    expect(survivingTask.body.data.task.projectId).toBeUndefined();

    // Dashboard endpoints respond 200
    const recentRes = await request(app)
      .get('/api/dashboard/recent-tasks')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(recentRes.statusCode).toBe(200);

    const deadlinesRes = await request(app)
      .get('/api/dashboard/upcoming-deadlines')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(deadlinesRes.statusCode).toBe(200);
  });

  it('allows owner/admin to delete a member user and blocks non-admin users', async () => {
    const owner = await registerUser('Workspace Owner', 'wsowner@taskflow.io');
    const member = await registerUser('Regular Member', 'wsmember@taskflow.io');

    expect(owner.user.systemRole).toBe('owner');
    expect(member.user.systemRole).toBe('member');

    // Member cannot delete owner
    const forbiddenRes = await request(app)
      .delete(`/api/users/${owner.user.id}`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(forbiddenRes.statusCode).toBe(403);

    // Owner cannot delete self
    const selfDeleteRes = await request(app)
      .delete(`/api/users/${owner.user.id}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(selfDeleteRes.statusCode).toBe(400);

    // Owner creates a task assigned to member, then deletes member
    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Task before user deletion',
        assignedTo: member.user.id,
      });
    const taskId = taskRes.body.data.task.id;

    const deleteRes = await request(app)
      .delete(`/api/users/${member.user.id}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(deleteRes.statusCode).toBe(200);

    const updatedTask = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(updatedTask.statusCode).toBe(200);
    expect(updatedTask.body.data.task.assignedTo).toBeUndefined();
  });

  it('automatically deletes expired notifications when the day or time expires', async () => {
    const user = await registerUser('Expiry User', 'expiry@taskflow.io');
    const { Notification } = await import(
      '../src/models/Notification.model.js'
    );

    // Create an expired notification and an active notification
    await Notification.create({
      recipient: user.user.id,
      title: 'Expired reminder',
      message: 'Yesterday task reminder',
      expiresAt: new Date(Date.now() - 60 * 1000),
    });
    await Notification.create({
      recipient: user.user.id,
      title: 'Active reminder',
      message: 'Today task reminder',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${user.token}`);

    expect(res.statusCode).toBe(200);
    const titles = res.body.data.notifications.map((n) => n.title);
    expect(titles).not.toContain('Expired reminder');
    expect(titles).toContain('Active reminder');

    // Delete single notification
    const activeNotif = res.body.data.notifications.find(
      (n) => n.title === 'Active reminder'
    );
    const delOne = await request(app)
      .delete(`/api/notifications/${activeNotif.id}`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(delOne.statusCode).toBe(200);
  });

  it('verifies email OTP, returns calendar & enhanced dashboard stats, and deletes own account', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'OTP Planner',
      email: 'otp@taskflow.io',
      password: 'Password123!',
    });
    expect(reg.statusCode).toBe(201);
    expect(reg.body.data.user.isVerified).toBe(false);
    const otp = reg.body.data.verificationOtp;
    const token = reg.body.data.accessToken;

    const verifyRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ email: 'otp@taskflow.io', otp });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.data.user.isVerified).toBe(true);

    // Create task & check calendar + enhanced dashboard
    const todayIso = new Date().toISOString().slice(0, 10);
    const monthStr = todayIso.slice(0, 7);

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Calendar item', planType: 'monthly', dueDate: todayIso });

    const calRes = await request(app)
      .get(`/api/calendar?month=${monthStr}`)
      .set('Authorization', `Bearer ${token}`);
    expect(calRes.statusCode).toBe(200);
    expect(calRes.body.data.tasks.length).toBe(1);
    expect(calRes.body.data.groupedByDate[todayIso].length).toBe(1);

    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.data.planProgress.monthly.total).toBe(1);
    expect(statsRes.body.data.weeklyChart.length).toBe(7);

    // Delete own account
    const delMe = await request(app)
      .delete('/api/users/me')
      .set('Authorization', `Bearer ${token}`);
    expect(delMe.statusCode).toBe(200);

    const afterDel = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDel.statusCode).toBe(401);
  });
});
