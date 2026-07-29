import { Schema, model } from 'mongoose';

/**
 * Public contact-form submission. Anyone can create one (no auth).
 * Admins can list/view/mark-handled. No delete/edit — it's a record,
 * not a CMS entry like Testimonial.
 */
const contactSchema = new Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, trim: true, lowercase: true, maxlength: 150 },
        subject: { type: String, required: true, trim: true, maxlength: 150 },
        message: { type: String, required: true, trim: true, maxlength: 2000 },
        handled: { type: Boolean, required: true, default: false },
        handledBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
        handledAt: { type: Date },
    },
    { timestamps: true, collection: 'contact_submissions' }
);

// Admin inbox is filtered by handled and always sorted newest-first.
contactSchema.index({ handled: 1, createdAt: -1 });

export const Contact = model('Contact', contactSchema);