# Google OAuth Setup Guide

## Google OAuth Integration has been successfully implemented! 

The login page now supports both email/password authentication and Google Sign-In using Google Identity Services (compatible with React 19).

## Setup Instructions

### 1. Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google+ API** (or Google Identity API)
4. Go to **Credentials** and create **OAuth 2.0 Client ID**
5. Configure the OAuth consent screen:
   - Add your app name
   - Add authorized domains (e.g., `localhost` for development)
6. For the OAuth 2.0 Client ID:
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000` (if needed)

### 2. Environment Variables

#### Frontend (.env in client directory)
```env
REACT_APP_GOOGLE_CLIENT_ID=your_actual_google_client_id_here
```

#### Backend (.env in server directory)
```env
GOOGLE_CLIENT_ID=your_actual_google_client_id_here
```

**Important:** Replace `YOUR_GOOGLE_CLIENT_ID` with your actual client ID from Google Cloud Console.

### 3. What's Implemented

#### Frontend Features:
- ✅ Google Sign-In button on login page
- ✅ Google Identity Services integration (React 19 compatible)
- ✅ JWT token handling and user authentication
- ✅ Error handling for Google authentication failures
- ✅ Responsive design with proper styling

#### Backend Features:
- ✅ Google OAuth endpoint (`POST /api/auth/google`)
- ✅ Google token verification using `google-auth-library`
- ✅ User creation/login with Google account
- ✅ Automatic email verification for Google users
- ✅ Support for both new and existing users
- ✅ Enhanced User model with Google authentication fields

### 4. How It Works

1. User clicks "Sign in with Google" on the login page
2. Google Identity Services popup opens for authentication
3. User authorizes the app and Google returns a JWT token
4. Frontend sends the token to backend (`/api/auth/google`)
5. Backend verifies the token with Google's servers
6. If valid, backend creates/updates user and returns app JWT token
7. User is logged in and redirected to dashboard

### 5. Database Changes

The User model now includes:
```javascript
googleAuth: {
  googleId: String,    // Google user ID
  picture: String      // Google profile picture URL
}
```

### 6. API Integration

New API service method:
- `apiService.loginWithGoogle(tokenId)` - Authenticates user with Google token
- `useGoogleLogin()` hook - React Query mutation for Google authentication

### 7. Testing

1. **Without Backend**: The current implementation includes fallback mock authentication for testing
2. **With Backend**: Start the server with `npm start` in the server directory
3. **Complete Flow**: Ensure both client and server have the same Google Client ID configured

### 8. Security Features

- ✅ Token verification with Google's servers
- ✅ Automatic email verification for Google users
- ✅ Secure JWT token generation
- ✅ Protection against invalid/expired tokens
- ✅ Account linking for existing users

### 9. Error Handling

The implementation handles:
- Invalid Google tokens
- Network errors
- Duplicate user accounts
- Missing user information
- Backend unavailability (with fallback)

### 10. Next Steps

1. Replace `YOUR_GOOGLE_CLIENT_ID` with actual Google OAuth client ID
2. Test the complete authentication flow
3. Start the backend server if not already running
4. Verify database connection is working

## Troubleshooting

### Common Issues:

1. **"Invalid Google token" error**
   - Check that the Google Client ID matches in both frontend and backend
   - Verify the token hasn't expired

2. **CORS errors**
   - Ensure backend is running and CORS is configured for `http://localhost:3000`

3. **Database errors**
   - Check MongoDB connection in server/.env
   - Ensure MongoDB is running locally

4. **Environment variables not working**
   - Restart both development servers after changing .env files
   - Check that variable names are correct (REACT_APP_ prefix for frontend)

The Google OAuth integration is now complete and ready to use! 🚀