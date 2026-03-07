const Tesseract = require('tesseract.js');
const { uploadReceiptToCloudinary } = require('../config/cloudinary');
const { analyzeReceiptText } = require('./openaiService');

const processReceiptImage = async (imageBuffer, options = {}) => {
  try {
    const {
      language = 'eng',
      psm = '6',
      oem = '3'
    } = options;

    const tesseractOptions = {
      lang: language,
      oem: parseInt(oem, 10),
      psm: parseInt(psm, 10),
      tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz $.,:-/()@',
      preserve_interword_spaces: '1'
    };

    const { data } = await Tesseract.recognize(imageBuffer, language, {
      logger: m => {
        if (m.status === 'recognizing text') {
          console.log(`OCR Progress: ${(m.progress * 100).toFixed(1)}%`);
        }
      },
      ...tesseractOptions
    });

    const cleanedText = cleanReceiptText(data.text);
    const confidence = data.confidence;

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

const scanReceiptComplete = async (imageBuffer, userId, options = {}) => {
  try {
    const base64Image = `data:image/jpeg;base64,${imageBuffer.toString('base64')}`;
    const uploadResult = await uploadReceiptToCloudinary(base64Image);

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

    const aiAnalysis = await analyzeReceiptText(ocrResult.data.cleanedText);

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

const cleanReceiptText = (rawText) => {
  if (!rawText) return '';

  return rawText
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s$.,:\/()@-]/g, '')
    .replace(/0/g, 'O')
    .replace(/1/g, 'I')
    .replace(/\$\s+/g, '$')
    .replace(/\s+\./g, '.')
    .split('\n')
    .filter(line => line.trim().length > 0)
    .join('\n')
    .trim();
};

const createTransactionFromReceipt = (aiAnalysis, ocrData, uploadResult) => ({
  type: 'expense',
  amount: aiAnalysis.amount || 0,
  description: aiAnalysis.merchant || 'Receipt Transaction',
  category: aiAnalysis.category || 'Other',
  date: aiAnalysis.date || new Date().toISOString().split('T')[0],
  paymentMethod: aiAnalysis.paymentMethod || 'unknown',
  location: {
    name: aiAnalysis.merchant,
    address: aiAnalysis.address
  },
  receipt: {
    public_id: uploadResult.public_id,
    url: uploadResult.url,
    originalText: ocrData.cleanedText,
    confidence: ocrData.confidence,
    extractedItems: aiAnalysis.items || []
  },
  metadata: {
    source: 'receipt_scan',
    processingStatus: 'processed',
    extractionConfidence: Math.min(ocrData.confidence, aiAnalysis.confidence || 70)
  },
  aiSuggestions: {
    suggestedCategory: aiAnalysis.category,
    confidence: aiAnalysis.confidence || 70,
    alternativeCategories: []
  }
});

const validateReceiptImage = (imageBuffer) => {
  const maxSize = 10 * 1024 * 1024;
  const minSize = 1024;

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

  const imageHeaders = {
    jpeg: [0xFF, 0xD8, 0xFF],
    png: [0x89, 0x50, 0x4E, 0x47],
    gif: [0x47, 0x49, 0x46],
    bmp: [0x42, 0x4D],
    webp: [0x52, 0x49, 0x46, 0x46]
  };

  let validFormat = false;
  for (const header of Object.values(imageHeaders)) {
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

module.exports = {
  processReceiptImage,
  scanReceiptComplete,
  validateReceiptImage,
  cleanReceiptText
};

