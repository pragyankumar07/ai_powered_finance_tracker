const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const Transaction = require('../models/Transaction');
const csvParser = require('csv-parser');
const { Readable } = require('stream');

// @desc    Export transactions to CSV
// @route   GET /api/transactions/export
// @access  Private
exports.exportTransactions = asyncHandler(async (req, res, next) => {
  const {
    startDate,
    endDate,
    category,
    type,
    format = 'csv'
  } = req.query;

  // Build query
  const query = {
    user: req.user.id,
    isDeleted: false
  };

  // Add filters
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  if (category) query.category = new RegExp(category, 'i');
  if (type) query.type = type;

  try {
    const transactions = await Transaction.find(query)
      .sort({ date: -1 })
      .lean();

    if (format.toLowerCase() === 'csv') {
      // Generate CSV content
      const csvContent = generateCSVFromTransactions(transactions);
      
      // Set headers for file download
      const filename = `transactions_export_${new Date().toISOString().split('T')[0]}.csv`;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', csvContent.length);
      
      res.status(200).send(csvContent);
    } else {
      return next(new ErrorResponse('Unsupported export format', 400));
    }

  } catch (error) {
    console.error('Export error:', error);
    return next(new ErrorResponse('Failed to export transactions', 500));
  }
});

// @desc    Import transactions from CSV
// @route   POST /api/transactions/import
// @access  Private
exports.importTransactions = asyncHandler(async (req, res, next) => {
  if (!req.file && !req.body.csvData) {
    return next(new ErrorResponse('Please provide a CSV file or CSV data', 400));
  }

  let csvBuffer;
  if (req.file) {
    csvBuffer = req.file.buffer;
  } else {
    csvBuffer = Buffer.from(req.body.csvData, 'utf8');
  }

  try {
    const parseResult = await parseCSVData(csvBuffer, req.user.id);
    
    if (!parseResult.success) {
      return next(new ErrorResponse(parseResult.error, 400));
    }

    res.status(200).json({
      success: true,
      data: parseResult.data
    });

  } catch (error) {
    console.error('Import error:', error);
    return next(new ErrorResponse('Failed to import transactions', 500));
  }
});

// @desc    Get CSV import template
// @route   GET /api/transactions/import/template
// @access  Private
exports.getImportTemplate = asyncHandler(async (req, res, next) => {
  const template = generateCSVTemplate();
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="transaction_import_template.csv"');
  res.status(200).send(template);
});

// @desc    Validate CSV data before import
// @route   POST /api/transactions/import/validate
// @access  Private
exports.validateCSV = asyncHandler(async (req, res, next) => {
  if (!req.file && !req.body.csvData) {
    return next(new ErrorResponse('Please provide a CSV file or CSV data', 400));
  }

  let csvBuffer;
  if (req.file) {
    csvBuffer = req.file.buffer;
  } else {
    csvBuffer = Buffer.from(req.body.csvData, 'utf8');
  }

  try {
    const validationResult = await validateCSVData(csvBuffer);
    
    res.status(200).json({
      success: true,
      data: validationResult
    });

  } catch (error) {
    console.error('CSV validation error:', error);
    return next(new ErrorResponse('Failed to validate CSV data', 500));
  }
});

// Helper function to generate CSV from transactions
const generateCSVFromTransactions = (transactions) => {
  const headers = [
    'Date', 'Type', 'Amount', 'Currency', 'Category', 'Subcategory', 
    'Description', 'Payment Method', 'Location', 'Notes', 'Tags'
  ];

  const rows = transactions.map(transaction => [
    transaction.date ? transaction.date.toISOString().split('T')[0] : '',
    transaction.type || '',
    transaction.amount || 0,
    transaction.currency || 'USD',
    transaction.category || '',
    transaction.subcategory || '',
    `"${(transaction.description || '').replace(/"/g, '""')}"`,
    transaction.paymentMethod || '',
    `"${(transaction.location?.name || '').replace(/"/g, '""')}"`,
    `"${(transaction.notes || '').replace(/"/g, '""')}"`,
    Array.isArray(transaction.tags) ? transaction.tags.join(';') : ''
  ]);

  return [headers, ...rows].map(row => row.join(',')).join('\n');
};

// Helper function to parse CSV data
const parseCSVData = async (csvBuffer, userId) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    let rowIndex = 0;

    const parser = csvParser({
      skipEmptyLines: true,
      headers: (headers) => {
        return headers.map(header => 
          header.toLowerCase().trim().replace(/\s+/g, '_')
        );
      }
    });

    parser.on('data', (row) => {
      rowIndex++;
      
      if (rowIndex > 1000) { // Safety limit
        parser.destroy();
        reject(new Error('Too many rows. Maximum 1000 rows allowed.'));
        return;
      }

      const validation = validateTransactionRow(row, rowIndex);
      if (!validation.valid) {
        errors.push({
          row: rowIndex,
          errors: validation.errors,
          data: row
        });
      } else {
        results.push({
          ...validation.transaction,
          user: userId,
          metadata: {
            source: 'bulk_import',
            processingStatus: 'processed'
          }
        });
      }
    });

    parser.on('end', async () => {
      try {
        // Import valid transactions
        let imported = 0;
        let skipped = 0;

        for (const transactionData of results) {
          try {
            // Check for duplicates
            const existing = await Transaction.findOne({
              user: userId,
              amount: transactionData.amount,
              date: transactionData.date,
              description: transactionData.description,
              isDeleted: false
            });

            if (!existing) {
              await Transaction.create(transactionData);
              imported++;
            } else {
              skipped++;
            }
          } catch (error) {
            errors.push({
              transaction: transactionData,
              error: error.message
            });
          }
        }

        resolve({
          success: true,
          data: {
            totalRows: rowIndex,
            imported,
            skipped,
            errors: errors.length,
            errorDetails: errors
          }
        });

      } catch (error) {
        reject(error);
      }
    });

    parser.on('error', (error) => {
      reject(new Error(`CSV parsing error: ${error.message}`));
    });

    const stream = new Readable();
    stream.push(csvBuffer);
    stream.push(null);
    stream.pipe(parser);
  });
};

// Helper function to validate CSV data only
const validateCSVData = async (csvBuffer) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    let rowIndex = 0;

    const parser = csvParser({
      skipEmptyLines: true,
      headers: (headers) => {
        return headers.map(header => 
          header.toLowerCase().trim().replace(/\s+/g, '_')
        );
      }
    });

    parser.on('data', (row) => {
      rowIndex++;
      
      if (rowIndex > 1000) {
        parser.destroy();
        reject(new Error('Too many rows. Maximum 1000 rows allowed.'));
        return;
      }

      const validation = validateTransactionRow(row, rowIndex);
      if (!validation.valid) {
        errors.push({
          row: rowIndex,
          errors: validation.errors,
          data: row
        });
      } else {
        results.push(validation.transaction);
      }
    });

    parser.on('end', () => {
      resolve({
        totalRows: rowIndex,
        validRows: results.length,
        invalidRows: errors.length,
        errors: errors,
        preview: results.slice(0, 5) // First 5 valid rows as preview
      });
    });

    parser.on('error', (error) => {
      reject(new Error(`CSV parsing error: ${error.message}`));
    });

    const stream = new Readable();
    stream.push(csvBuffer);
    stream.push(null);
    stream.pipe(parser);
  });
};

// Helper function to validate transaction row
const validateTransactionRow = (row, rowIndex) => {
  const errors = [];
  const transaction = {};

  // Required fields
  const requiredFields = ['date', 'type', 'amount', 'description'];
  requiredFields.forEach(field => {
    if (!row[field] || row[field].toString().trim() === '') {
      errors.push(`${field} is required`);
    }
  });

  // Date validation
  if (row.date) {
    const date = new Date(row.date);
    if (isNaN(date.getTime())) {
      errors.push('Invalid date format');
    } else {
      transaction.date = date;
    }
  }

  // Type validation
  if (row.type) {
    const validTypes = ['income', 'expense', 'transfer'];
    if (!validTypes.includes(row.type.toLowerCase())) {
      errors.push(`Invalid type. Must be one of: ${validTypes.join(', ')}`);
    } else {
      transaction.type = row.type.toLowerCase();
    }
  }

  // Amount validation
  if (row.amount) {
    const amount = parseFloat(row.amount);
    if (isNaN(amount) || amount <= 0) {
      errors.push('Amount must be a positive number');
    } else {
      transaction.amount = amount;
    }
  }

  // Optional fields
  transaction.currency = row.currency ? row.currency.toUpperCase() : 'USD';
  transaction.category = row.category || 'Other';
  transaction.subcategory = row.subcategory || '';
  transaction.description = row.description || '';
  transaction.paymentMethod = row.payment_method || row.paymentmethod || 'other';
  transaction.notes = row.notes || '';

  if (row.location) {
    transaction.location = { name: row.location };
  }

  if (row.tags) {
    transaction.tags = row.tags.split(';').map(tag => tag.trim().toLowerCase()).filter(tag => tag);
  }

  return {
    valid: errors.length === 0,
    errors,
    transaction
  };
};

// Helper function to generate CSV template
const generateCSVTemplate = () => {
  const headers = [
    'date', 'type', 'amount', 'description', 'currency', 'category', 
    'subcategory', 'payment_method', 'location', 'notes', 'tags'
  ];

  const exampleRow = [
    '2023-10-08', 'expense', '25.50', 'Lunch at downtown cafe', 'USD', 
    'Food & Dining', 'Restaurant', 'credit_card', 'Downtown Cafe', 
    'Business lunch meeting', 'business;food;meeting'
  ];

  return [headers.join(','), exampleRow.join(',')].join('\n');
};

module.exports = {
  exportTransactions,
  importTransactions,
  getImportTemplate,
  validateCSV
};