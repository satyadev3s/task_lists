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

describe('Projects & Role Permissions API', () => {
  it('supports Project CRUD and enforces owner/admin/member permissions', async () => {
    const owner = await registerUser('Owner User', 'owner@taskflow.io');
    const member = await registerUser('Member User', 'member@taskflow.io');
    const outsider = await registerUser('Outsider User', 'outsider@taskflow.io');

    // Owner creates project with member
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        name: 'Q4 Billing',
        description: 'Enterprise billing rollout',
        memberIds: [member.user.id],
      });

    expect(createRes.statusCode).toBe(201);
    const projectId = createRes.body.data.project.id;

    // Outsider cannot view project
    const outsiderRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outsiderRes.statusCode).toBe(403);

    // Member can view project
    const memberGet = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(memberGet.statusCode).toBe(200);

    // Member cannot update or delete project
    const memberUpdate = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ name: 'Hacked Name' });
    expect(memberUpdate.statusCode).toBe(403);

    const memberDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(memberDelete.statusCode).toBe(403);

    // Owner updates project
    const ownerUpdate = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Q4 Billing v2' });
    expect(ownerUpdate.statusCode).toBe(200);
    expect(ownerUpdate.body.data.project.name).toBe('Q4 Billing v2');

    // Owner deletes project
    const ownerDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(ownerDelete.statusCode).toBe(200);
  });
});
