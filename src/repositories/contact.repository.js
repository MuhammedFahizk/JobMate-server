import { Contact } from "../models/Contact.model.js";

const ADMIN_PROJECTION = '-__v';

export const contactRepository = {
    create(data) {
        return Contact.create(data);
    },

    findById(id) {
        return Contact.findById(id, ADMIN_PROJECTION).lean();
    },

    async findAllAdmin({ page, limit, handled }) {
        const filter = {};
        if (handled !== undefined) filter.handled = handled;
        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            Contact.find(filter, ADMIN_PROJECTION).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            Contact.countDocuments(filter),
        ]);

        return { items, total };
    },

    markHandled(id, adminId) {
        return Contact.findByIdAndUpdate(
            id,
            { $set: { handled: true, handledBy: adminId, handledAt: new Date() } },
            { new: true, projection: ADMIN_PROJECTION }
        ).lean();
    },
};