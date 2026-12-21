import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function registerTenant({ name, email, phone, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw createError('Email is already registered', 409);

  const user = await User.create({ name, email, phone, password, role: 'Tenant' });
  const token = signToken(user._id);
  return { token, user };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw createError('Invalid email or password', 401);
  }

  const token = signToken(user._id);
  return { token, user: user.toJSON() };
}