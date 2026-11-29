import { Router } from 'express';
import {
  getAllJobsAdmin,
  getAllUsers,
  getPlatformAnalytics,
  toggleUserActive,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, authorize('admin'));
router.get('/analytics', getPlatformAnalytics);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', validateObjectId('id'), toggleUserActive);
router.get('/jobs', getAllJobsAdmin);

export default router;
