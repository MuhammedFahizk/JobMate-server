import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.js';
import * as contactController from '../controllers/contact.controller.js';
import { idParamValidator, listQueryValidator } from '../validators/testimonial.validation.js';
const router = Router();

router.use(protect, restrictTo('admin'));

router.get('/', listQueryValidator, contactController.listContacts);
router.get('/:id', idParamValidator, contactController.getContact);
router.patch('/:id/handled', idParamValidator, contactController.markContactHandled);

export default router;