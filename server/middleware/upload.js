const multer = require('multer');
const ErrorResponse = require('../utils/errorResponse');

// Configure multer for memory storage
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req, file, cb) => {
  // Check file type
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new ErrorResponse('Not an image! Please upload only images.', 400), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1 // Single file upload
  },
  fileFilter: fileFilter
});

// Middleware for profile photo upload
const uploadProfilePhoto = upload.single('profilePhoto');

// Middleware for receipt upload
const uploadReceipt = upload.single('receipt');

// Error handling middleware for multer errors
const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return next(new ErrorResponse('File too large. Maximum size is 10MB.', 400));
      case 'LIMIT_FILE_COUNT':
        return next(new ErrorResponse('Too many files. Only one file is allowed.', 400));
      case 'LIMIT_UNEXPECTED_FILE':
        return next(new ErrorResponse('Unexpected field name for file upload.', 400));
      default:
        return next(new ErrorResponse('File upload error.', 400));
    }
  }
  next(error);
};

// Base64 to buffer converter (for frontend base64 uploads)
const base64ToBuffer = (base64String) => {
  const base64Data = base64String.replace(/^data:image\/[a-z]+;base64,/, '');
  return Buffer.from(base64Data, 'base64');
};

// Validate image buffer
const validateImageBuffer = (buffer) => {
  // Check for common image file signatures
  const jpegSignature = buffer.slice(0, 3).toString('hex') === 'ffd8ff';
  const pngSignature = buffer.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
  const webpSignature = buffer.slice(8, 12).toString() === 'WEBP';
  const gifSignature = buffer.slice(0, 6).toString() === 'GIF87a' || buffer.slice(0, 6).toString() === 'GIF89a';

  return jpegSignature || pngSignature || webpSignature || gifSignature;
};

module.exports = {
  uploadProfilePhoto,
  uploadReceipt,
  handleMulterError,
  base64ToBuffer,
  validateImageBuffer
};