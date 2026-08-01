import Job from '../models/Job.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import APIFeatures from '../utils/apiFeatures.js';
import jobService from '../sercives/job.service.js';

export const getJobs = catchAsync(async (req, res) => {
  const { location, keyword, ...restQuery } = req.query;

  const features = new APIFeatures(Job.find({ isActive: true }), { ...restQuery, keyword })
    .filter()
    .search([
      'title',
      'company',
      'category',
      'tags',
      'requiredSkills',
      'description'
    ]);

  if (location) {
    features.query = features.query.find({
      location: { $regex: location, $options: 'i' },
    });
  }

  const allJobs = await jobService.getJobsWithSmartOrdering(req.user, features.query);
  const total = allJobs.length;

  const page = parseInt(req.query.page, 10) || 1;
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  const skip = (page - 1) * limit;

  const jobs = allJobs.slice(skip, skip + limit);

  res.status(200).json({
    status: 'success',
    results: jobs.length,
    total,
    page,
    limit,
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

  const job = await jobService.createJob({
    ...req.body,
    createdBy: req.user.id,
  });

  res.status(201).json({
    status: 'success',
    data: {
      job,
    },
  });
});


export const updateJob = catchAsync(async (req, res, next) => {
  delete req.body.createdBy;

  const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    status: "inactive",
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

  const { status, ...restQuery } = req.query;
  const queryForFeatures = { ...restQuery };

  if (status === 'active') {
    queryForFeatures.isActive = true;
  } else if (status === 'closed') {
    queryForFeatures.isActive = false;
  }

  const features = new APIFeatures(Job.find(), queryForFeatures)
    .filter()
    .search(['title', 'company'])
    .sort()
    .paginate();

  const [jobs, total] = await Promise.all([
    features.query.populate('createdBy', 'name').lean(),

    Job.countDocuments(features.filterQuery ?? {}),
  ]);

  res.status(200).json({
    status: 'success',
    results: jobs.length,
    total,
    data: { jobs },
  });
});


export const getJobBySlugAdmin = catchAsync(async (req, res, next) => {
  const job = await Job.findOne({ slug: req.params.slug })
    .populate('createdBy', 'name')
    .lean();

  if (!job) {
    return next(new AppError('No job found with that slug', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { job },
  });
});

export const getLatestJobs = catchAsync(async (req, res) => {
  const limit = 7;
  const jobs = await jobService.getRecommendedJobs(req.user, limit);

  res.status(200).json({
    status: "success",
    results: jobs.length,
    data: {
      jobs,
    },
  });
});