import { testimonialService } from "../sercives/2testimonial.service.js";



export function sendSuccess(res, data, message = 'Success', status = 200) {
    return res.status(status).json({ success: true, message, data });
}

export function sendError(res, message = 'Something went wrong', status = 500, data = null) {
    return res.status(status).json({ success: false, message, data });
}


// Validation already ran in the route chain (express-validator + validate
// middleware) before these handlers execute, so req.body/req.query are
// trusted and already coerced (toInt/toBoolean) by the time we get here.

export const createTestimonial = async (req, res, next) => {
    try {
        console.log(req.user)
        const input = req.body;
        const testimonial = await testimonialService.create(input, (req).user._id);
        return sendSuccess(res, testimonial, 'Testimonial created', 201);
    } catch (err) {
        console.log(err)
        next(err);
    }
};

export const listTestimonials = async (req, res, next) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        const search = typeof req.query.search === 'string' ? req.query.search : undefined;
        const result = await testimonialService.listAdmin(page, limit, search);
        return sendSuccess(res, result, 'Testimonials fetched');
    } catch (err) {
        next(err);
    }
};

export const getTestimonial = async (req, res, next) => {
    try {
        const testimonial = await testimonialService.getById(req.params.id);
        return sendSuccess(res, testimonial, 'Testimonial fetched');
    } catch (err) {
        next(err);
    }
};

export const updateTestimonial = async (req, res, next) => {
    try {
        const input = req.body;
        const testimonial = await testimonialService.update(req.params.id, input, (req).user._id);
        return sendSuccess(res, testimonial, 'Testimonial updated');
    } catch (err) {
        next(err);
    }
};

export const deleteTestimonial = async (req, res, next) => {
    try {
        await testimonialService.remove(req.params.id);
        return sendSuccess(res, null, 'Testimonial deleted');
    } catch (err) {
        next(err);
    }
};

export const setTestimonialStatus = async (req, res, next) => {
    try {
        const input = req.body;
        const testimonial = await testimonialService.setStatus(req.params.id, input, (req).user._id);
        return sendSuccess(res, testimonial, 'Testimonial status updated');
    } catch (err) {
        next(err);
    }
};

export const reorderTestimonials = async (req, res, next) => {
    try {
        const input = req.body;
        await testimonialService.reorder(input);
        return sendSuccess(res, null, 'Testimonials reordered');
    } catch (err) {
        next(err);
    }
};





export const listPublicTestimonials = async (_req, res, next) => {
    try {
        const testimonials = await testimonialService.listPublic();
        return sendSuccess(res, testimonials, 'Testimonials fetched');
    } catch (err) {
        next(err);
    }
};