import Job from '../models/Job.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import APIFeatures from '../utils/apiFeatures.js';

export const getJobs = catchAsync(async (req, res) => {
  const features = new APIFeatures(Job.find({ isActive: true }), req.query)
    .filter()
    .search(['title', 'company', 'location'])
    .sort()
    .paginate();

  const [jobs, total] = await Promise.all([
    features.query.select('-createdBy').lean(),
    Job.countDocuments({ isActive: true }),
  ]);

  res.status(200).json({
    status: 'success',
    results: jobs.length,
    total,
    page: features.page,
    limit: features.limit,
    data: { jobs },
  });
});

export const getJob = catchAsync(async (req, res, next) => {
  const job = await Job.findOne({
    $or: [{ slug: req.params.id }, { _id: req.params.id.match(/^[a-f\d]{24}$/i) ? req.params.id : null }],
    isActive: true,
  }).lean();

  if (!job) return next(new AppError('Job not found.', 404));

  res.status(200).json({ status: 'success', data: { job } });
});

export const createJob = catchAsync(async (req, res) => {
  const job = await Job.create({ ...req.body, createdBy: req.user.id });
  res.status(201).json({ status: 'success', data: { job } });
});

export const updateJob = catchAsync(async (req, res, next) => {
  delete req.body.createdBy;

  const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!job) return next(new AppError('Job not found.', 404));
  res.status(200).json({ status: 'success', data: { job } });
});

export const deleteJob = catchAsync(async (req, res, next) => {
  const job = await Job.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!job) return next(new AppError('Job not found.', 404));
  res.status(204).json({ status: 'success', data: null });
});

export const getAllJobsAdmin = catchAsync(async (req, res) => {
  const features = new APIFeatures(Job.find(), req.query)
    .filter()
    .search(['title', 'company'])
    .sort()
    .paginate();

  const [jobs, total] = await Promise.all([
    features.query.populate('createdBy', 'name').lean(),
    Job.countDocuments(),
  ]);

  res.status(200).json({
    status: 'success',
    results: jobs.length,
    total,
    data: { jobs },
  });
});
