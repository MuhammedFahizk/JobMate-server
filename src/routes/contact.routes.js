import { Router } from 'express';
import { createContactValidator } from '../validators/contact.validation.js';
import { createContact } from '../controllers/contact.controller.js';

const router = Router();


router.post('/', createContactValidator, createContact);

export default router;