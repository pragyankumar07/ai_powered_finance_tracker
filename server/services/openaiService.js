const OpenAI = require('openai');

let openaiClient = null;

const getOpenAIClient = () => {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  return openaiClient;
};

const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Utilities',
  'Healthcare',
  'Education',
  'Travel',
  'Insurance',
  'Banking & Finance',
  'Home & Garden',
  'Professional Services',
  'Gifts & Donations',
  'Personal Care',
  'Sports & Fitness',
  'Technology',
  'Groceries',
  'Gas & Fuel',
  'Rent & Mortgage',
  'Other'
];

const categorizeExpense = async (description, merchant = '', amount = 0) => {
  try {
    const openai = getOpenAIClient();

    const prompt = `
You are a financial categorization AI. Analyze the following transaction and categorize it into one of the predefined categories.

Transaction Details:
- Description: "${description}"
- Merchant: "${merchant}"
- Amount: $${amount}

Available Categories:
${EXPENSE_CATEGORIES.join(', ')}

Please respond with a JSON object containing:
1. "category" - The most appropriate category from the list
2. "confidence" - A confidence score from 0-100
3. "reasoning" - Brief explanation for the categorization
4. "alternatives" - Array of 2-3 alternative categories if applicable

Be precise and consider:
- Common spending patterns
- Merchant type and industry
- Transaction description keywords
- Amount reasonableness for category

Response format:
{
  "category": "Food & Dining",
  "confidence": 95,
  "reasoning": "Restaurant transaction based on merchant name and typical dining amount",
  "alternatives": ["Entertainment", "Travel"]
}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a financial categorization expert. Always respond with valid JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 300,
      temperature: 0.3
    });

    const result = JSON.parse(response.choices[0].message.content);

    if (!EXPENSE_CATEGORIES.includes(result.category)) {
      result.category = 'Other';
      result.confidence = Math.max(result.confidence - 20, 30);
    }

    return {
      success: true,
      data: {
        suggestedCategory: result.category,
        confidence: result.confidence,
        reasoning: result.reasoning,
        alternatives: result.alternatives || [],
        originalInput: {
          description,
          merchant,
          amount
        }
      }
    };
  } catch (error) {
    console.error('OpenAI categorization error:', error);

    const fallbackCategory = getFallbackCategory(description, merchant);

    return {
      success: false,
      error: error.message,
      fallback: {
        suggestedCategory: fallbackCategory,
        confidence: 60,
        reasoning: 'Fallback rule-based categorization due to AI service unavailable',
        alternatives: []
      }
    };
  }
};

const financialChatbot = async (question, userFinancialData = {}) => {
  try {
    const openai = getOpenAIClient();

    const financialContext = `
User's Financial Summary:
- Monthly Income: $${userFinancialData.monthlyIncome || 'N/A'}
- Monthly Expenses: $${userFinancialData.monthlyExpenses || 'N/A'}
- Top Spending Categories: ${userFinancialData.topCategories?.join(', ') || 'N/A'}
- Savings Rate: ${userFinancialData.savingsRate || 'N/A'}%
- Account Balance: $${userFinancialData.accountBalance || 'N/A'}
- Recent Transactions: ${userFinancialData.recentTransactions || 0}

Based on this financial data, please answer the user's question with personalized insights and actionable advice.
`;

    const systemPrompt = `
You are an AI financial advisor chatbot for a personal finance tracking app. You help users understand their spending patterns, provide budgeting advice, and answer financial questions.

Guidelines:
1. Be helpful, friendly, and professional
2. Provide specific, actionable advice when possible
3. Use the user's actual financial data when available
4. Suggest practical next steps
5. Keep responses concise but informative
6. Always encourage good financial habits
7. If you don't have enough data, ask clarifying questions
8. Never provide investment advice or make guarantees about financial outcomes

${financialContext}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: question
        }
      ],
      max_tokens: 500,
      temperature: 0.7
    });

    const aiResponse = response.choices[0].message.content;
    const followUpSuggestions = generateFollowUpSuggestions(question, userFinancialData);

    return {
      success: true,
      data: {
        response: aiResponse,
        followUpSuggestions,
        timestamp: new Date().toISOString(),
        tokensUsed: response.usage?.total_tokens || 0
      }
    };
  } catch (error) {
    console.error('Financial chatbot error:', error);

    return {
      success: false,
      error: error.message,
      fallback: {
        response: "I'm having trouble processing your request right now. Please try asking a simpler question about your spending patterns or budgeting goals.",
        followUpSuggestions: [
          'What were my top spending categories last month?',
          'How can I reduce my expenses?',
          "What's my current savings rate?"
        ]
      }
    };
  }
};

const analyzeReceiptText = async (receiptText) => {
  try {
    const openai = getOpenAIClient();

    const prompt = `
Analyze the following receipt text and extract key transaction information:

Receipt Text:
"${receiptText}"

Please extract and return a JSON object with:
1. "merchant" - Business name
2. "amount" - Total amount paid
3. "date" - Transaction date (YYYY-MM-DD format)
4. "items" - Array of purchased items with prices
5. "category" - Suggested expense category
6. "paymentMethod" - Payment method used (if mentioned)
7. "address" - Merchant address (if available)
8. "confidence" - Confidence in extraction accuracy (0-100)

If information is not clearly available, use null for that field.

Response format:
{
  "merchant": "Coffee Shop Name",
  "amount": 15.75,
  "date": "2023-10-08",
  "items": [
    {"name": "Latte", "price": 5.50},
    {"name": "Sandwich", "price": 8.25},
    {"name": "Tax", "price": 2.00}
  ],
  "category": "Food & Dining",
  "paymentMethod": "Credit Card",
  "address": "123 Main St, City, State",
  "confidence": 85
}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a receipt analysis AI. Always respond with valid JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 600,
      temperature: 0.2
    });

    const result = JSON.parse(response.choices[0].message.content);

    return {
      success: true,
      data: {
        ...result,
        originalText: receiptText,
        extractedAt: new Date().toISOString()
      }
    };
  } catch (error) {
    console.error('Receipt analysis error:', error);

    return {
      success: false,
      error: error.message,
      fallback: {
        merchant: null,
        amount: null,
        date: new Date().toISOString().split('T')[0],
        items: [],
        category: 'Other',
        paymentMethod: null,
        address: null,
        confidence: 0,
        originalText: receiptText
      }
    };
  }
};

const getFallbackCategory = (description, merchant) => {
  const text = `${description} ${merchant}`.toLowerCase();

  const categoryRules = {
    'Food & Dining': ['restaurant', 'cafe', 'food', 'pizza', 'burger', 'starbucks', 'mcdonald', 'dinner', 'lunch'],
    'Transportation': ['gas', 'fuel', 'uber', 'lyft', 'taxi', 'bus', 'train', 'parking', 'metro'],
    'Shopping': ['amazon', 'walmart', 'target', 'store', 'mall', 'shopping', 'retail'],
    'Utilities': ['electric', 'water', 'internet', 'phone', 'cable', 'utility', 'bill'],
    'Healthcare': ['hospital', 'doctor', 'pharmacy', 'medical', 'dental', 'clinic'],
    'Entertainment': ['movie', 'theater', 'netflix', 'spotify', 'game', 'concert']
  };

  for (const [category, keywords] of Object.entries(categoryRules)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      return category;
    }
  }

  return 'Other';
};

const generateFollowUpSuggestions = (question, userFinancialData) => {
  const suggestions = [
    'What were my biggest expenses last month?',
    'How can I improve my savings rate?',
    'Show me my spending trends',
    "What's my financial health score?",
    'Help me set a budget for dining out'
  ];

  if (userFinancialData.savingsRate && userFinancialData.savingsRate < 10) {
    suggestions.unshift('How can I save more money?');
  }

  if (userFinancialData.topCategories && userFinancialData.topCategories.length > 0) {
    suggestions.push(`How much did I spend on ${userFinancialData.topCategories[0]} this month?`);
  }

  return suggestions.slice(0, 4);
};

module.exports = {
  categorizeExpense,
  financialChatbot,
  analyzeReceiptText,
  EXPENSE_CATEGORIES
};

