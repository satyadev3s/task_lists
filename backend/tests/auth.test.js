import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

describe('Authentication API', () => {
  const userPayload = {
    name: 'Maya Lin',
    email: 'maya.lin@taskflow.io',
    password: 'Password123!',
  };

  it('registers a new user and sets refreshToken cookie', async () => {
    const res = await request(app).post('/api/auth/register').send(userPayload);

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(userPayload.email);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const res = await request(app).post('/api/auth/register').send(userPayload);

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('validates invalid registration input with Zod', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'M',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send(userPayload);

    const badRes = await request(app).post('/api/auth/login').send({
      email: userPayload.email,
      password: 'WrongPassword!',
    });
    expect(badRes.statusCode).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: userPayload.email,
      password: userPayload.password,
    });
    expect(goodRes.statusCode).toBe(200);
    expect(goodRes.body.data.accessToken).toBeDefined();
  });

  it('rejects unauthorized access and expired JWT tokens', async () => {
    const noAuth = await request(app).get('/api/auth/me');
    expect(noAuth.statusCode).toBe(401);

    const expiredToken = jwt.sign(
      { userId: '507f1f77bcf86cd799439011', email: userPayload.email },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '-10s' }
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.statusCode).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });

  it('refreshes access token using HTTP-only refresh cookie', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(userPayload);

    const refreshRes = await agent.post('/api/auth/refresh-token');
    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeDefined();
  });
});
