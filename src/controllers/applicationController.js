import Application from '../models/Application.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import APIFeatures from '../utils/apiFeatures.js';

export const applyToJob = catchAsync(async (req, res, next) => {
  // ── 1. Check job is active ─────────────────────────────────────────
  const job = await Job.findOne({ _id: req.params.jobId, isActive: true });
  if (!job) return next(new AppError('Job not found or no longer active.', 404));

  // ── 2. Check candidate account status ──────────────────────────────
  const candidate = await User.findById(req.user.id)
    .setOptions({ withInactive: true })
    .select('isActive paymentStatus');

  if (!candidate || candidate.isActive === false) {
    return res.status(403).json({
      status: 'fail',
      code: 'ACCOUNT_INACTIVE',
      message: 'Your account has been deactivated. Please contact support.',
    });
  }

  if (candidate.paymentStatus !== 'paid') {
    return res.status(402).json({
      status: 'fail',
      code: 'PAYMENT_REQUIRED',
      message: 'Upgrade your account to apply for jobs.',
    });
  }

  // ── 3. Prevent duplicate — if already applied, return 200 and return the existing record ──
  const existing = await Application.findOne({
    job: req.params.jobId,
    candidate: req.user.id,
  });

  if (existing) {
    return res.status(200).json({
      status: 'success',
      code: 'ALREADY_APPLIED',
      data: { application: existing },
    });
  }

  // ── 4. Create application ──────────────────────────────────────────
  const application = await Application.create({
    job: req.params.jobId,
    candidate: req.user.id,
  });

  Job.findByIdAndUpdate(req.params.jobId, { $inc: { applicantCount: 1 } }).exec();

  res.status(201).json({ status: 'success', data: { application } });
});



export const getMyApplications = catchAsync(async (req, res) => {
  const applications = await Application.find({ candidate: req.user.id })
    .populate('job', 'title company location type salary slug')
    .sort('-createdAt')
    .lean();

  res.status(200).json({
    status: 'success',
    results: applications.length,
    data: { applications },
  });
});

export const getAllApplications = catchAsync(async (req, res) => {
  const features = new APIFeatures(Application.find(), req.query)
    .filter()
    .sort()
    .paginate();

  const [applications, total] = await Promise.all([
    features.query
      .populate('job', 'title company location')
      .populate('candidate', 'name email phone location')
      .select('+adminNote')
      .lean(),
    Application.countDocuments(),
  ]);

  res.status(200).json({
    status: 'success',
    results: applications.length,
    total,
    data: { applications },
  });
});

export const getApplicationsByJob = catchAsync(async (req, res) => {
  const applications = await Application.find({ job: req.params.jobId })
    .populate('candidate', 'name email phone skills experience location avatarUrl resumeLink')
    .sort('-createdAt')
    .lean();

  res.status(200).json({
    status: 'success',
    results: applications.length,
    data: { applications },
  });
});

export const updateApplicationStatus = catchAsync(async (req, res, next) => {
  const { status, adminNote } = req.body;

  const allowed = ['pending', 'reviewed', 'shortlisted', 'placed', 'rejected'];
  if (!allowed.includes(status)) {
    return next(new AppError('Invalid status value.', 400));
  }

  const update = { status };
  if (adminNote !== undefined) update.adminNote = adminNote;

  const application = await Application.findByIdAndUpdate(
    req.params.id,
    update,
    { new: true, runValidators: true }
  ).populate('candidate', 'name email');

  if (!application) return next(new AppError('Application not found.', 404));

  res.status(200).json({ status: 'success', data: { application } });
});
