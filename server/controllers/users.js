const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const User = require('../models/User');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { base64ToBuffer, validateImageBuffer } = require('../middleware/upload');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  res.status(200).json({
    success: true,
    data: {
      user
    }
  });
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = asyncHandler(async (req, res, next) => {
  const allowedFields = [
    'firstName',
    'lastName',
    'phoneNumber',
    'dateOfBirth',
    'currency',
    'timezone',
    'address'
  ];

  const fieldsToUpdate = {};
  
  // Only include allowed fields
  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      fieldsToUpdate[field] = req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(
    req.user.id,
    fieldsToUpdate,
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    data: {
      user
    }
  });
});

// @desc    Upload profile photo
// @route   POST /api/users/profile-photo
// @access  Private
exports.uploadProfilePhoto = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  let imageBuffer;
  let isValidImage = false;

  // Handle file upload from form data
  if (req.file) {
    imageBuffer = req.file.buffer;
    isValidImage = validateImageBuffer(imageBuffer);
  }
  // Handle base64 upload from frontend
  else if (req.body.profilePhoto && typeof req.body.profilePhoto === 'string') {
    try {
      imageBuffer = base64ToBuffer(req.body.profilePhoto);
      isValidImage = validateImageBuffer(imageBuffer);
    } catch (error) {
      return next(new ErrorResponse('Invalid base64 image data', 400));
    }
  } else {
    return next(new ErrorResponse('No image file provided', 400));
  }

  if (!isValidImage) {
    return next(new ErrorResponse('Invalid image format', 400));
  }

  try {
    // Delete old profile photo if exists
    if (user.profilePhoto && user.profilePhoto.public_id) {
      try {
        await deleteFromCloudinary(user.profilePhoto.public_id);
      } catch (deleteError) {
        console.error('Failed to delete old profile photo:', deleteError);
        // Continue with upload even if deletion fails
      }
    }

    // Convert buffer to base64 data URL for Cloudinary
    const mimeType = req.file ? req.file.mimetype : 'image/jpeg';
    const base64Data = `data:${mimeType};base64,${imageBuffer.toString('base64')}`;

    // Upload new profile photo
    const result = await uploadToCloudinary(base64Data, 'finance-tracker/profiles');

    // Update user profile photo
    user.profilePhoto = {
      public_id: result.public_id,
      url: result.url
    };

    await user.save();

    res.status(200).json({
      success: true,
      data: {
        profilePhoto: user.profilePhoto
      }
    });
  } catch (error) {
    console.error('Profile photo upload error:', error);
    return next(new ErrorResponse('Failed to upload profile photo', 500));
  }
});

// @desc    Delete profile photo
// @route   DELETE /api/users/profile-photo
// @access  Private
exports.deleteProfilePhoto = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  if (!user.profilePhoto || !user.profilePhoto.public_id) {
    return next(new ErrorResponse('No profile photo to delete', 400));
  }

  try {
    // Delete from Cloudinary
    await deleteFromCloudinary(user.profilePhoto.public_id);

    // Reset profile photo to default
    user.profilePhoto = {
      public_id: null,
      url: 'https://res.cloudinary.com/your-cloud/image/upload/v1/default-avatar.png'
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile photo deleted successfully',
      data: {
        profilePhoto: user.profilePhoto
      }
    });
  } catch (error) {
    console.error('Profile photo deletion error:', error);
    return next(new ErrorResponse('Failed to delete profile photo', 500));
  }
});

// @desc    Update user preferences
// @route   PUT /api/users/preferences
// @access  Private
exports.updatePreferences = asyncHandler(async (req, res, next) => {
  const { notifications, dashboard } = req.body;

  const updateFields = {};

  if (notifications) {
    updateFields['preferences.notifications'] = {
      ...req.user.preferences?.notifications,
      ...notifications
    };
  }

  if (dashboard) {
    updateFields['preferences.dashboard'] = {
      ...req.user.preferences?.dashboard,
      ...dashboard
    };
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updateFields },
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    data: {
      preferences: user.preferences
    }
  });
});

// @desc    Update user address
// @route   PUT /api/users/address
// @access  Private
exports.updateAddress = asyncHandler(async (req, res, next) => {
  const { street, city, state, zipCode, country } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      $set: {
        'address.street': street,
        'address.city': city,
        'address.state': state,
        'address.zipCode': zipCode,
        'address.country': country
      }
    },
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    data: {
      address: user.address
    }
  });
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
exports.getUserStats = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  
  // Get account age
  const accountAge = Math.floor((Date.now() - user.createdAt) / (1000 * 60 * 60 * 24));
  
  // Get last login info
  const daysSinceLastLogin = user.lastLogin 
    ? Math.floor((Date.now() - user.lastLogin) / (1000 * 60 * 60 * 24))
    : null;

  // Get subscription info
  const subscriptionStatus = user.subscription || { plan: 'free', status: 'active' };

  const stats = {
    accountAge: accountAge,
    lastLogin: user.lastLogin,
    daysSinceLastLogin: daysSinceLastLogin,
    emailVerified: user.isEmailVerified,
    subscription: subscriptionStatus,
    profileCompletion: calculateProfileCompletion(user)
  };

  res.status(200).json({
    success: true,
    data: {
      stats
    }
  });
});

// @desc    Deactivate user account
// @route   PUT /api/users/deactivate
// @access  Private
exports.deactivateAccount = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Account deactivated successfully'
  });
});

// @desc    Delete user account
// @route   DELETE /api/users/account
// @access  Private
exports.deleteAccount = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  // Delete profile photo from Cloudinary if exists
  if (user.profilePhoto && user.profilePhoto.public_id) {
    try {
      await deleteFromCloudinary(user.profilePhoto.public_id);
    } catch (error) {
      console.error('Failed to delete profile photo during account deletion:', error);
    }
  }

  // Note: In a real application, you might want to:
  // 1. Soft delete instead of hard delete
  // 2. Keep transaction data for legal reasons
  // 3. Cancel any active subscriptions
  // 4. Send confirmation email

  await User.findByIdAndDelete(req.user.id);

  res.status(200).json({
    success: true,
    message: 'Account deleted successfully'
  });
});

// Helper function to calculate profile completion percentage
const calculateProfileCompletion = (user) => {
  const fields = [
    'firstName',
    'lastName',
    'email',
    'phoneNumber',
    'dateOfBirth',
    'profilePhoto.url',
    'address.street',
    'address.city',
    'address.state',
    'address.country'
  ];

  let completedFields = 0;
  
  fields.forEach(field => {
    const fieldPath = field.split('.');
    let value = user;
    
    for (const path of fieldPath) {
      value = value?.[path];
    }
    
    if (value && value !== '' && value !== 'https://res.cloudinary.com/your-cloud/image/upload/v1/default-avatar.png') {
      completedFields++;
    }
  });

  return Math.round((completedFields / fields.length) * 100);
};