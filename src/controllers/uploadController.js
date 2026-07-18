import cloudinary from '../config/cloudinary.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';

export const uploadAvatar = catchAsync(async (req, res, next) => {
  if (!req.file) return next(new AppError('Please provide an image file.', 400));

  const user = await User.findById(req.user.id).select('+avatarPublicId');

  if (user.avatarPublicId) {
    await cloudinary.uploader.destroy(user.avatarPublicId).catch(() => {});
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'jobmate/avatars',
        transformation: [
          { width: 300, height: 300, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
        resource_type: 'image',
      },
      (error, result) => {
        if (error) reject(new AppError('Image upload failed. Please try again.', 500));
        else resolve(result);
      }
    );
    stream.end(req.file.buffer);
  });

  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    { avatarUrl: result.secure_url, avatarPublicId: result.public_id },
    { new: true }
  );

  res.status(200).json({
    status: 'success',
    data: {
      avatarUrl: updatedUser.avatarUrl,
    },
  });
});

export const deleteAvatar = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('+avatarPublicId');

  if (user.avatarPublicId) {
    await cloudinary.uploader.destroy(user.avatarPublicId);
  }

  await User.findByIdAndUpdate(req.user.id, {
    avatarUrl: null,
    avatarPublicId: null,
  });

  res.status(200).json({ status: 'success', message: 'Avatar removed.' });
});
