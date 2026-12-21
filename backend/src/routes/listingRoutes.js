import { Router } from 'express';
import { getListings } from '../controllers/listingController.js';

const router = Router();

router.get('/', getListings);

export default router;