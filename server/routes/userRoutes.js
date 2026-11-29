import { Router } from 'express';
import {
  getCandidateProfileById,
  getMyProfile,
  updateMyProfile,
} from '../controllers/userController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/profile', protect, getMyProfile);
router.put('/profile', protect, updateMyProfile);
router.get(
  '/candidates/:id',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  getCandidateProfileById
);

export default router;
