import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  updateProfileRules,
  changePasswordRules,
  createUserRules,
  updateRoleRules,
  updateStatusRules,
} from '../validators/userValidators.js';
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

router.get('/me', getMe);
router.patch('/me', updateProfileRules, validate, updateMe);
router.patch('/me/password', changePasswordRules, validate, updatePassword);

// Administrator-only routes
router.get('/', authorize('Administrator'), getAllUsers);
router.post('/', authorize('Administrator'), createUserRules, validate, createUser);
router.patch('/:id/role', authorize('Administrator'), updateRoleRules, validate, setRole);
router.patch('/:id/status', authorize('Administrator'), updateStatusRules, validate, setStatus);

export default router;