const express = require('express');
const {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  restoreTransaction,
  duplicateTransaction,
  getCategories,
  getSpendingByCategory,
  bulkOperations,
  getTransactionStats,
  searchTransactions
} = require('../controllers/transactions');

const {
  exportTransactions,
  importTransactions,
  getImportTemplate,
  validateCSV
} = require('../controllers/csv');

const { protect, requireEmailVerification, userRateLimit } = require('../middleware/auth');
const { uploadReceipt, handleMulterError } = require('../middleware/upload');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Search route (before param routes to avoid conflicts)
router.get('/search', searchTransactions);

// Statistics routes
router.get('/stats', getTransactionStats);
router.get('/categories', getCategories);
router.get('/spending-by-category', getSpendingByCategory);

// Bulk operations
router.post('/bulk', userRateLimit(50, 15 * 60 * 1000), bulkOperations);

// Main CRUD routes
router.route('/')
  .get(getTransactions)
  .post(createTransaction);

// Individual transaction routes
router.route('/:id')
  .get(getTransaction)
  .put(updateTransaction)
  .delete(deleteTransaction);

// Special operations
router.post('/:id/duplicate', duplicateTransaction);
router.put('/:id/restore', restoreTransaction);

// CSV Import/Export routes
router.get('/export', exportTransactions);
router.post('/import', 
  uploadReceipt,
  handleMulterError,
  userRateLimit(5, 60 * 60 * 1000), // 5 imports per hour
  importTransactions
);
router.get('/import/template', getImportTemplate);
router.post('/import/validate',
  uploadReceipt,
  handleMulterError,
  validateCSV
);

module.exports = router;
