import express from 'express';
import {
  createServiceRequest,
  getServiceRequests,
  getServiceRequestById,
  updateServiceRequestStatus,
  deleteServiceRequest
} from '../controllers/serviceRequestController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateServiceRequest } from '../middleware/validation.js';

const router = express.Router();

router.post('/', validateServiceRequest, createServiceRequest);
router.get('/', getServiceRequests);
router.get('/:id', getServiceRequestById);
router.patch('/:id/status', authenticateToken, updateServiceRequestStatus);
router.delete('/:id', authenticateToken, deleteServiceRequest);

export default router;