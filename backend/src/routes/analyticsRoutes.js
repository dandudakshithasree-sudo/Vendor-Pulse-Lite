import { Router } from 'express';
import { getSupplierAnalytics } from '../controllers/analyticsController.js';

const router = Router();

router.get('/suppliers', getSupplierAnalytics);

export default router;
