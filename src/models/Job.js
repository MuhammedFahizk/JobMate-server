import mongoose from 'mongoose';

const JOB_CATEGORIES = [
  'Accounting & Finance',
  'Sales & Marketing',
  'Admin & Office',
  'IT & Software',
  'Healthcare',
  'Construction & Civil',
  'Hospitality',
  'Teaching & Education',
  'Driving & Logistics',
  'Other',
];

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: JOB_CATEGORIES, message: 'Invalid job category' },
    },
    type: {
      type: String,
      enum: ['full-time', 'part-time', 'internship', 'contract', 'freelance'],
      default: 'full-time',
    },
    tags: {
      type: [String],
      default: [],
    },
    experienceRequired: {
      type: String,
      enum: ['fresher', '0-1', '1-3', '3-5', '5+'],
      default: 'fresher',
    },

    salary: {
      min: { type: Number, default: null },
      max: { type: Number, default: null },
      currency: { type: String, default: 'INR' },
      isNegotiable: { type: Boolean, default: false },
    },

    whatsappNumber: {
      type: String,
      required: [true, 'WhatsApp number is required for applications'],
      trim: true,
    },
    requiredSkills: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 20,
        message: 'Maximum 20 skills allowed',
      },
    },

    keyResponsibilities: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 30,
        message: 'Maximum 30 responsibilities allowed',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    applicationCount: {
      type: Number,
      default: 0,
    },
    slug: {
      type: String,
      unique: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

jobSchema.index({ isActive: 1, createdAt: -1 });
jobSchema.index({ category: 1, isActive: 1 });
jobSchema.index({ title: 'text', company: 'text', description: 'text' });
// slug index is implicit from unique:true on the field — no need to re-declare.


jobSchema.pre('save', function (next) {
  if (!this.isModified('title')) return next();
  this.slug =
    this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString(36);
  next();
});

jobSchema.virtual('salaryDisplay').get(function () {
  if (!this.salary.min && !this.salary.max) return 'Not disclosed';
  if (this.salary.isNegotiable) return 'Negotiable';
  const fmt = (n) => `₹${(n / 100000).toFixed(1)}L`;
  if (this.salary.min && this.salary.max)
    return `${fmt(this.salary.min)} - ${fmt(this.salary.max)}`;
  return fmt(this.salary.min || this.salary.max);
});

const Job = mongoose.model('Job', jobSchema);
export default Job;
