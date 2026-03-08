import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { User } from '../services/api';

interface GoogleAuthConfig {
  onSuccess?: (user: any) => void;
  onError?: (error: string) => void;
  autoRedirect?: boolean;
  redirectPath?: string;
}

export const useGoogleAuth = (config: GoogleAuthConfig = {}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    onSuccess,
    onError,
    autoRedirect = true,
    redirectPath = '/dashboard'
  } = config;

  const handleGoogleCredentialResponse = async (response: any) => {
    setIsLoading(true);
    setError(null);

    try {
      const tokenId = response.credential;
      
      // TODO: Replace this with actual backend integration
      // const backendResponse = await fetch('/api/auth/google', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ tokenId })
      // });
      // const userData = await backendResponse.json();
      
      // For now, decode the JWT token to get user info
      const payload = JSON.parse(atob(tokenId.split('.')[1]));
      const firstName = payload.given_name || payload.name?.split(' ')[0] || 'User';
      const lastName =
        payload.family_name || payload.name?.split(' ').slice(1).join(' ') || 'User';
      const mockUser: User = {
        _id: payload.sub,
        email: payload.email,
        firstName,
        lastName,
        currency: 'USD',
        subscription: {
          plan: 'free',
          status: 'active',
        },
        preferences: {
          notifications: {
            email: true,
            monthlyReports: true,
            budgetAlerts: true,
          },
          dashboard: {
            defaultView: 'overview',
            chartType: 'line',
          },
        },
        isEmailVerified: true,
        profilePhoto: payload.picture
          ? {
              url: payload.picture,
              public_id: '',
            }
          : undefined,
      };
      
      // Login with mock data
      login('mock-google-token', mockUser);
      
      // Call success callback
      if (onSuccess) {
        onSuccess(mockUser);
      }
      
      // Auto redirect if enabled
      if (autoRedirect) {
        navigate(redirectPath);
      }
      
    } catch (err) {
      const errorMessage = 'Google sign-in failed. Please try again.';
      setError(errorMessage);
      
      if (onError) {
        onError(errorMessage);
      }
      
      console.error('Google login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const initializeGoogleSignIn = (buttonId: string) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID',
          callback: handleGoogleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        
        const googleButton = document.getElementById(buttonId);
        if (googleButton) {
          window.google.accounts.id.renderButton(
            googleButton,
            { 
              theme: 'outline', 
              size: 'large',
              width: '100%',
              text: 'signin_with',
              shape: 'rectangular'
            }
          );
        }
      }
    };

    return () => {
      const existingScript = document.querySelector('script[src=\"https://accounts.google.com/gsi/client\"]');
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  };

  const signOut = () => {
    if (window.google) {
      window.google.accounts.id.disableAutoSelect();
    }
  };

  return {
    isLoading,
    error,
    initializeGoogleSignIn,
    signOut,
    clearError: () => setError(null)
  };
};