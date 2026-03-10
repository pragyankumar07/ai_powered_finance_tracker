const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const User = require('../models/User');

// Protect routes - JWT authentication
exports.protect = asyncHandler(async (req, res, next) => {
  let token;

  // Check for token in header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    // Set token from Bearer token in header
    token = req.headers.authorization.split(' ')[1];
  }
  
  // Make sure token exists
  if (!token) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database
    const user = await User.findById(decoded.id).select('+password');

    if (!user) {
      return next(new ErrorResponse('No user found with this id', 404));
    }

    // Check if user is active
    if (!user.isActive) {
      return next(new ErrorResponse('Your account has been deactivated', 401));
    }

    // Check if account is locked
    if (user.isLocked) {
      return next(new ErrorResponse('Account temporarily locked due to too many failed login attempts', 423));
    }

    req.user = user;
    next();
  } catch (err) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }
});

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role ${req.user.role} is not authorized to access this route`,
          403
        )
      );
    }
    next();
  };
};

// Subscription-based access control
exports.requireSubscription = (plans = ['monthly', 'yearly']) => {
  return asyncHandler(async (req, res, next) => {
    if (!req.user) {
      return next(new ErrorResponse('Authentication required', 401));
    }

    const { subscription } = req.user;
    
    // Check if user has an active subscription
    if (!subscription || subscription.status !== 'active') {
      return next(new ErrorResponse('Active subscription required', 402));
    }

    // Check if current plan is in allowed plans
    if (!plans.includes(subscription.plan)) {
      return next(new ErrorResponse('Upgrade your plan to access this feature', 402));
    }

    // Check if subscription is not expired
    if (subscription.currentPeriodEnd && new Date() > subscription.currentPeriodEnd) {
      return next(new ErrorResponse('Subscription has expired', 402));
    }

    next();
  });
};

// Rate limiting for specific users
exports.userRateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();

  return asyncHandler(async (req, res, next) => {
    const userId = req.user.id;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get user's request history
    const userRequests = requests.get(userId) || [];
    
    // Filter out old requests
    const recentRequests = userRequests.filter(timestamp => timestamp > windowStart);
    
    // Check if limit exceeded
    if (recentRequests.length >= maxRequests) {
      return next(new ErrorResponse('Rate limit exceeded', 429));
    }
    
    // Add current request
    recentRequests.push(now);
    requests.set(userId, recentRequests);
    
    next();
  });
};

// Middleware to check email verification
exports.requireEmailVerification = asyncHandler(async (req, res, next) => {
  if (!req.user.isEmailVerified) {
    return next(new ErrorResponse('Please verify your email address to access this feature', 403));
  }
  next();
});

// Optional authentication (for public/private content)
exports.optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      
      if (user && user.isActive) {
        req.user = user;
      }
    } catch (err) {
      // Token invalid, continue without user
    }
  }

  next();
});

module.exports = {
  protect: exports.protect,
  authorize: exports.authorize,
  requireSubscription: exports.requireSubscription,
  userRateLimit: exports.userRateLimit,
  requireEmailVerification: exports.requireEmailVerification,
  optionalAuth: exports.optionalAuth
};