import User from '../models/User.js';

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function updateProfile(userId, { name, phone }) {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  return User.findByIdAndUpdate(userId, updates, { new: true, runValidators: true });
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw createError('Current password is incorrect', 400);
  }
  user.password = newPassword;
  await user.save();
}

export async function listUsers() {
  return User.find().sort({ createdAt: -1 });
}

export async function createUser(payload) {
  const existing = await User.findOne({ email: payload.email });
  if (existing) throw createError('Email is already in use', 409);
  return User.create(payload);
}

export async function updateUserRole(userId, role) {
  const user = await User.findByIdAndUpdate(userId, { role }, { new: true, runValidators: true });
  if (!user) throw createError('User not found', 404);
  return user;
}

export async function updateUserStatus(userId, isActive) {
  const user = await User.findByIdAndUpdate(userId, { isActive }, { new: true });
  if (!user) throw createError('User not found', 404);
  return user;
}