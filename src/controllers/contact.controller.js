import { contactService } from '../sercives/contact.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const listContacts = async (req, res, next) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 20;
        const handled = req.query.handled;
        const result = await contactService.listAdmin(page, limit, handled);
        return sendSuccess(res, result, 'Contact submissions fetched');
    } catch (err) {
        next(err);
    }
};

export const getContact = async (req, res, next) => {
    try {
        const contact = await contactService.getById(req.params.id);
        return sendSuccess(res, contact, 'Contact submission fetched');
    } catch (err) {
        next(err);
    }
};

export const markContactHandled = async (req, res, next) => {
    try {
        // req.admin assumed set by your authGuard middleware
        const contact = await contactService.markHandled(req.params.id, req.user._id);
        return sendSuccess(res, contact, 'Marked as handled');
    } catch (err) {
        next(err);
    }
};


export const createContact = async (req, res, next) => {
    try {
        const contact = await contactService.create(req.body);
        return sendSuccess(res, contact, 'Message sent successfully', 201);
    } catch (err) {
        next(err);
    }
};
