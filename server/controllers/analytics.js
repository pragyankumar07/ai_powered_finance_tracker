const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');

// @desc    Get dashboard overview
// @route   GET /api/analytics/overview
// @access  Private
exports.getDashboardOverview = asyncHandler(async (req, res, next) => {
  const { period = 'month', currency } = req.query;

  // Calculate date ranges
  const now = new Date();
  let currentPeriodStart, previousPeriodStart, previousPeriodEnd;

  switch (period) {
    case 'week':
      currentPeriodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      previousPeriodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);
      previousPeriodEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      break;
    case 'month':
      currentPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      previousPeriodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      previousPeriodEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      break;
    case 'quarter':
      const currentQuarter = Math.floor(now.getMonth() / 3);
      currentPeriodStart = new Date(now.getFullYear(), currentQuarter * 3, 1);
      previousPeriodStart = new Date(now.getFullYear(), (currentQuarter - 1) * 3, 1);
      previousPeriodEnd = new Date(now.getFullYear(), currentQuarter * 3, 0);
      break;
    case 'year':
      currentPeriodStart = new Date(now.getFullYear(), 0, 1);
      previousPeriodStart = new Date(now.getFullYear() - 1, 0, 1);
      previousPeriodEnd = new Date(now.getFullYear() - 1, 11, 31);
      break;
    default:
      currentPeriodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      previousPeriodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      previousPeriodEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  }

  const matchStage = {
    user: req.user._id,
    isDeleted: false,
    ...(currency && { currency })
  };

  // Current period stats
  const currentStats = await Transaction.aggregate([
    {
      $match: {
        ...matchStage,
        date: { $gte: currentPeriodStart, $lte: now }
      }
    },
    {
      $group: {
        _id: null,
        totalIncome: {
          $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] }
        },
        totalExpenses: {
          $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] }
        },
        totalTransactions: { $sum: 1 },
        avgTransactionAmount: { $avg: '$amount' }
      }
    }
  ]);

  // Previous period stats for comparison
  const previousStats = await Transaction.aggregate([
    {
      $match: {
        ...matchStage,
        date: { $gte: previousPeriodStart, $lte: previousPeriodEnd }
      }
    },
    {
      $group: {
        _id: null,
        totalIncome: {
          $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] }
        },
        totalExpenses: {
          $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] }
        },
        totalTransactions: { $sum: 1 }
      }
    }
  ]);

  const current = currentStats[0] || { totalIncome: 0, totalExpenses: 0, totalTransactions: 0, avgTransactionAmount: 0 };
  const previous = previousStats[0] || { totalIncome: 0, totalExpenses: 0, totalTransactions: 0 };

  // Calculate percentage changes
  const calculateChange = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const overview = {
    currentPeriod: {
      ...current,
      netIncome: current.totalIncome - current.totalExpenses,
      savingsRate: current.totalIncome > 0 ? ((current.totalIncome - current.totalExpenses) / current.totalIncome) * 100 : 0
    },
    changes: {
      incomeChange: calculateChange(current.totalIncome, previous.totalIncome),
      expenseChange: calculateChange(current.totalExpenses, previous.totalExpenses),
      transactionChange: calculateChange(current.totalTransactions, previous.totalTransactions)
    },
    period,
    dateRange: {
      start: currentPeriodStart,
      end: now
    }
  };

  res.status(200).json({
    success: true,
    data: overview
  });
});

// @desc    Get expense breakdown by category
// @route   GET /api/analytics/expense-breakdown
// @access  Private
exports.getExpenseBreakdown = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, currency, limit = 10 } = req.query;

  const matchStage = {
    user: req.user._id,
    type: 'expense',
    isDeleted: false,
    ...(currency && { currency })
  };

  // Add date filter if provided
  if (startDate || endDate) {
    matchStage.date = {};
    if (startDate) matchStage.date.$gte = new Date(startDate);
    if (endDate) matchStage.date.$lte = new Date(endDate);
  }

  const expenseBreakdown = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' },
        lastTransaction: { $max: '$date' },
        subcategories: { $addToSet: '$subcategory' }
      }
    },
    {
      $addFields: {
        category: '$_id'
      }
    },
    { $sort: { total: -1 } },
    { $limit: parseInt(limit) }
  ]);

  // Get total expenses for percentage calculation
  const totalExpenses = expenseBreakdown.reduce((sum, category) => sum + category.total, 0);

  // Add percentage and normalized fields for frontend
  const categoriesWithPercentage = expenseBreakdown.map(category => ({
    ...category,
    name: category.category, // Alias for frontend
    amount: category.total,   // Alias for frontend
    percentage: totalExpenses > 0 ? (category.total / totalExpenses) * 100 : 0
  }));

  res.status(200).json({
    success: true,
    data: {
      categories: categoriesWithPercentage,
      totalExpenses,
      total: totalExpenses, // Alias for frontend percentage calculation
      topCategory: categoriesWithPercentage[0]?.name || 'N/A',
      period: {
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null
      }
    }
  });
});

// @desc    Get income vs expense trends
// @route   GET /api/analytics/trends
// @access  Private
exports.getIncomeExpenseTrends = asyncHandler(async (req, res, next) => {
  const { period = 'month', duration = 12, currency } = req.query;

  let groupByFormat;
  let dateRange;
  const now = new Date();

  switch (period) {
    case 'day':
      groupByFormat = {
        year: { $year: '$date' },
        month: { $month: '$date' },
        day: { $dayOfMonth: '$date' }
      };
      dateRange = new Date(now.setDate(now.getDate() - parseInt(duration)));
      break;
    case 'week':
      groupByFormat = {
        year: { $year: '$date' },
        week: { $week: '$date' }
      };
      dateRange = new Date(now.setDate(now.getDate() - (parseInt(duration) * 7)));
      break;
    case 'month':
      groupByFormat = {
        year: { $year: '$date' },
        month: { $month: '$date' }
      };
      dateRange = new Date(now.setMonth(now.getMonth() - parseInt(duration)));
      break;
    case 'quarter':
      groupByFormat = {
        year: { $year: '$date' },
        quarter: {
          $ceil: { $divide: [{ $month: '$date' }, 3] }
        }
      };
      dateRange = new Date(now.setMonth(now.getMonth() - (parseInt(duration) * 3)));
      break;
    default:
      groupByFormat = {
        year: { $year: '$date' },
        month: { $month: '$date' }
      };
      dateRange = new Date(now.setMonth(now.getMonth() - parseInt(duration)));
  }

  const matchStage = {
    user: req.user._id,
    isDeleted: false,
    date: { $gte: dateRange },
    ...(currency && { currency })
  };

  const trends = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: {
          ...groupByFormat,
          type: '$type'
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    {
      $group: {
        _id: {
          year: '$_id.year',
          month: '$_id.month',
          week: '$_id.week',
          day: '$_id.day',
          quarter: '$_id.quarter'
        },
        income: {
          $sum: {
            $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0]
          }
        },
        expenses: {
          $sum: {
            $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0]
          }
        },
        netIncome: {
          $sum: {
            $cond: [
              { $eq: ['$_id.type', 'income'] },
              '$total',
              { $multiply: ['$total', -1] }
            ]
          }
        },
        transactionCount: { $sum: '$count' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.week': 1, '_id.day': 1, '_id.quarter': 1 } }
  ]);

  // Calculate average monthly expenses
  const totalMonths = trends.length;
  const totalExpenses = trends.reduce((sum, t) => sum + t.expenses, 0);
  const avgMonthlyExpenses = totalMonths > 0 ? totalExpenses / totalMonths : 0;

  res.status(200).json({
    success: true,
    data: {
      trends,
      avgMonthlyExpenses,
      period,
      duration: parseInt(duration),
      dateRange: {
        start: dateRange,
        end: new Date()
      }
    }
  });
});

// @desc    Get monthly summary
// @route   GET /api/analytics/monthly-summary
// @access  Private
exports.getMonthlySummary = asyncHandler(async (req, res, next) => {
  const { year = new Date().getFullYear(), currency } = req.query;

  const matchStage = {
    user: req.user._id,
    isDeleted: false,
    date: {
      $gte: new Date(parseInt(year), 0, 1),
      $lte: new Date(parseInt(year), 11, 31)
    },
    ...(currency && { currency })
  };

  const monthlySummary = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: {
          month: { $month: '$date' },
          type: '$type'
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' },
        maxAmount: { $max: '$amount' },
        minAmount: { $min: '$amount' }
      }
    },
    {
      $group: {
        _id: '$_id.month',
        income: {
          $sum: {
            $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0]
          }
        },
        expenses: {
          $sum: {
            $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0]
          }
        },
        transfers: {
          $sum: {
            $cond: [{ $eq: ['$_id.type', 'transfer'] }, '$total', 0]
          }
        },
        totalTransactions: { $sum: '$count' },
        avgTransactionSize: { $avg: '$avgAmount' }
      }
    },
    {
      $addFields: {
        month: '$_id',
        netIncome: { $subtract: ['$income', '$expenses'] },
        savingsRate: {
          $cond: [
            { $gt: ['$income', 0] },
            { $multiply: [{ $divide: [{ $subtract: ['$income', '$expenses'] }, '$income'] }, 100] },
            0
          ]
        }
      }
    },
    { $sort: { month: 1 } }
  ]);

  // Fill in missing months with zero values
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const completeSummary = Array.from({ length: 12 }, (_, i) => {
    const monthData = monthlySummary.find(m => m.month === i + 1);
    return {
      month: i + 1,
      monthName: monthNames[i],
      income: monthData?.income || 0,
      expenses: monthData?.expenses || 0,
      transfers: monthData?.transfers || 0,
      netIncome: monthData?.netIncome || 0,
      savingsRate: monthData?.savingsRate || 0,
      totalTransactions: monthData?.totalTransactions || 0,
      avgTransactionSize: monthData?.avgTransactionSize || 0
    };
  });

  // Calculate year totals
  const yearTotals = completeSummary.reduce((acc, month) => ({
    totalIncome: acc.totalIncome + month.income,
    totalExpenses: acc.totalExpenses + month.expenses,
    totalTransfers: acc.totalTransfers + month.transfers,
    totalTransactions: acc.totalTransactions + month.totalTransactions
  }), { totalIncome: 0, totalExpenses: 0, totalTransfers: 0, totalTransactions: 0 });

  yearTotals.netIncome = yearTotals.totalIncome - yearTotals.totalExpenses;
  yearTotals.avgSavingsRate = yearTotals.totalIncome > 0
    ? (yearTotals.netIncome / yearTotals.totalIncome) * 100
    : 0;

  res.status(200).json({
    success: true,
    data: {
      monthlySummary: completeSummary,
      yearTotals,
      year: parseInt(year)
    }
  });
});

// @desc    Get spending patterns
// @route   GET /api/analytics/spending-patterns
// @access  Private
exports.getSpendingPatterns = asyncHandler(async (req, res, next) => {
  const { currency } = req.query;

  const matchStage = {
    user: req.user._id,
    type: 'expense',
    isDeleted: false,
    ...(currency && { currency })
  };

  // Spending by day of week
  const dayOfWeekPattern = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $dayOfWeek: '$date' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    {
      $addFields: {
        dayOfWeek: {
          $switch: {
            branches: [
              { case: { $eq: ['$_id', 1] }, then: 'Sunday' },
              { case: { $eq: ['$_id', 2] }, then: 'Monday' },
              { case: { $eq: ['$_id', 3] }, then: 'Tuesday' },
              { case: { $eq: ['$_id', 4] }, then: 'Wednesday' },
              { case: { $eq: ['$_id', 5] }, then: 'Thursday' },
              { case: { $eq: ['$_id', 6] }, then: 'Friday' },
              { case: { $eq: ['$_id', 7] }, then: 'Saturday' }
            ],
            default: 'Unknown'
          }
        }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  // Spending by payment method
  const paymentMethodPattern = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$paymentMethod',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    { $sort: { total: -1 } }
  ]);

  // Average spending by hour (if we had hour data)
  const timeOfDayPattern = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $hour: '$date' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  res.status(200).json({
    success: true,
    data: {
      dayOfWeekPattern,
      paymentMethodPattern,
      timeOfDayPattern
    }
  });
});

// @desc    Get budget analysis
// @route   GET /api/analytics/budget-analysis
// @access  Private
exports.getBudgetAnalysis = asyncHandler(async (req, res, next) => {
  const { month, year = new Date().getFullYear() } = req.query;

  const currentMonth = month ? parseInt(month) - 1 : new Date().getMonth();
  const startDate = new Date(parseInt(year), currentMonth, 1);
  const endDate = new Date(parseInt(year), currentMonth + 1, 0);

  // Get category spending for the period
  const categorySpending = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        type: 'expense',
        isDeleted: false,
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$category',
        spent: { $sum: '$amount' },
        transactionCount: { $sum: 1 },
        avgTransactionAmount: { $avg: '$amount' }
      }
    },
    { $sort: { spent: -1 } }
  ]);

  // Simulate budget data (in a real app, you'd have a Budget model)
  const budgetTargets = {
    'Food & Dining': 500,
    'Transportation': 200,
    'Shopping': 300,
    'Entertainment': 150,
    'Utilities': 250,
    'Healthcare': 100,
    'Education': 200,
    'Travel': 400
  };

  const budgetAnalysis = categorySpending.map(category => {
    const budgetTarget = budgetTargets[category._id] || 0;
    const utilization = budgetTarget > 0 ? (category.spent / budgetTarget) * 100 : 0;

    return {
      category: category._id,
      spent: category.spent,
      budgetTarget,
      remaining: Math.max(0, budgetTarget - category.spent),
      utilization,
      status: utilization > 100 ? 'over' : utilization > 80 ? 'warning' : 'good',
      transactionCount: category.transactionCount,
      avgTransactionAmount: category.avgTransactionAmount
    };
  });

  res.status(200).json({
    success: true,
    data: {
      budgetAnalysis,
      period: {
        month: currentMonth + 1,
        year: parseInt(year),
        startDate,
        endDate
      }
    }
  });
});

// @desc    Get financial health score
// @route   GET /api/analytics/financial-health
// @access  Private
exports.getFinancialHealthScore = asyncHandler(async (req, res, next) => {
  const { period = 'month' } = req.query;
  const now = new Date();

  let startDate;
  switch (period) {
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'quarter':
      const quarter = Math.floor(now.getMonth() / 3);
      startDate = new Date(now.getFullYear(), quarter * 3, 1);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const financialData = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        isDeleted: false,
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalIncome: {
          $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] }
        },
        totalExpenses: {
          $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] }
        },
        transactionCount: { $sum: 1 },
        uniqueCategories: { $addToSet: '$category' },
        recurringTransactions: {
          $sum: { $cond: ['$isRecurring', 1, 0] }
        }
      }
    }
  ]);

  const data = financialData[0] || {
    totalIncome: 0,
    totalExpenses: 0,
    transactionCount: 0,
    uniqueCategories: [],
    recurringTransactions: 0
  };

  // Calculate health metrics
  const savingsRate = data.totalIncome > 0
    ? ((data.totalIncome - data.totalExpenses) / data.totalIncome) * 100
    : 0;

  const expenseRatio = data.totalIncome > 0
    ? (data.totalExpenses / data.totalIncome) * 100
    : 100;

  const diversificationScore = Math.min(data.uniqueCategories.length * 10, 100);
  const consistencyScore = data.recurringTransactions > 0 ? 80 : 60;

  // Overall health score (weighted average)
  const healthScore = Math.round(
    (savingsRate > 0 ? Math.min(savingsRate * 2, 100) : 0) * 0.4 +
    (Math.max(0, 100 - expenseRatio)) * 0.3 +
    diversificationScore * 0.2 +
    consistencyScore * 0.1
  );

  const getHealthStatus = (score) => {
    if (score >= 80) return { status: 'excellent', color: '#10B981' };
    if (score >= 60) return { status: 'good', color: '#F59E0B' };
    if (score >= 40) return { status: 'fair', color: '#EF4444' };
    return { status: 'poor', color: '#DC2626' };
  };

  // Get health status
  const healthStatus = getHealthStatus(healthScore);

  // Split recommendations into positive and negative for frontend "insights"
  const positive = [];
  if (savingsRate >= 20) positive.push('Great job! Your savings rate is above 20%.');
  if (expenseRatio <= 50) positive.push('Excellent control over your expenses.');
  if (data.uniqueCategories.length >= 5) positive.push('Your spending is well-diversified across categories.');

  const recommendations = generateRecommendations(savingsRate, expenseRatio, data);
  const negative = recommendations.map(r => r.message);

  res.status(200).json({
    success: true,
    data: {
      healthScore,
      score: healthScore, // Alias for frontend
      healthStatus: healthStatus.status,
      statusColor: healthStatus.color,
      metrics: {
        savingsRate: Math.round(savingsRate),
        expenseRatio: Math.round(expenseRatio),
        diversificationScore: Math.round(diversificationScore),
        consistencyScore: Math.round(consistencyScore)
      },
      insights: {
        positive,
        negative
      },
      recommendations,
      period
    }
  });
});

// Helper function to generate financial recommendations
const generateRecommendations = (savingsRate, expenseRatio, data) => {
  const recommendations = [];

  if (savingsRate < 10) {
    recommendations.push({
      type: 'savings',
      priority: 'high',
      message: 'Try to save at least 10-20% of your income for better financial health.',
      action: 'Set up automatic savings or reduce discretionary spending.'
    });
  }

  if (expenseRatio > 90) {
    recommendations.push({
      type: 'expenses',
      priority: 'high',
      message: 'Your expenses are very high relative to income.',
      action: 'Review your spending patterns and identify areas to cut back.'
    });
  }

  if (data.uniqueCategories.length < 5) {
    recommendations.push({
      type: 'tracking',
      priority: 'medium',
      message: 'Consider tracking expenses in more categories for better insights.',
      action: 'Break down large categories like "Shopping" into specific subcategories.'
    });
  }

  if (data.recurringTransactions === 0) {
    recommendations.push({
      type: 'automation',
      priority: 'low',
      message: 'Set up recurring transactions for regular expenses.',
      action: 'Automate bills and savings to improve financial consistency.'
    });
  }

  return recommendations;
};
