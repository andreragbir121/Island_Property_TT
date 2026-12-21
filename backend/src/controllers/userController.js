import * as userService from '../services/userService.js';

export function getMe(req, res) {
  res.json({ success: true, data: req.user });
}

export async function updateMe(req, res, next) {
  try {
    const user = await userService.updateProfile(req.user._id, req.body);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function updatePassword(req, res, next) {
  try {
    await userService.changePassword(req.user._id, req.body);
    res.json({ success: true, message: 'Password updated' });
  } catch (err) {
    next(err);
  }
}

export async function getAllUsers(req, res, next) {
  try {
    const users = await userService.listUsers();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function setRole(req, res, next) {
  try {
    const user = await userService.updateUserRole(req.params.id, req.body.role);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function setStatus(req, res, next) {
  try {
    const user = await userService.updateUserStatus(req.params.id, req.body.isActive);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}