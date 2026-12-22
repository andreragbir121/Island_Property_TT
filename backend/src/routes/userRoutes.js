import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  getMe,
  updateMe,
  updatePassword,
  getAllUsers,
  createUser,
  setRole,
  setStatus,
} from '../controllers/userController.js';

const router = Router();
router.use(protect);

// Current logged-in user
router.get('/me', getMe);
router.patch('/me', updateMe);
router.patch('/me/password', updatePassword);

// Administrator user management
router.get('/', authorize('Administrator'), getAllUsers);
router.post('/', authorize('Administrator'), createUser);
router.patch('/:id/role', authorize('Administrator'), setRole);
router.patch('/:id/status', authorize('Administrator'), setStatus);

export default router;