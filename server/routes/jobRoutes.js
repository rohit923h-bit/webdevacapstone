import { Router } from 'express';
import {
  createJob,
  deleteJob,
  getJobById,
  getJobs,
  getMyJobs,
  updateJob,
} from '../controllers/jobController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/', getJobs);
router.get('/recruiter/mine', protect, authorize('recruiter', 'admin'), getMyJobs);
router.get('/:id', validateObjectId('id'), getJobById);
router.post('/', protect, authorize('recruiter', 'admin'), createJob);
router.put(
  '/:id',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  updateJob
);
router.delete(
  '/:id',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  deleteJob
);

export default router;
