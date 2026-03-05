# Credentials & Configuration Documentation

This document contains all credential information required to set up and run the Personal Finance Tracker application.

## 📋 Table of Contents
1. [Backend Environment Variables](#backend-environment-variables)
2. [Frontend Environment Variables](#frontend-environment-variables)
3. [API Keys & Service Credentials](#api-keys--service-credentials)
4. [Database Configuration](#database-configuration)
5. [Email Service Configuration](#email-service-configuration)
6. [Third-Party Service Setup](#third-party-service-setup)

---

## 🔐 Backend Environment Variables

**Location:** `server/.env` (create this file)

### Core Application Settings

| Variable | Description | Required | Default | Location |
|----------|-------------|----------|---------|----------|
| `NODE_ENV` | Application environment | Yes | `development` | `server/server.js:37` |
| `PORT` | Server port number | No | `5000` | `server/server.js:108` |
| `CLIENT_URL` | Frontend application URL | Yes | `http://localhost:3000` | `server/server.js:67`, `server/controllers/auth.js:42, 304, 430` |

### Authentication & Security

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `JWT_SECRET` | Secret key for JWT token signing | **Yes** | `server/middleware/auth.js:23, 138`, `server/models/User.js:174` |
| `JWT_EXPIRE` | JWT token expiration time | No | `server/models/User.js:176` (default: `30d`) |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in milliseconds | No | `server/server.js:48` (default: `900000` - 15 minutes) |
| `RATE_LIMIT_MAX` | Maximum requests per window | No | `server/server.js:49` (default: `100`) |

---

## 🗄️ Database Configuration

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `MONGODB_URI` | MongoDB connection string | **Yes** | `server/config/database.js:5` |

**Example:**
```
MONGODB_URI=mongodb://localhost:27017/finance-tracker
# OR for MongoDB Atlas:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/finance-tracker?retryWrites=true&w=majority
```

---

## ☁️ Cloudinary Configuration

**Service:** Image upload and storage service  
**Documentation:** https://cloudinary.com/documentation

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | **Yes** | `server/config/cloudinary.js:5` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | **Yes** | `server/config/cloudinary.js:6` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | **Yes** | `server/config/cloudinary.js:7` |

**Setup Instructions:**
1. Sign up at https://cloudinary.com/
2. Navigate to Dashboard
3. Copy your Cloud Name, API Key, and API Secret
4. Add to `server/.env`

**Used For:**
- Profile photo uploads (`server/config/cloudinary.js:11-36`)
- Receipt image storage (`server/config/cloudinary.js:50-76`)
- Image transformations and optimizations

---

## 🤖 OpenAI API Configuration

**Service:** OpenAI GPT for AI features  
**Documentation:** https://platform.openai.com/docs

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `OPENAI_API_KEY` | OpenAI API key | **Yes** | `server/server/services/openaiService.js:7` |

**Setup Instructions:**
1. Sign up at https://platform.openai.com/
2. Navigate to API Keys section
3. Create a new API key
4. Add to `server/.env`

**Used For:**
- Expense categorization (`server/server/services/openaiService.js:41-135`)
- Financial chatbot (`server/server/services/openaiService.js:143-225`)
- Receipt text analysis (`server/server/services/openaiService.js:232-319`)

**Model Used:** `gpt-3.5-turbo` (see `server/server/services/openaiService.js:80, 178, 274`)

---

## 🔐 Google OAuth Configuration

**Service:** Google Identity Services for authentication  
**Documentation:** https://developers.google.com/identity

### Backend Configuration

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID | **Yes** | `server/controllers/auth.js:9, 161` |

### Frontend Configuration

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `REACT_APP_GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID (same as backend) | **Yes** | `client/src/hooks/useGoogleAuth.ts:92` |

**Setup Instructions:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **Google+ API** (or Google Identity API)
4. Go to **Credentials** → Create **OAuth 2.0 Client ID**
5. Application type: **Web application**
6. Authorized JavaScript origins: `http://localhost:3000`
7. Authorized redirect URIs: `http://localhost:3000`
8. Copy the Client ID and add to both:
   - `server/.env` as `GOOGLE_CLIENT_ID`
   - `client/.env` as `REACT_APP_GOOGLE_CLIENT_ID`

**Detailed Setup Guide:** See `client/GOOGLE_OAUTH_SETUP.md`

---

## 📧 Email Service Configuration

**Service:** SMTP email service (e.g., Gmail, SendGrid, Mailgun)  
**Used For:** Email verification, password reset emails

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `SMTP_HOST` | SMTP server hostname | **Yes** | `server/utils/sendEmail.js:6` |
| `SMTP_PORT` | SMTP server port | No | `server/utils/sendEmail.js:7` (default: `587`) |
| `SMTP_USER` | SMTP username/email | **Yes** | `server/utils/sendEmail.js:10` |
| `SMTP_PASS` | SMTP password/app password | **Yes** | `server/utils/sendEmail.js:11` |
| `FROM_EMAIL` | Sender email address | **Yes** | `server/utils/sendEmail.js:19` |
| `FROM_NAME` | Sender display name | **Yes** | `server/utils/sendEmail.js:19` |

**Gmail Setup Example:**
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password  # Generate App Password from Google Account settings
FROM_EMAIL=your-email@gmail.com
FROM_NAME=Finance Tracker
```

**Used For:**
- Email verification (`server/controllers/auth.js:55-76, 439-460`)
- Password reset (`server/controllers/auth.js:318-339`)

---

## 💳 Stripe Configuration

**Service:** Payment processing for subscriptions  
**Documentation:** https://stripe.com/docs  
**Status:** Placeholder implementation (not fully integrated yet)

### Backend Configuration

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `STRIPE_SECRET_KEY` | Stripe secret key | For subscriptions | `server/controllers/webhooks.js` (not yet implemented) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | For webhooks | `server/server.js:92-95` (webhook endpoint exists) |

**Note:** Stripe integration is mentioned in `server/models/User.js:70-79` for subscription management but not fully implemented yet.

### Frontend Configuration

| Variable | Description | Required | Location |
|----------|-------------|----------|----------|
| `REACT_APP_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | For subscriptions | Not currently used in codebase |

**Setup Instructions (when implementing):**
1. Sign up at https://stripe.com/
2. Get API keys from Dashboard
3. Add secret key to `server/.env`
4. Add publishable key to `client/.env`

---

## 🌐 Frontend Environment Variables

**Location:** `client/.env` (create this file)

| Variable | Description | Required | Default | Location |
|----------|-------------|----------|---------|----------|
| `REACT_APP_API_URL` | Backend API base URL | No | `http://localhost:5000/api` | `client/src/services/api.ts:86` |
| `REACT_APP_GOOGLE_CLIENT_ID` | Google OAuth Client ID | **Yes** | None | `client/src/hooks/useGoogleAuth.ts:92` |

---

## 📝 Complete `.env` File Templates

### Backend `.env` (`server/.env`)

```env
# Core Settings
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/finance-tracker

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key_min_32_characters_long
JWT_EXPIRE=30d

# Rate Limiting (Optional)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# OpenAI
OPENAI_API_KEY=sk-your_openai_api_key_here

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com

# Email Service (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
FROM_EMAIL=your_email@gmail.com
FROM_NAME=Finance Tracker

# Stripe (Optional - for future subscription features)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

### Frontend `.env` (`client/.env`)

```env
# API Configuration
REACT_APP_API_URL=http://localhost:5000/api

# Google OAuth
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com

# Stripe (Optional - for future subscription features)
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
```

---

## 🔒 Security Notes

1. **Never commit `.env` files to version control**
   - Add `.env` to `.gitignore`
   - Use `.env.example` for templates (if needed)

2. **JWT_SECRET:**
   - Use a strong, random string (minimum 32 characters)
   - Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

3. **API Keys:**
   - Use environment-specific keys (development vs production)
   - Rotate keys regularly
   - Restrict API keys to necessary permissions only

4. **Database URI:**
   - Use strong passwords for MongoDB
   - Enable authentication in production
   - Use connection string with SSL in production

---

## ✅ Quick Setup Checklist

- [ ] Create `server/.env` file
- [ ] Create `client/.env` file
- [ ] Set up MongoDB database
- [ ] Get Cloudinary credentials
- [ ] Get OpenAI API key
- [ ] Set up Google OAuth (if using Google Sign-In)
- [ ] Configure SMTP email service
- [ ] Set JWT_SECRET (generate strong secret)
- [ ] Test all credentials

---

## 📚 Additional Resources

- **Google OAuth Setup Guide:** `client/GOOGLE_OAUTH_SETUP.md`
- **Project Status:** `client/PROJECT_STATUS.md`
- **Implementation Summary:** `IMPLEMENTATION_SUMMARY.md`

---

## 🆘 Troubleshooting

### Common Issues:

1. **"MongoDB connection failed"**
   - Check `MONGODB_URI` is correct
   - Ensure MongoDB is running
   - Verify network connectivity

2. **"OpenAI API key not configured"**
   - Check `OPENAI_API_KEY` in `server/.env`
   - Verify key is valid and has credits
   - See `server/server/services/openaiService.js:43-44, 145-146, 234-235`

3. **"Invalid Google token"**
   - Verify `GOOGLE_CLIENT_ID` matches in both frontend and backend
   - Check Google Cloud Console configuration
   - Ensure authorized origins include your domain

4. **"Email could not be sent"**
   - Verify SMTP credentials
   - Check firewall/network restrictions
   - For Gmail: Use App Password, not regular password

---

**Last Updated:** Based on codebase analysis  
**Version:** 1.0

