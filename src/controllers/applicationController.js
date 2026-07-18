import Application from '../models/Application.js';
import Job from '../models/Job.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import APIFeatures from '../utils/apiFeatures.js';

export const applyToJob = catchAsync(async (req, res, next) => {
  const job = await Job.findOne({ _id: req.params.jobId, isActive: true });
  if (!job) return next(new AppError('Job not found or no longer active.', 404));

  const application = await Application.create({
    job: req.params.jobId,
    candidate: req.user.id,
  });

  Job.findByIdAndUpdate(req.params.jobId, { $inc: { applicationCount: 1 } }).exec();

  res.status(201).json({ status: 'success', data: { application } });
});

export const trackWhatsApp = catchAsync(async (req, res, next) => {
  await Application.findOneAndUpdate(
    { job: req.params.jobId, candidate: req.user.id },
    { whatsappClicked: true, whatsappClickedAt: new Date() }
  );
  res.status(200).json({ status: 'success' });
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
