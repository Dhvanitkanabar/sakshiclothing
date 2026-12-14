import { Router } from 'express';
import {
  addAddress,
  getAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  reverseGeocode
} from '../controllers/address.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import rateLimit from 'express-rate-limit';

const router = Router();

const geocodeLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  message: { success: false, message: 'Too many geocode requests. Please enter address manually.' }
});

// Public / client-safe reverse geocoding route with server-side caching
router.get('/reverse-geocode', geocodeLimiter, reverseGeocode);

router.use(verifyJWT);

router.route('/').post(addAddress).get(getAddresses);
router.route('/:id').put(updateAddress).delete(deleteAddress);
router.route('/:id/default').patch(setDefaultAddress);

export default router;
