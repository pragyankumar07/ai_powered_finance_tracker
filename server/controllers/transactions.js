const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const Transaction = require('../models/Transaction');
const { uploadReceiptToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

// @desc    Get all transactions with advanced filtering
// @route   GET /api/transactions
// @access  Private
exports.getTransactions = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    sort = '-date',
    type,
    category,
    subcategory,
    paymentMethod,
    status,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    search,
    tags,
    isRecurring,
    includeDeleted = false
  } = req.query;

  // Build query object
  const query = { 
    user: req.user.id,
    ...(includeDeleted === 'true' ? {} : { isDeleted: false })
  };

  // Add filters
  if (type) query.type = type;
  if (category) query.category = new RegExp(category, 'i');
  if (subcategory) query.subcategory = new RegExp(subcategory, 'i');
  if (paymentMethod) query.paymentMethod = paymentMethod;
  if (status) query.status = status;
  if (isRecurring !== undefined) query.isRecurring = isRecurring === 'true';

  // Date range filter
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  // Amount range filter
  if (minAmount || maxAmount) {
    query.amount = {};
    if (minAmount) query.amount.$gte = parseFloat(minAmount);
    if (maxAmount) query.amount.$lte = parseFloat(maxAmount);
  }

  // Tags filter
  if (tags) {
    const tagArray = tags.split(',').map(tag => tag.trim().toLowerCase());
    query.tags = { $in: tagArray };
  }

  // Text search
  if (search) {
    query.$or = [
      { description: new RegExp(search, 'i') },
      { 'location.name': new RegExp(search, 'i') },
      { notes: new RegExp(search, 'i') },
      { tags: { $in: [new RegExp(search, 'i')] } }
    ];
  }

  // Calculate pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  try {
    // Get total count for pagination
    const total = await Transaction.countDocuments(query);
    
    // Get transactions
    const transactions = await Transaction.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('budget', 'name color');

    // Calculate summary stats
    const stats = await Transaction.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] }
          },
          totalExpenses: {
            $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] }
          },
          totalTransfers: {
            $sum: { $cond: [{ $eq: ['$type', 'transfer'] }, '$amount', 0] }
          },
          count: { $sum: 1 }
        }
      }
    ]);

    const summary = stats[0] || {
      totalIncome: 0,
      totalExpenses: 0,
      totalTransfers: 0,
      count: 0
    };

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: {
        transactions,
        summary: {
          ...summary,
          netIncome: summary.totalIncome - summary.totalExpenses
        }
      }
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    return next(new ErrorResponse('Error fetching transactions', 500));
  }
});

// @desc    Get single transaction
// @route   GET /api/transactions/:id
// @access  Private
exports.getTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user.id
  }).populate('budget', 'name color');

  if (!transaction) {
    return next(new ErrorResponse('Transaction not found', 404));
  }

  res.status(200).json({
    success: true,
    data: {
      transaction
    }
  });
});

// @desc    Create new transaction
// @route   POST /api/transactions
// @access  Private
exports.createTransaction = asyncHandler(async (req, res, next) => {
  // Add user to transaction
  req.body.user = req.user.id;

  // Set currency from user if not provided
  if (!req.body.currency) {
    req.body.currency = req.user.currency || 'USD';
  }

  // Validate transfer transaction
  if (req.body.type === 'transfer' && !req.body.toAccount) {
    return next(new ErrorResponse('Transfer transactions must specify toAccount', 400));
  }

  const transaction = await Transaction.create(req.body);

  await transaction.populate('budget', 'name color');

  res.status(201).json({
    success: true,
    data: {
      transaction
    }
  });
});

// @desc    Update transaction
// @route   PUT /api/transactions/:id
// @access  Private
exports.updateTransaction = asyncHandler(async (req, res, next) => {
  let transaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!transaction) {
    return next(new ErrorResponse('Transaction not found', 404));
  }

  // Don't allow changing user
  delete req.body.user;

  // Validate transfer transaction
  if (req.body.type === 'transfer' && !req.body.toAccount) {
    return next(new ErrorResponse('Transfer transactions must specify toAccount', 400));
  }

  transaction = await Transaction.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  ).populate('budget', 'name color');

  res.status(200).json({
    success: true,
    data: {
      transaction
    }
  });
});

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
// @access  Private
exports.deleteTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user.id
  });

  if (!transaction) {
    return next(new ErrorResponse('Transaction not found', 404));
  }

  // Soft delete by default
  await transaction.softDelete();

  res.status(200).json({
    success: true,
    message: 'Transaction deleted successfully'
  });
});

// @desc    Restore deleted transaction
// @route   PUT /api/transactions/:id/restore
// @access  Private
exports.restoreTransaction = asyncHandler(async (req, res, next) => {
  const transaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user.id,
    isDeleted: true
  });

  if (!transaction) {
    return next(new ErrorResponse('Deleted transaction not found', 404));
  }

  await transaction.restore();

  res.status(200).json({
    success: true,
    message: 'Transaction restored successfully',
    data: {
      transaction
    }
  });
});

// @desc    Duplicate transaction
// @route   POST /api/transactions/:id/duplicate
// @access  Private
exports.duplicateTransaction = asyncHandler(async (req, res, next) => {
  const originalTransaction = await Transaction.findOne({
    _id: req.params.id,
    user: req.user.id,
    isDeleted: false
  });

  if (!originalTransaction) {
    return next(new ErrorResponse('Transaction not found', 404));
  }

  // Create duplicate with new date (today) and remove unique fields
  const duplicateData = originalTransaction.toObject();
  delete duplicateData._id;
  delete duplicateData.__v;
  delete duplicateData.createdAt;
  delete duplicateData.updatedAt;
  
  // Set new date to today
  duplicateData.date = new Date();
  
  // Remove receipt and attachments (they shouldn't be duplicated)
  delete duplicateData.receipt;
  duplicateData.attachments = [];

  const duplicateTransaction = await Transaction.create(duplicateData);
  await duplicateTransaction.populate('budget', 'name color');

  res.status(201).json({
    success: true,
    message: 'Transaction duplicated successfully',
    data: {
      transaction: duplicateTransaction
    }
  });
});

// @desc    Get transaction categories
// @route   GET /api/transactions/categories
// @access  Private
exports.getCategories = asyncHandler(async (req, res, next) => {
  const categories = await Transaction.getCategories(req.user.id);

  // Get category usage count
  const categoryStats = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        isDeleted: false
      }
    },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        avgAmount: { $avg: '$amount' },
        types: { $addToSet: '$type' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      categories,
      categoryStats
    }
  });
});

// @desc    Get spending by category
// @route   GET /api/transactions/spending-by-category
// @access  Private
exports.getSpendingByCategory = asyncHandler(async (req, res, next) => {
  const { startDate, endDate } = req.query;

  // Default to current month if no dates provided
  const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const end = endDate ? new Date(endDate) : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

  const spendingData = await Transaction.getSpendingByCategory(req.user.id, start, end);

  res.status(200).json({
    success: true,
    data: {
      spendingByCategory: spendingData,
      period: {
        startDate: start,
        endDate: end
      }
    }
  });
});

// @desc    Bulk operations on transactions
// @route   POST /api/transactions/bulk
// @access  Private
exports.bulkOperations = asyncHandler(async (req, res, next) => {
  const { operation, transactionIds, updateData } = req.body;

  if (!operation || !transactionIds || !Array.isArray(transactionIds)) {
    return next(new ErrorResponse('Please provide operation and transactionIds', 400));
  }

  // Verify all transactions belong to user
  const transactions = await Transaction.find({
    _id: { $in: transactionIds },
    user: req.user.id
  });

  if (transactions.length !== transactionIds.length) {
    return next(new ErrorResponse('Some transactions not found or unauthorized', 404));
  }

  let result;

  switch (operation) {
    case 'delete':
      result = await Transaction.updateMany(
        { _id: { $in: transactionIds }, user: req.user.id },
        { $set: { isDeleted: true, status: 'cancelled' } }
      );
      break;

    case 'restore':
      result = await Transaction.updateMany(
        { _id: { $in: transactionIds }, user: req.user.id },
        { $set: { isDeleted: false, status: 'completed' } }
      );
      break;

    case 'update':
      if (!updateData) {
        return next(new ErrorResponse('Update data required for bulk update', 400));
      }
      // Remove sensitive fields that shouldn't be bulk updated
      delete updateData.user;
      delete updateData._id;
      delete updateData.amount; // Amount changes should be individual
      
      result = await Transaction.updateMany(
        { _id: { $in: transactionIds }, user: req.user.id },
        { $set: updateData }
      );
      break;

    case 'categorize':
      if (!updateData?.category) {
        return next(new ErrorResponse('Category required for bulk categorization', 400));
      }
      result = await Transaction.updateMany(
        { _id: { $in: transactionIds }, user: req.user.id },
        { $set: { category: updateData.category, subcategory: updateData.subcategory } }
      );
      break;

    default:
      return next(new ErrorResponse('Invalid bulk operation', 400));
  }

  res.status(200).json({
    success: true,
    message: `Bulk ${operation} completed successfully`,
    data: {
      modifiedCount: result.modifiedCount,
      matchedCount: result.matchedCount
    }
  });
});

// @desc    Get transaction statistics
// @route   GET /api/transactions/stats
// @access  Private
exports.getTransactionStats = asyncHandler(async (req, res, next) => {
  const { period = 'month' } = req.query;

  // Calculate date range based on period
  const now = new Date();
  let startDate;

  switch (period) {
    case 'week':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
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

  const stats = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        isDeleted: false,
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$type',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' },
        minAmount: { $min: '$amount' },
        maxAmount: { $max: '$amount' }
      }
    }
  ]);

  // Get trending categories
  const trendingCategories = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        isDeleted: false,
        type: 'expense',
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { total: -1 } },
    { $limit: 10 }
  ]);

  // Get monthly trends (last 12 months)
  const monthlyTrends = await Transaction.aggregate([
    {
      $match: {
        user: req.user._id,
        isDeleted: false,
        date: { $gte: new Date(new Date().getFullYear() - 1, new Date().getMonth(), 1) }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          type: '$type'
        },
        total: { $sum: '$amount' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats,
      trendingCategories,
      monthlyTrends,
      period,
      dateRange: {
        startDate,
        endDate: new Date()
      }
    }
  });
});

// @desc    Search transactions
// @route   GET /api/transactions/search
// @access  Private
exports.searchTransactions = asyncHandler(async (req, res, next) => {
  const { q, limit = 10 } = req.query;

  if (!q) {
    return next(new ErrorResponse('Search query is required', 400));
  }

  const transactions = await Transaction.find({
    user: req.user.id,
    isDeleted: false,
    $text: { $search: q }
  }, {
    score: { $meta: 'textScore' }
  })
  .sort({ score: { $meta: 'textScore' } })
  .limit(parseInt(limit))
  .populate('budget', 'name color');

  res.status(200).json({
    success: true,
    count: transactions.length,
    data: {
      transactions
    }
  });
});
