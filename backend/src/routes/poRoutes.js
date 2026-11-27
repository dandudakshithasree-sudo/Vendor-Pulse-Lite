import { Router } from 'express';
import {
  createPO,
  deletePO,
  getAllPOs,
  getPOById,
  updatePO,
} from '../controllers/poController.js';
import { validateBody } from '../middleware/validate.js';
import { createPOSchema, updatePOSchema } from '../validators/poValidator.js';

const router = Router();

router.get('/', getAllPOs);
router.get('/:id', getPOById);
router.post('/', validateBody(createPOSchema), createPO);
router.put('/:id', validateBody(updatePOSchema), updatePO);
router.delete('/:id', deletePO);

export default router;
