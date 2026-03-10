const Tesseract = require('tesseract.js');
const { uploadReceiptToCloudinary } = require('../config/cloudinary');
const { analyzeReceiptText } = require('./openaiService');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');

/**
 * Process receipt image using OCR and extract text
 * @param {Buffer} imageBuffer - Receipt image buffer
 * @param {Object} options - OCR processing options
 * @returns {Object} - Extracted text and confidence
 */
const processReceiptImage = async (imageBuffer, options = {}) => {
  try {
    const {
      language = 'eng',
      psm = '6', // Page segmentation mode
      oem = '3'  // OCR Engine mode
    } = options;

    console.log('Starting OCR processing...');

    // Configure Tesseract options for receipt processing
    const tesseractOptions = {
      lang: language,
      oem: parseInt(oem),
      psm: parseInt(psm),
      tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz $.,:-/()@',
      preserve_interword_spaces: '1'
    };

    // Perform OCR on the image
    const { data } = await Tesseract.recognize(imageBuffer, language, {
      logger: m => {
        if (m.status === 'recognizing text') {
          console.log(`OCR Progress: ${(m.progress * 100).toFixed(1)}%`);
        }
      },
      ...tesseractOptions
    });

    // Clean and process the extracted text
    const cleanedText = cleanReceiptText(data.text);
    const confidence = data.confidence;

    console.log('OCR processing completed');
    console.log('Extracted text length:', cleanedText.length);
    console.log('Confidence score:', confidence);

    return {
      success: true,
      data: {
        rawText: data.text,
        cleanedText,
        confidence,
        words: data.words.filter(word => word.confidence > 30).map(word => ({
          text: word.text,
          confidence: word.confidence,
          bbox: word.bbox
        })),
        lines: data.lines.map(line => ({
          text: line.text,
          confidence: line.confidence,
          bbox: line.bbox
        })),
        processingTime: Date.now()
      }
    };

  } catch (error) {
    console.error('OCR processing error:', error);
    return {
      success: false,
      error: error.message,
      fallback: {
        rawText: '',
        cleanedText: '',
        confidence: 0,
        words: [],
        lines: []
      }
    };
  }
};

/**
 * Comprehensive receipt scanning pipeline
 * @param {Buffer} imageBuffer - Receipt image buffer
 * @param {string} userId - User ID for file naming
 * @param {Object} options - Processing options
 * @returns {Object} - Complete receipt analysis
 */
const scanReceiptComplete = async (imageBuffer, userId, options = {}) => {
  try {
    console.log('Starting complete receipt scan pipeline...');

    // Step 1: Upload image to Cloudinary
    const base64Image = `data:image/jpeg;base64,${imageBuffer.toString('base64')}`;
    const uploadResult = await uploadReceiptToCloudinary(base64Image);

    // Step 2: Process image with OCR
    const ocrResult = await processReceiptImage(imageBuffer, options);

    if (!ocrResult.success || !ocrResult.data.cleanedText) {
      return {
        success: false,
        error: 'Failed to extract text from receipt image',
        data: {
          receiptImage: uploadResult,
          ocrResult
        }
      };
    }

    // Step 3: Analyze extracted text with AI
    const aiAnalysis = await analyzeReceiptText(ocrResult.data.cleanedText);

    // Step 4: Combine all results
    const completeAnalysis = {
      receiptImage: uploadResult,
      ocrExtraction: ocrResult.data,
      aiAnalysis: aiAnalysis.success ? aiAnalysis.data : aiAnalysis.fallback,
      suggestedTransaction: createTransactionFromReceipt(
        aiAnalysis.success ? aiAnalysis.data : aiAnalysis.fallback,
        ocrResult.data,
        uploadResult
      ),
      processingMetadata: {
        userId,
        processedAt: new Date().toISOString(),
        ocrSuccess: ocrResult.success,
        aiSuccess: aiAnalysis.success,
        totalProcessingSteps: 3
      }
    };

    console.log('Complete receipt scan pipeline finished');

    return {
      success: true,
      data: completeAnalysis
    };

  } catch (error) {
    console.error('Complete receipt scan error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Clean and format OCR extracted text
 * @param {string} rawText - Raw OCR text
 * @returns {string} - Cleaned text
 */
const cleanReceiptText = (rawText) => {
  if (!rawText) return '';

  return rawText
    // Remove excessive whitespace
    .replace(/\s+/g, ' ')
    // Remove special OCR artifacts
    .replace(/[^\w\s$.,:-/()@]/g, '')
    // Fix common OCR errors
    .replace(/0/g, 'O') // Sometimes O is read as 0
    .replace(/1/g, 'I') // Sometimes I is read as 1
    // Clean up spacing around currency and numbers
    .replace(/\$\s+/g, '$')
    .replace(/\s+\./g, '.')
    // Remove empty lines
    .split('\n')
    .filter(line => line.trim().length > 0)
    .join('\n')
    .trim();
};

/**
 * Create a suggested transaction from receipt analysis
 * @param {Object} aiAnalysis - AI analysis results
 * @param {Object} ocrData - OCR extraction data
 * @param {Object} uploadResult - Cloudinary upload result
 * @returns {Object} - Suggested transaction object
 */
const createTransactionFromReceipt = (aiAnalysis, ocrData, uploadResult) => {
  const transaction = {
    type: 'expense',
    amount: aiAnalysis.amount || 0,
    description: aiAnalysis.merchant || 'Receipt Transaction',
    category: aiAnalysis.category || 'Other',
    date: aiAnalysis.date || new Date().toISOString().split('T')[0],
    paymentMethod: aiAnalysis.paymentMethod || 'unknown',
    
    // Location information
    location: {
      name: aiAnalysis.merchant,
      address: aiAnalysis.address
    },

    // Receipt information
    receipt: {
      public_id: uploadResult.public_id,
      url: uploadResult.url,
      originalText: ocrData.cleanedText,
      confidence: ocrData.confidence,
      extractedItems: aiAnalysis.items || []
    },

    // Metadata
    metadata: {
      source: 'receipt_scan',
      processingStatus: 'processed',
      extractionConfidence: Math.min(ocrData.confidence, aiAnalysis.confidence || 70)
    },

    // AI suggestions
    aiSuggestions: {
      suggestedCategory: aiAnalysis.category,
      confidence: aiAnalysis.confidence || 70,
      alternativeCategories: []
    }
  };

  return transaction;
};

/**
 * Validate receipt image before processing
 * @param {Buffer} imageBuffer - Image buffer to validate
 * @returns {Object} - Validation result
 */
const validateReceiptImage = (imageBuffer) => {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const minSize = 1024; // 1KB

  if (!imageBuffer || imageBuffer.length === 0) {
    return {
      valid: false,
      error: 'No image data provided'
    };
  }

  if (imageBuffer.length > maxSize) {
    return {
      valid: false,
      error: 'Image file too large. Maximum size is 10MB.'
    };
  }

  if (imageBuffer.length < minSize) {
    return {
      valid: false,
      error: 'Image file too small. Minimum size is 1KB.'
    };
  }

  // Basic image format validation (check for common image headers)
  const imageHeaders = {
    jpeg: [0xFF, 0xD8, 0xFF],
    png: [0x89, 0x50, 0x4E, 0x47],
    gif: [0x47, 0x49, 0x46],
    bmp: [0x42, 0x4D],
    webp: [0x52, 0x49, 0x46, 0x46]
  };

  let validFormat = false;
  for (const [format, header] of Object.entries(imageHeaders)) {
    if (header.every((byte, index) => imageBuffer[index] === byte)) {
      validFormat = true;
      break;
    }
  }

  if (!validFormat) {
    return {
      valid: false,
      error: 'Invalid image format. Please upload JPEG, PNG, GIF, BMP, or WebP files.'
    };
  }

  return {
    valid: true,
    size: imageBuffer.length,
    format: 'valid'
  };
};

/**
 * Preprocess image for better OCR results
 * @param {Buffer} imageBuffer - Original image buffer
 * @returns {Buffer} - Preprocessed image buffer
 */
const preprocessImageForOCR = async (imageBuffer) => {
  try {
    // This would typically involve image processing operations like:
    // - Noise reduction
    // - Contrast enhancement
    // - Rotation correction
    // - Resizing for optimal OCR
    
    // For now, return the original buffer
    // In a production environment, you might use libraries like Sharp or Jimp
    return imageBuffer;
  } catch (error) {
    console.error('Image preprocessing error:', error);
    return imageBuffer; // Return original if preprocessing fails
  }
};

module.exports = {
  processReceiptImage,
  scanReceiptComplete,
  validateReceiptImage,
  preprocessImageForOCR,
  cleanReceiptText
};