import * as authService from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const data = await authService.registerTenant(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const data = await authService.loginUser(req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export function getMe(req, res) {
  res.json({ success: true, data: req.user });
}