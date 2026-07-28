import { body, param, query } from 'express-validator';

const nameRule = body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters');
const designationRule = body('designation').trim().notEmpty().withMessage('Designation is required').isLength({ max: 100 }).withMessage('Designation cannot exceed 100 characters');
const companyRule = body('company').optional({ values: 'falsy' }).trim().isLength({ max: 100 }).withMessage('Company cannot exceed 100 characters');
const locationRule = body('location').trim().notEmpty().withMessage('Location is required').isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters');
const avatarRule = body('avatar').optional({ values: 'falsy' }).trim().isURL().withMessage('Avatar must be a valid URL');
const reviewRule = body('review').trim().notEmpty().withMessage('Review is required').isLength({ max: 500 }).withMessage('Review cannot exceed 500 characters');
const ratingRule = body('rating').notEmpty().withMessage('Rating is required').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt();
const displayOrderRule = body('displayOrder').optional().isInt({ min: 0 }).withMessage('Display order must be a non-negative integer').toInt();
const isActiveRule = body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean();
const featuredRule = body('featured').optional().isBoolean().withMessage('featured must be a boolean').toBoolean();

export const createTestimonialValidator = [
    nameRule,
    designationRule,
    companyRule,
    locationRule,
    avatarRule,
    reviewRule,
    ratingRule,
    displayOrderRule,
    isActiveRule,
    featuredRule,
];

export const updateTestimonialValidator = [
    nameRule.optional(),
    designationRule.optional(),
    companyRule,
    locationRule.optional(),
    avatarRule,
    reviewRule.optional(),
    ratingRule.optional(),
    displayOrderRule,
    isActiveRule,
    featuredRule,
];

export const statusUpdateValidator = [
    isActiveRule,
    featuredRule,
    body().custom((value) => {
        if (value.isActive === undefined && value.featured === undefined) {
            throw new Error('At least one of isActive or featured must be provided');
        }
        return true;
    }),
];

export const reorderValidator = [
    body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
    body('items.*.id').isString().notEmpty().withMessage('Each item needs a valid id'),
    body('items.*.displayOrder').isInt({ min: 0 }).withMessage('Each item needs a non-negative displayOrder').toInt(),
];

export const idParamValidator = [param('id').isMongoId().withMessage('Invalid testimonial id')];

export const listQueryValidator = [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100').toInt(),
    query('search').optional().trim().isLength({ max: 100 }).withMessage('search cannot exceed 100 characters'),
];