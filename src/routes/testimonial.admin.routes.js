import { Router } from 'express';
import * as testimonialController from '../controllers/testimonial.controller.js';
import { validate } from '../validators/auth.validators.js';
import {
    createTestimonialValidator,
    updateTestimonialValidator,
    statusUpdateValidator,
    reorderValidator,
    idParamValidator,
    listQueryValidator,
} from '../validators/testimonial.validation.js'
import { protect, restrictTo } from '../middleware/auth.js';

const router = Router();
router.use(protect, restrictTo('admin'));


// NOTE: /reorder is registered before /:id — Express would otherwise
// match "reorder" as the :id param since both are PATCH and the same
// depth. Keep any future static routes above the dynamic ones too.
router.post('/', createTestimonialValidator, validate, testimonialController.createTestimonial);
router.get('/', listQueryValidator, validate, testimonialController.listTestimonials);
router.patch('/reorder', reorderValidator, validate, testimonialController.reorderTestimonials);

router.get('/:id', idParamValidator, validate, testimonialController.getTestimonial);
router.patch('/:id', idParamValidator, updateTestimonialValidator, validate, testimonialController.updateTestimonial);
router.patch('/:id/status', idParamValidator, statusUpdateValidator, validate, testimonialController.setTestimonialStatus);
router.delete('/:id', idParamValidator, validate, testimonialController.deleteTestimonial);

export default router;