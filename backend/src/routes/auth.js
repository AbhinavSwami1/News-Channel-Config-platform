const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');
const usersRepo = require('../db/repositories/usersRepo');
const { hashPassword, comparePassword, generateToken } = require('../services/authService');
const requireAuth = require('../middleware/requireAuth');
const requireAdmin = require('../middleware/requireAdmin');

// POST /api/auth/register  { username, password }
// SECURITY: only works for the very first user (bootstrap). After that,
// registration is closed -- new team members must be created by an admin
// via POST /api/auth/users.
router.post('/register', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !username.trim() || !password || password.length < 6) {
    throw new AppError('Username required, password must be at least 6 characters', 400);
  }

  const userCount = await usersRepo.countUsers();
  if (userCount > 0) {
    throw new AppError('Registration is closed. Ask an admin to create your account.', 403);
  }

  const password_hash = await hashPassword(password);
  const user = await usersRepo.createUser({
    username: username.trim(),
    password_hash,
    is_admin: 1 // first user is always admin
  });

  const token = generateToken(user);
  res.json({ token, user: { id: user.id, username: user.username, is_admin: !!user.is_admin } });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    throw new AppError('Username and password are required', 400);
  }

  const user = await usersRepo.getUserByUsername(username.trim());
  if (!user) {
    throw new AppError('Invalid username or password', 401);
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid username or password', 401);
  }

  const token = generateToken(user);
  res.json({ token, user: { id: user.id, username: user.username, is_admin: !!user.is_admin } });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await usersRepo.getUserById(req.user.userId);
  if (!user) throw new AppError('User not found', 404);
  res.json({ user: { id: user.id, username: user.username, is_admin: !!user.is_admin } });
}));

router.get('/users', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const users = await usersRepo.getAllUsers();
  res.json({ users: users.map(u => ({ ...u, is_admin: !!u.is_admin })) });
}));

router.post('/users', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const { username, password, is_admin } = req.body;
  if (!username || !username.trim() || !password || password.length < 6) {
    throw new AppError('Username required, password must be at least 6 characters', 400);
  }

  const existing = await usersRepo.getUserByUsername(username.trim());
  if (existing) {
    throw new AppError('Username already taken', 409);
  }

  const password_hash = await hashPassword(password);
  const user = await usersRepo.createUser({
    username: username.trim(),
    password_hash,
    is_admin: is_admin ? 1 : 0
  });

  res.json({ user: { id: user.id, username: user.username, is_admin: !!user.is_admin } });
}));

router.put('/users/:id/password', requireAuth, asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) {
    throw new AppError('Password must be at least 6 characters', 400);
  }

  const isSelf = req.user.userId === req.params.id;
  if (!isSelf && !req.user.is_admin) {
    throw new AppError('You can only change your own password', 403);
  }

  const user = await usersRepo.getUserById(req.params.id);
  if (!user) throw new AppError('User not found', 404);

  const password_hash = await hashPassword(password);
  await usersRepo.updatePassword(req.params.id, password_hash);

  res.json({ success: true });
}));

router.delete('/users/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const user = await usersRepo.getUserById(req.params.id);
  if (!user) throw new AppError('User not found', 404);

  const totalUsers = await usersRepo.countUsers();
  if (totalUsers <= 1) {
    throw new AppError('Cannot delete the last remaining user', 400);
  }

  if (user.is_admin) {
    const adminCount = await usersRepo.countAdmins();
    if (adminCount <= 1) {
      throw new AppError('Cannot delete the last remaining admin', 400);
    }
  }

  await usersRepo.deleteUser(req.params.id);
  res.json({ success: true });
}));

module.exports = router;

