const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const Transaction = require('../models/Transaction');
const {
  categorizeExpense: categorizeExpenseService,
  financialChatbot,
  analyzeReceiptText
} = require('../services/openaiService');
const {
  scanReceiptComplete,
  validateReceiptImage
} = require('../services/ocrService');

// @desc    Categorize expense using AI
// @route   POST /api/ai/categorize
// @access  Private
const categorizeExpense = asyncHandler(async (req, res, next) => {
  const { description, merchant = '', amount = 0 } = req.body;

  if (!description) {
    return next(new ErrorResponse('Please provide transaction description', 400));
  }

  const result = await categorizeExpenseService(description, merchant, amount);

  res.status(200).json({
    success: true,
    data: result.success ? result.data : result.fallback
  });
});

// @desc    Scan receipt using OCR and AI analysis
// @route   POST /api/ai/scan-receipt
// @access  Private
const scanReceipt = asyncHandler(async (req, res, next) => {
  let imageBuffer;

  if (req.file) {
    imageBuffer = req.file.buffer;
  } else if (req.body.receiptImage && typeof req.body.receiptImage === 'string') {
    try {
      const base64Data = req.body.receiptImage.replace(/^data:image\/[a-z]+;base64,/, '');
      imageBuffer = Buffer.from(base64Data, 'base64');
    } catch (error) {
      return next(new ErrorResponse('Invalid base64 image data', 400));
    }
  } else {
    return next(new ErrorResponse('No receipt image provided', 400));
  }

  const validation = validateReceiptImage(imageBuffer);
  if (!validation.valid) {
    return next(new ErrorResponse(validation.error, 400));
  }

  const scanResult = await scanReceiptComplete(imageBuffer, req.user.id);

  if (!scanResult.success) {
    return next(new ErrorResponse(scanResult.error || 'Failed to process receipt', 500));
  }

  res.status(200).json({
    success: true,
    data: scanResult.data
  });
});

// @desc    Create transaction from scanned receipt
// @route   POST /api/ai/create-from-receipt
// @access  Private
const createTransactionFromReceipt = asyncHandler(async (req, res, next) => {
  const { receiptData, overrides = {} } = req.body;

  if (!receiptData || !receiptData.suggestedTransaction) {
    return next(new ErrorResponse('Receipt data is required', 400));
  }

  const transactionData = {
    ...receiptData.suggestedTransaction,
    ...overrides,
    user: req.user.id
  };

  if (!transactionData.currency) {
    transactionData.currency = req.user.currency || 'USD';
  }

  const transaction = await Transaction.create(transactionData);
  await transaction.populate('budget', 'name color');

  res.status(201).json({
    success: true,
    data: {
      transaction,
      receiptProcessingMetadata: receiptData.processingMetadata
    }
  });
});

// @desc    AI financial chatbot
// @route   POST /api/ai/chat
// @access  Private
const financialChat = asyncHandler(async (req, res, next) => {
  const { question, includeFinancialData = true } = req.body;

  if (!question) {
    return next(new ErrorResponse('Please provide a question', 400));
  }

  let userFinancialData = {};

  if (includeFinancialData) {
    try {
      const now = new Date();
      const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const monthlyData = await Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            isDeleted: false,
            date: { $gte: currentMonth }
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
            avgTransactionAmount: { $avg: '$amount' }
          }
        }
      ]);

      const topCategories = await Transaction.aggregate([
        {
          $match: {
            user: req.user._id,
            type: 'expense',
            isDeleted: false,
            date: { $gte: currentMonth }
          }
        },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' }
          }
        },
        { $sort: { total: -1 } },
        { $limit: 5 }
      ]);

      const monthlyStats = monthlyData[0] || {};

      userFinancialData = {
        monthlyIncome: monthlyStats.totalIncome || 0,
        monthlyExpenses: monthlyStats.totalExpenses || 0,
        savingsRate: monthlyStats.totalIncome > 0
          ? ((monthlyStats.totalIncome - monthlyStats.totalExpenses) / monthlyStats.totalIncome) * 100
          : 0,
        recentTransactions: monthlyStats.transactionCount || 0,
        topCategories: topCategories.map(cat => cat._id),
        avgTransactionAmount: monthlyStats.avgTransactionAmount || 0
      };
    } catch (error) {
      console.error('Error gathering financial data for chatbot:', error);
    }
  }

  const chatResult = await financialChatbot(question, userFinancialData);

  res.status(200).json({
    success: true,
    data: chatResult.success ? chatResult.data : chatResult.fallback
  });
});

// @desc    Get AI insights for user's financial data
// @route   GET /api/ai/insights
// @access  Private
const getFinancialInsights = asyncHandler(async (req, res, next) => {
  const { period = 'month' } = req.query;

  const now = new Date();
  let startDate;

  switch (period) {
    case 'week':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
    case 'quarter':
      {
        const quarter = Math.floor(now.getMonth() / 3);
        startDate = new Date(now.getFullYear(), quarter * 3, 1);
      }
      break;
    case 'month':
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const insights = await Transaction.aggregate([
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
        avgTransactionAmount: { $avg: '$amount' },
        transactionCount: { $sum: 1 },
        categories: { $addToSet: '$category' },
        paymentMethods: { $addToSet: '$paymentMethod' },
        largestExpense: { $max: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        smallestExpense: { $min: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', null] } }
      }
    }
  ]);

  const data = insights[0] || {};
  const savingsRate = data.totalIncome > 0
    ? ((data.totalIncome - data.totalExpenses) / data.totalIncome) * 100
    : 0;

  const aiInsights = {
    financialHealth: {
      score: Math.min(100, Math.max(0, savingsRate * 2 + (data.categories?.length || 0) * 5)),
      status: savingsRate > 20 ? 'excellent' : savingsRate > 10 ? 'good' : 'needs improvement'
    },
    spendingPatterns: {
      diversification: data.categories?.length || 0,
      averageTransaction: data.avgTransactionAmount || 0,
      largestExpense: data.largestExpense || 0,
      totalTransactions: data.transactionCount || 0
    },
    recommendations: generateAIRecommendations({
      savingsRate,
      totalIncome: data.totalIncome || 0,
      totalExpenses: data.totalExpenses || 0,
      categories: data.categories || [],
      transactionCount: data.transactionCount || 0
    }),
    period,
    dateRange: {
      start: startDate,
      end: new Date()
    }
  };

  res.status(200).json({
    success: true,
    data: aiInsights
  });
});

// @desc    Bulk categorize transactions using AI
// @route   POST /api/ai/bulk-categorize
// @access  Private
const bulkCategorize = asyncHandler(async (req, res, next) => {
  const { transactionIds, overrideExisting = false } = req.body;

  if (!transactionIds || !Array.isArray(transactionIds) || transactionIds.length === 0) {
    return next(new ErrorResponse('Please provide transaction IDs', 400));
  }

  const transactions = await Transaction.find({
    _id: { $in: transactionIds },
    user: req.user.id
  });

  if (transactions.length === 0) {
    return next(new ErrorResponse('No transactions found', 404));
  }

  const results = [];
  let successCount = 0;
  let skipCount = 0;
  let errorCount = 0;

  for (const transaction of transactions) {
    try {
      if (transaction.category && transaction.category !== 'Other' && !overrideExisting) {
        skipCount++;
        results.push({
          transactionId: transaction._id,
          status: 'skipped',
          reason: 'Already has category',
          currentCategory: transaction.category
        });
        continue;
      }

      const categorizationResult = await categorizeExpenseService(
        transaction.description,
        transaction.location?.name || '',
        transaction.amount
      );

      const categoryData = categorizationResult.success
        ? categorizationResult.data
        : categorizationResult.fallback;

      const previousCategory = transaction.category;
      transaction.category = categoryData.suggestedCategory;
      transaction.aiSuggestions = {
        suggestedCategory: categoryData.suggestedCategory,
        confidence: categoryData.confidence,
        reasoning: categoryData.reasoning,
        alternativeCategories: categoryData.alternatives || []
      };
      transaction.metadata.processingStatus = 'categorized';

      await transaction.save();
      successCount++;

      results.push({
        transactionId: transaction._id,
        status: 'success',
        oldCategory: previousCategory,
        newCategory: categoryData.suggestedCategory,
        confidence: categoryData.confidence,
        reasoning: categoryData.reasoning
      });
    } catch (error) {
      errorCount++;
      results.push({
        transactionId: transaction._id,
        status: 'error',
        error: error.message
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      totalProcessed: transactions.length,
      successCount,
      skipCount,
      errorCount,
      results
    }
  });
});

const generateAIRecommendations = (financialData) => {
  const recommendations = [];
  const { savingsRate, totalIncome, totalExpenses, categories, transactionCount } = financialData;

  if (savingsRate < 10) {
    recommendations.push({
      type: 'savings',
      priority: 'high',
      title: 'Improve Your Savings Rate',
      description: 'Your current savings rate is below the recommended 20%. Consider reducing expenses or increasing income.',
      actionItems: [
        'Review your largest expense categories',
        'Set up automatic savings transfers',
        'Look for subscription services you can cancel'
      ]
    });
  }

  if (categories.length < 5) {
    recommendations.push({
      type: 'tracking',
      priority: 'medium',
      title: 'Improve Expense Tracking',
      description: "You're using few expense categories. Better categorization helps identify spending patterns.",
      actionItems: [
        'Break down large categories into subcategories',
        'Use more specific category names',
        'Review uncategorized transactions'
      ]
    });
  }

  if (totalIncome > 0 && (totalExpenses / totalIncome) > 0.9) {
    recommendations.push({
      type: 'budgeting',
      priority: 'high',
      title: 'Reduce Monthly Expenses',
      description: 'Your expenses are consuming most of your income. Focus on the biggest categories first.',
      actionItems: [
        'Identify your top 3 expense categories',
        'Set monthly limits for discretionary spending',
        'Consider the 50/30/20 budgeting rule'
      ]
    });
  }

  if (transactionCount < 20) {
    recommendations.push({
      type: 'tracking',
      priority: 'low',
      title: 'Track More Transactions',
      description: "You have relatively few transactions recorded. Make sure you're capturing all your expenses.",
      actionItems: [
        'Use receipt scanning for small purchases',
        'Set up automatic transaction imports',
        'Review your recent bank statements'
      ]
    });
  }

  return recommendations;
};

module.exports = {
  categorizeExpense,
  scanReceipt,
  createTransactionFromReceipt,
  financialChat,
  getFinancialInsights,
  bulkCategorize
};

