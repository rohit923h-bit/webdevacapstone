import { Router } from 'express';
import {
  applyToJob,
  getJobApplications,
  getMyApplications,
  getRecruiterDashboard,
  updateApplicationStatus,
} from '../controllers/applicationController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateMiddleware.js';

const router = Router();

router.post('/', protect, authorize('candidate'), applyToJob);
router.get('/me', protect, authorize('candidate'), getMyApplications);
router.get(
  '/recruiter/dashboard',
  protect,
  authorize('recruiter', 'admin'),
  getRecruiterDashboard
);
router.get(
  '/job/:jobId',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('jobId'),
  getJobApplications
);
router.patch(
  '/:id/status',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  updateApplicationStatus
);

export default router;
