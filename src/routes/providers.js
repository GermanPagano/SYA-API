// backend/src/routes/providers.js
import express from 'express';
import {
  getProviderDashboard,
  acceptServiceRequest,
  getProviderServiceRequests,
  getServiceRequestById,
  getAvailableRequests, // 👈 nuevo
} from '../controllers/providerController.js';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { USER_TYPES } from '../utils/constants.js';

const router = express.Router();

router.get(
  '/dashboard',
  authenticateToken,
  authorizeRole(USER_TYPES.PROVIDER),
  getProviderDashboard
);

router.get(
  '/available',
  authenticateToken,
  authorizeRole(USER_TYPES.PROVIDER),
  getAvailableRequests
);

router.post(
  '/accept/:id',
  authenticateToken,
  authorizeRole(USER_TYPES.PROVIDER),
  acceptServiceRequest
);

router.get(
  '/my-requests',
  authenticateToken,
  authorizeRole(USER_TYPES.PROVIDER),
  getProviderServiceRequests
);

router.get(
  '/requests/:id',
  authenticateToken,
  authorizeRole(USER_TYPES.PROVIDER),
  getServiceRequestById
);

export default router;

