# AI-Powered Personal Finance Tracker

A comprehensive MERN stack application for personal finance management with AI-powered features and automation.

## Features

### 🔐 Authentication & Security
- JWT-based authentication with email/password
- Secure profile management
- Encrypted passwords and secure API endpoints
- CORS protection

### 💰 Financial Management
- Complete transaction management (CRUD operations)
- Income, expense, and budget tracking
- Search, filter, and pagination for large datasets
- CSV import/export functionality

### 📊 Analytics & Insights
- Interactive dashboard with charts
- Expense breakdown pie charts
- Income vs expense line charts
- Monthly summaries using MongoDB aggregation

### 🤖 AI-Powered Features
- OCR-based receipt scanning (Tesseract.js/Google Vision API)
- Automatic expense categorization (OpenAI/Hugging Face)
- AI chatbot assistant for financial queries (LangChain + OpenAI)

### ⚡ Automation
- Recurring transactions (Node Cron)
- Auto-generated monthly reports
- Email notifications with PDFs (Nodemailer)

### 💎 Premium Features
- Stripe-powered subscription system
- Free, monthly, and yearly plans
- Free trial and plan switching

### 🎨 User Experience
- Responsive design
- Profile photo uploads (Cloudinary)
- User-friendly dashboard
- Mobile-optimized interface

## Tech Stack

### Backend
- Node.js & Express.js
- MongoDB with Mongoose
- JWT for authentication
- Cloudinary for file uploads
- Stripe for payments
- OpenAI API for AI features
- Node Cron for automation
- Nodemailer for emails

### Frontend
- React.js with modern hooks
- React Router for navigation
- Axios for API calls
- Chart.js for analytics
- Tailwind CSS for styling

### AI & Automation
- Tesseract.js / Google Vision API (OCR)
- OpenAI / Hugging Face (NLP)
- LangChain for AI chatbot
- Node Cron for scheduling

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Personal-Finance-Tracker
```

2. Install server dependencies:
```bash
cd server
npm install
```

3. Install client dependencies:
```bash
cd ../client
npm install
```

4. Set up environment variables:
   - Create `.env` files in both client and server directories
   - Add required environment variables (see .env.example files)

5. Start the development servers:

Backend:
```bash
cd server
npm run dev
```

Frontend:
```bash
cd client
npm start
```

The application will be available at `http://localhost:3000`

## Environment Variables

### Server (.env)
```
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/finance-tracker
JWT_SECRET=your_jwt_secret
JWT_EXPIRE=30d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email
SMTP_PASS=your_app_password
```

### Client (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

## API Documentation

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Transactions
- `GET /api/transactions` - Get transactions with filters
- `POST /api/transactions` - Create transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction

### Analytics
- `GET /api/analytics/summary` - Get financial summary
- `GET /api/analytics/expenses` - Get expense breakdown
- `GET /api/analytics/trends` - Get spending trends

### AI Features
- `POST /api/ai/categorize` - Categorize expense
- `POST /api/ai/scan-receipt` - OCR receipt scanning
- `POST /api/ai/chat` - AI chatbot queries

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support or questions, please open an issue or contact [your-email].