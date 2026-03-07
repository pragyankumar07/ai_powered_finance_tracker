const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  deleteProfilePhoto,
  updatePreferences,
  updateAddress,
  getUserStats,
  deactivateAccount,
  deleteAccount
} = require('../controllers/users');

const { protect, requireEmailVerification } = require('../middleware/auth');
const { uploadProfilePhoto: uploadMiddleware, handleMulterError } = require('../middleware/upload');

const router = express.Router();

// All routes are protected
router.use(protect);

// Profile routes
router.route('/profile')
  .get(getProfile)
  .put(updateProfile);

// Profile photo routes
router.route('/profile-photo')
  .post(uploadMiddleware, handleMulterError, uploadProfilePhoto)
  .delete(deleteProfilePhoto);

// User preferences
router.put('/preferences', updatePreferences);

// User address
router.put('/address', updateAddress);

// User statistics
router.get('/stats', getUserStats);

// Account management (require email verification)
router.put('/deactivate', requireEmailVerification, deactivateAccount);
router.delete('/account', requireEmailVerification, deleteAccount);

module.exports = router;