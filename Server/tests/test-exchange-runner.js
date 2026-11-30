import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.js';
import { exchangeCode, logout } from '../controllers/auth.controller.js';

// In-memory user mock to run tests without live MongoDB connection
const mockUsers = new Map();
User.findOne = async function (filter) {
  return mockUsers.get(filter.email) || null;
};
User.create = async function (data) {
  const user = {
    _id: 'mock-id-' + Date.now(),
    ...data,
    save: async function () {
      mockUsers.set(this.email, this);
      return this;
    }
  };
  mockUsers.set(data.email, user);
  return user;
};

// 1. Mock Hub IdP server on port 5181
const usedCodes = new Set();
const hubServer = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/token') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const { client_id, client_secret, code } = JSON.parse(body);

      if (client_id !== 'learn' || client_secret !== 'learn-secret-test') {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Invalid client credentials' }));
      }

      if (usedCodes.has(code)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Invalid, expired, or already-used authorization code' }));
      }

      if (code === 'valid-code-1') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({
          sub: 'hub-user-1',
          email: 'instructor@hub.com',
          email_verified: true,
          name: 'Jane Teacher',
          role: 'instructor'
        }));
      }

      if (code === 'unverified-code-1') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({
          sub: 'hub-user-2',
          email: 'unverified@hub.com',
          email_verified: false,
          name: 'Unverified Student',
          role: 'student'
        }));
      }

      if (code === 'reused-code-1') {
        usedCodes.add(code);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({
          sub: 'hub-user-3',
          email: 'reused@hub.com',
          email_verified: true,
          name: 'Reused Code User',
          role: 'student'
        }));
      }

      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Code not recognized' }));
    });
    return;
  }
  res.writeHead(404);
  res.end();
});

hubServer.listen(5181, () => {
  // 2. InstructorIndex Express backend on port 5182
  process.env.HUB_URL = 'http://127.0.0.1:5181';
  process.env.HUB_CLIENT_ID = 'learn';
  process.env.HUB_CLIENT_SECRET = 'learn-secret-test';
  process.env.SECRET_KEY = 'test-jwt-secret-key-for-instructor-index-auth';

  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.post('/api/v1/auth/exchange', exchangeCode);
  app.get('/api/v1/auth/logout', logout);

  const backendServer = app.listen(5182, () => {
    console.log('TEST_HARNESS_READY:http://127.0.0.1:5182');
  });
});
