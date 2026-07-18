import { body } from 'express-validator';

const JOB_CATEGORIES = [
  'Accounting & Finance', 'Sales & Marketing', 'Admin & Office',
  'IT & Software', 'Healthcare', 'Construction & Civil',
  'Hospitality', 'Teaching & Education', 'Driving & Logistics', 'Other',
];

export const createJobRules = [
  body('title')
    .trim().notEmpty().withMessage('Job title is required')
    .isLength({ max: 150 }).withMessage('Title cannot exceed 150 characters'),

  body('company')
    .trim().notEmpty().withMessage('Company name is required'),

  body('location')
    .trim().notEmpty().withMessage('Location is required'),

  body('description')
    .trim().notEmpty().withMessage('Description is required')
    .isLength({ max: 3000 }).withMessage('Description cannot exceed 3000 characters'),

  body('category')
    .notEmpty().withMessage('Category is required')
    .isIn(JOB_CATEGORIES).withMessage('Invalid job category'),

  body('type')
    .optional()
    .isIn(['full-time', 'part-time', 'internship', 'contract', 'freelance'])
    .withMessage('Invalid job type'),

  body('whatsappNumber')
    .trim().notEmpty().withMessage('WhatsApp number is required'),

  body('salary.min')
    .optional()
    .isNumeric().withMessage('Salary min must be a number'),

  body('salary.max')
    .optional()
    .isNumeric().withMessage('Salary max must be a number'),
];

export const updateJobRules = [
  body('title').optional().trim().isLength({ max: 150 }),
  body('description').optional().trim().isLength({ max: 3000 }),
  body('category').optional().isIn(JOB_CATEGORIES).withMessage('Invalid category'),
  body('type').optional().isIn(['full-time', 'part-time', 'internship', 'contract', 'freelance']),
];
