import { Router } from 'express';
import { listPublicTestimonials } from '../controllers/testimonial.controller.js';

const router = Router();

router.get('/', listPublicTestimonials);

export default router;