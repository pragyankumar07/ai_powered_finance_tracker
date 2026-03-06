const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Transaction must belong to a user'],
    index: true
  },
  type: {
    type: String,
    required: [true, 'Please specify transaction type'],
    enum: {
      values: ['income', 'expense', 'transfer'],
      message: 'Type must be either income, expense, or transfer'
    },
    index: true
  },
  amount: {
    type: Number,
    required: [true, 'Please provide transaction amount'],
    min: [0.01, 'Amount must be greater than 0'],
    validate: {
      validator: function(v) {
        return v > 0;
      },
      message: 'Amount must be a positive number'
    }
  },
  currency: {
    type: String,
    required: [true, 'Please specify currency'],
    default: 'USD',
    enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY'],
    uppercase: true
  },
  category: {
    type: String,
    required: [true, 'Please specify category'],
    trim: true,
    maxlength: [50, 'Category cannot be more than 50 characters'],
    index: true
  },
  subcategory: {
    type: String,
    trim: true,
    maxlength: [50, 'Subcategory cannot be more than 50 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide description'],
    trim: true,
    maxlength: [200, 'Description cannot be more than 200 characters']
  },
  date: {
    type: Date,
    required: [true, 'Please provide transaction date'],
    index: -1, // Descending index for recent transactions
    validate: {
      validator: function(v) {
        return v <= new Date();
      },
      message: 'Transaction date cannot be in the future'
    }
  },
  paymentMethod: {
    type: String,
    required: [true, 'Please specify payment method'],
    enum: {
      values: ['cash', 'credit_card', 'debit_card', 'bank_transfer', 'check', 'digital_wallet', 'other'],
      message: 'Invalid payment method'
    }
  },
  location: {
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Location name cannot be more than 100 characters']
    },
    address: {
      type: String,
      trim: true,
      maxlength: [200, 'Address cannot be more than 200 characters']
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [30, 'Tag cannot be more than 30 characters']
  }],
  receipt: {
    public_id: String,
    url: String,
    originalText: String, // OCR extracted text
    confidence: Number // OCR confidence score
  },
  isRecurring: {
    type: Boolean,
    default: false,
    index: true
  },
  recurringDetails: {
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
      required: function() { return this.isRecurring; }
    },
    interval: {
      type: Number,
      min: 1,
      default: 1,
      required: function() { return this.isRecurring; }
    },
    nextDueDate: {
      type: Date,
      required: function() { return this.isRecurring; }
    },
    endDate: Date,
    remainingOccurrences: Number
  },
  fromAccount: {
    type: String,
    trim: true,
    maxlength: [50, 'Account name cannot be more than 50 characters']
  },
  toAccount: {
    type: String,
    trim: true,
    maxlength: [50, 'Account name cannot be more than 50 characters'],
    required: function() { return this.type === 'transfer'; }
  },
  transferFee: {
    type: Number,
    min: 0,
    default: 0
  },
  exchangeRate: {
    type: Number,
    min: 0.0001,
    validate: {
      validator: function(v) {
        return !v || v > 0;
      },
      message: 'Exchange rate must be positive'
    }
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  attachments: [{
    public_id: String,
    url: String,
    filename: String,
    size: Number,
    type: String
  }],
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled', 'failed'],
    default: 'completed',
    index: true
  },
  budget: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Budget'
  },
  aiSuggestions: {
    suggestedCategory: String,
    confidence: Number,
    alternativeCategories: [String]
  },
  duplicateCheck: {
    isDuplicate: {
      type: Boolean,
      default: false
    },
    relatedTransactions: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction'
    }],
    confidence: Number
  },
  metadata: {
    source: {
      type: String,
      enum: ['manual', 'receipt_scan', 'bank_import', 'api', 'bulk_import'],
      default: 'manual'
    },
    importBatch: String,
    originalId: String, // For bank imports
    processingStatus: {
      type: String,
      enum: ['raw', 'processed', 'categorized', 'verified'],
      default: 'raw'
    }
  },
  isHidden: {
    type: Boolean,
    default: false
  },
  isDeleted: {
    type: Boolean,
    default: false,
    index: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for efficient queries
TransactionSchema.index({ user: 1, date: -1 });
TransactionSchema.index({ user: 1, type: 1, date: -1 });
TransactionSchema.index({ user: 1, category: 1, date: -1 });
TransactionSchema.index({ user: 1, isRecurring: 1, 'recurringDetails.nextDueDate': 1 });
TransactionSchema.index({ user: 1, isDeleted: 1, date: -1 });
TransactionSchema.index({ user: 1, status: 1, date: -1 });

// Text index for search functionality
TransactionSchema.index({
  description: 'text',
  'location.name': 'text',
  notes: 'text',
  tags: 'text'
});

// Virtual for formatted amount
TransactionSchema.virtual('formattedAmount').get(function() {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: this.currency
  }).format(this.amount);
});

// Virtual for relative date
TransactionSchema.virtual('relativeDate').get(function() {
  const now = new Date();
  const diffTime = Math.abs(now - this.date);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.ceil(diffDays / 30)} months ago`;
  return `${Math.ceil(diffDays / 365)} years ago`;
});

// Pre-save middleware
TransactionSchema.pre('save', function(next) {
  // Set currency from user if not provided
  if (!this.currency && this.populated('user')) {
    this.currency = this.user.currency || 'USD';
  }

  // Calculate next due date for recurring transactions
  if (this.isRecurring && this.isModified('recurringDetails')) {
    this.calculateNextDueDate();
  }

  // Auto-categorize if category is not provided
  if (!this.category && this.description) {
    this.category = this.autoCategorizTransaction();
  }

  next();
});

// Instance method to calculate next due date
TransactionSchema.methods.calculateNextDueDate = function() {
  if (!this.isRecurring) return;

  const { frequency, interval } = this.recurringDetails;
  const lastDate = this.recurringDetails.nextDueDate || this.date;
  let nextDate = new Date(lastDate);

  switch (frequency) {
    case 'daily':
      nextDate.setDate(nextDate.getDate() + interval);
      break;
    case 'weekly':
      nextDate.setDate(nextDate.getDate() + (interval * 7));
      break;
    case 'monthly':
      nextDate.setMonth(nextDate.getMonth() + interval);
      break;
    case 'quarterly':
      nextDate.setMonth(nextDate.getMonth() + (interval * 3));
      break;
    case 'yearly':
      nextDate.setFullYear(nextDate.getFullYear() + interval);
      break;
  }

  this.recurringDetails.nextDueDate = nextDate;
};

// Instance method for basic auto-categorization
TransactionSchema.methods.autoCategorizTransaction = function() {
  const description = this.description.toLowerCase();
  
  // Basic categorization rules
  const categories = {
    'Food & Dining': ['restaurant', 'food', 'cafe', 'pizza', 'burger', 'grocery', 'supermarket'],
    'Transportation': ['gas', 'fuel', 'uber', 'taxi', 'bus', 'train', 'parking'],
    'Shopping': ['amazon', 'store', 'mall', 'shop', 'clothing', 'electronics'],
    'Entertainment': ['movie', 'theater', 'music', 'game', 'netflix', 'spotify'],
    'Utilities': ['electric', 'water', 'internet', 'phone', 'cable', 'gas bill'],
    'Healthcare': ['hospital', 'doctor', 'pharmacy', 'medical', 'dental'],
    'Education': ['school', 'university', 'course', 'book', 'tuition'],
    'Travel': ['hotel', 'flight', 'vacation', 'trip', 'airbnb']
  };

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(keyword => description.includes(keyword))) {
      return category;
    }
  }

  return this.type === 'income' ? 'Income' : 'Other';
};

// Static method to get categories for user
TransactionSchema.statics.getCategories = function(userId) {
  return this.distinct('category', { user: userId, isDeleted: false });
};

// Static method to get spending by category
TransactionSchema.statics.getSpendingByCategory = function(userId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        type: 'expense',
        isDeleted: false,
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      }
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    {
      $sort: { total: -1 }
    }
  ]);
};

// Soft delete
TransactionSchema.methods.softDelete = function() {
  this.isDeleted = true;
  this.status = 'cancelled';
  return this.save();
};

// Restore soft deleted transaction
TransactionSchema.methods.restore = function() {
  this.isDeleted = false;
  this.status = 'completed';
  return this.save();
};

module.exports = mongoose.model('Transaction', TransactionSchema);