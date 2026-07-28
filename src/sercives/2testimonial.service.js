import createHttpError from 'http-errors'; // swap for your project's AppError if different
import { escapeHtml } from '../utils/escapeHtml.js';
import { testimonialRepository } from '../repositories/Testimonial.repository.js';


const TEXT_FIELDS = ['name', 'designation', 'company', 'location', 'review'];

function sanitize(input) {
    const clean = { ...input };
    for (const field of TEXT_FIELDS) {
        const value = clean[field];
        if (typeof value === 'string') {
            (clean)[field] = escapeHtml(value);
        }
    }
    return clean;
}

export const testimonialService = {
    async create(input, adminId) {
        const displayOrder =
            input.displayOrder ?? (await testimonialRepository.getMaxDisplayOrder()) + 1;

        return testimonialRepository.create({
            ...sanitize(input),
            displayOrder,
            isActive: input.isActive ?? true,
            featured: input.featured ?? false,
            createdBy: adminId,
        });
    },

    async listAdmin(page, limit, search) {
        const { items, total } = await testimonialRepository.findAllAdmin({ page, limit, search });
        return {
            items,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
        };
    },

    async getById(id) {
        const testimonial = await testimonialRepository.findById(id);
        if (!testimonial) throw createHttpError(404, 'Testimonial not found');
        return testimonial;
    },

    async update(id, input, adminId) {
        const updated = await testimonialRepository.updateById(id, {
            ...sanitize(input),
            updatedBy: adminId,
        });
        if (!updated) throw createHttpError(404, 'Testimonial not found');
        return updated;
    },

    async remove(id) {
        const deleted = await testimonialRepository.deleteById(id);
        if (!deleted) throw createHttpError(404, 'Testimonial not found');
        return deleted;
    },

    async setStatus(id, input, adminId) {
        const updated = await testimonialRepository.updateById(id, {
            ...input,
            updatedBy: adminId,
        });
        if (!updated) throw createHttpError(404, 'Testimonial not found');
        return updated;
    },

    async reorder(input) {
        await testimonialRepository.bulkReorder(input.items);
        return true;
    },

    // Homepage-facing. Single query, capped, projected — see repository.
    listPublic() {
        return testimonialRepository.findPublic(6);
    },
};