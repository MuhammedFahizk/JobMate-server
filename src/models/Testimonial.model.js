import { Schema, model, Document, Types } from 'mongoose';

/**
 * Admin-authored homepage testimonial.
 * NOT user-submitted — no approval/moderation workflow.
 * This is a separate collection from any existing "Review" model
 * used for candidate/job reviews (approve/reject) — kept distinct
 * on purpose to avoid clashing with that feature.
 */

const testimonialSchema = new Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        designation: { type: String, required: true, trim: true, maxlength: 100 },
        company: { type: String, trim: true, maxlength: 100 },
        location: { type: String, required: true, trim: true, maxlength: 100 },
        avatar: { type: String, trim: true },
        review: { type: String, required: true, trim: true, maxlength: 500 },
        rating: { type: Number, required: true, min: 1, max: 5 },
        displayOrder: { type: Number, required: true, default: 0 },
        isActive: { type: Boolean, required: true, default: true },
        featured: { type: Boolean, required: true, default: false },
        createdBy: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
        updatedBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
    },
    { timestamps: true, collection: 'testimonials' }
);

// Covers the exact public homepage query: isActive filter, sorted by
// featured desc then displayOrder asc. This one compound index serves
// that query end-to-end (no in-memory sort, no collection scan).
testimonialSchema.index({ isActive: 1, featured: -1, displayOrder: 1 });

// Separate index for the admin listing, which sorts by displayOrder
// regardless of isActive/featured (drag/move-up-down reorder UI).
testimonialSchema.index({ displayOrder: 1 });

export const Testimonial = model('Testimonial', testimonialSchema);