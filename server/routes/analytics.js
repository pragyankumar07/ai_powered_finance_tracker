const express = require('express');
const {
  getDashboardOverview,
  getExpenseBreakdown,
  getIncomeExpenseTrends,
  getMonthlySummary,
  getSpendingPatterns,
  getBudgetAnalysis,
  getFinancialHealthScore
} = require('../controllers/analytics');

const { protect, userRateLimit } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Apply rate limiting for analytics endpoints
router.use(userRateLimit(100, 15 * 60 * 1000)); // 100 requests per 15 minutes

// Analytics routes
router.get('/overview', getDashboardOverview);
router.get('/expense-breakdown', getExpenseBreakdown);
router.get('/trends', getIncomeExpenseTrends);
router.get('/monthly-summary', getMonthlySummary);
router.get('/spending-patterns', getSpendingPatterns);
router.get('/budget-analysis', getBudgetAnalysis);
router.get('/financial-health', getFinancialHealthScore);

module.exports = router;