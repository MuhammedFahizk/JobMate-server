import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import APIFeatures from '../utils/apiFeatures.js';

export const getDashboardStats = catchAsync(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    totalCandidates,
    totalJobs,
    activeJobs,
    totalApplications,
    todayApplications,
    placedCount,
    recentApplications,
  ] = await Promise.all([
    User.countDocuments({ role: 'candidate' }),
    Job.countDocuments(),
    Job.countDocuments({ isActive: true }),
    Application.countDocuments(),
    Application.countDocuments({ createdAt: { $gte: today } }),
    Application.countDocuments({ status: 'placed' }),
    Application.find()
      .sort('-createdAt')
      .limit(5)
      .populate('candidate', 'name avatarUrl')
      .populate('job', 'title company')
      .lean(),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      stats: {
        totalCandidates,
        totalJobs,
        activeJobs,
        totalApplications,
        todayApplications,
        placedCount,
        placementRate:
          totalApplications > 0 ? Math.round((placedCount / totalApplications) * 100) : 0,
      },
      recentApplications,
    },
  });
});

export const getCandidates = catchAsync(async (req, res) => {
  const query = User.find({ role: 'candidate' }).setOptions({ withInactive: true });
  const features = new APIFeatures(query, req.query)
    .search(['name', 'email'])
    .sort()
    .paginate();

  const [candidates, total] = await Promise.all([
    features.query.select('name email phone location skills experience category avatarUrl isVerified paymentStatus isActive createdAt').lean(),
    User.countDocuments({ role: 'candidate' }).setOptions({ withInactive: true }),
  ]);

  res.status(200).json({
    status: 'success',
    results: candidates.length,
    total,
    data: { candidates },
  });
});

export const getCandidate = catchAsync(async (req, res, next) => {
  const [candidate, applications] = await Promise.all([
    User.findOne({ _id: req.params.id, role: 'candidate' })
      .setOptions({ withInactive: true })
      .select('name email phone location skills experience category bio avatarUrl resumeLink isVerified paymentStatus isActive createdAt'),
    Application.find({ candidate: req.params.id })
      .populate('job', 'title company location')
      .sort('-createdAt')
      .lean(),
  ]);

  if (!candidate) return next(new AppError('Candidate not found.', 404));

  res.status(200).json({
    status: 'success',
    data: { candidate, applications },
  });
});

export const deactivateCandidate = catchAsync(async (req, res, next) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'candidate' },
    { isActive: false },
    { new: true }
  );
  if (!user) return next(new AppError('Candidate not found.', 404));
  res.status(204).json({ status: 'success', data: null });
});

export const updateCandidateStatus = catchAsync(async (req, res, next) => {
  const { isVerified, paymentStatus, isActive } = req.body;
  const updateData = {};

  if (isVerified !== undefined) updateData.isVerified = isVerified;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (paymentStatus !== undefined) {
    updateData.paymentStatus = paymentStatus;
    if (paymentStatus === 'paid') {
      updateData.isVerified = true;
    } else if (paymentStatus === 'unpaid') {
      updateData.isVerified = false;
    }
  }

  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'candidate' },
    updateData,
    { new: true, runValidators: true }
  ).setOptions({ withInactive: true })
   .select('name email phone location skills experience category bio avatarUrl resumeLink isVerified paymentStatus isActive createdAt');

  if (!user) return next(new AppError('Candidate not found.', 404));

  res.status(200).json({
    status: 'success',
    data: { candidate: user },
  });
});
