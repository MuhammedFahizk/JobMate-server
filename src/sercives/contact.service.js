import createHttpError from 'http-errors'; // swap for your project's AppError if different
import { escapeHtml } from '../utils/escapeHtml.js';
import { contactRepository } from '../repositories/contact.repository.js';

export const contactService = {
    create(input) {
        return contactRepository.create({
            name: escapeHtml(input.name),
            email: input.email, // already normalized by normalizeEmail() in validation
            subject: escapeHtml(input.subject),
            message: escapeHtml(input.message),
        });
    },

    async listAdmin(page, limit, handled) {
        const { items, total } = await contactRepository.findAllAdmin({ page, limit, handled });
        return {
            items,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
        };
    },

    async getById(id) {
        const contact = await contactRepository.findById(id);
        if (!contact) throw createHttpError(404, 'Contact submission not found');
        return contact;
    },

    async markHandled(id, adminId) {
        const updated = await contactRepository.markHandled(id, adminId);
        if (!updated) throw createHttpError(404, 'Contact submission not found');
        return updated;
    },
};