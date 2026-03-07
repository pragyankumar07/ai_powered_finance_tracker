const express = require('express');
const {
  categorizeExpense,
  scanReceipt,
  createTransactionFromReceipt,
  financialChat,
  getFinancialInsights,
  bulkCategorize
} = require('../controllers/ai');

const { protect, requireSubscription, userRateLimit } = require('../middleware/auth');
const { uploadReceipt, handleMulterError } = require('../middleware/upload');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Basic AI features (available to all users)
router.post('/categorize', categorizeExpense);
router.get('/insights', getFinancialInsights);

// Receipt scanning (premium feature)
router.post('/scan-receipt', 
  requireSubscription(['monthly', 'yearly']),
  uploadReceipt,
  handleMulterError,
  userRateLimit(10, 60 * 60 * 1000), // 10 scans per hour
  scanReceipt
);

router.post('/create-from-receipt',
  requireSubscription(['monthly', 'yearly']),
  createTransactionFromReceipt
);

// AI Chatbot (premium feature)
router.post('/chat',
  requireSubscription(['monthly', 'yearly']),
  userRateLimit(50, 60 * 60 * 1000), // 50 chat messages per hour
  financialChat
);

// Bulk operations (premium feature)
router.post('/bulk-categorize',
  requireSubscription(['monthly', 'yearly']),
  userRateLimit(5, 60 * 60 * 1000), // 5 bulk operations per hour
  bulkCategorize
);

module.exports = router;
