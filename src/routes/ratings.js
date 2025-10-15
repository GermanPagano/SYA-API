import express from 'express';
import { createRating, getProviderRatings } from '../controllers/ratingController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/', authenticateToken, createRating);
router.get('/provider/:providerId', getProviderRatings);

export default router;