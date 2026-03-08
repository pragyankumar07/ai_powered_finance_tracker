import axios, { AxiosInstance, AxiosResponse } from 'axios';
import toast from 'react-hot-toast';

// Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  fallback?: any;
}

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhoto?: {
    url: string;
    public_id: string;
  };
  currency: string;
  subscription: {
    plan: 'free' | 'monthly' | 'yearly';
    status: string;
  };
  preferences: {
    notifications: {
      email: boolean;
      monthlyReports: boolean;
      budgetAlerts: boolean;
    };
    dashboard: {
      defaultView: string;
      chartType: string;
    };
  };
  isEmailVerified: boolean;
}

export interface Transaction {
  _id: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  currency: string;
  category: string;
  subcategory?: string;
  description: string;
  date: string;
  paymentMethod: string;
  location?: {
    name: string;
    address?: string;
  };
  tags: string[];
  notes?: string;
  receipt?: {
    url: string;
    public_id: string;
    originalText?: string;
    confidence?: number;
  };
  status: 'pending' | 'completed' | 'cancelled';
  aiSuggestions?: {
    suggestedCategory: string;
    confidence: number;
    reasoning: string;
    alternativeCategories: string[];
  };
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  data: {
    user: User;
  };
}

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }

        const message = error.response?.data?.error || error.message || 'An error occurred';
        
        // Don't show toast for certain endpoints
        const skipToastPaths = ['/auth/login', '/auth/register'];
        const shouldShowToast = !skipToastPaths.some(path => 
          error.config?.url?.includes(path)
        );

        if (shouldShowToast) {
          toast.error(message);
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth APIs
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.api.post('/auth/login', { email, password });
    return response.data;
  }

  async register(userData: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> {
    const response = await this.api.post('/auth/register', userData);
    return response.data;
  }

  async logout(): Promise<void> {
    await this.api.get('/auth/logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async getCurrentUser(): Promise<ApiResponse<{ user: User }>> {
    const response = await this.api.get('/auth/me');
    return response.data;
  }

  async forgotPassword(email: string): Promise<ApiResponse> {
    const response = await this.api.post('/auth/forgotpassword', { email });
    return response.data;
  }

  async resetPassword(token: string, password: string): Promise<ApiResponse> {
    const response = await this.api.put(`/auth/resetpassword/${token}`, { password });
    return response.data;
  }

  async loginWithGoogle(tokenId: string): Promise<AuthResponse> {
    const response = await this.api.post('/auth/google', { tokenId });
    return response.data;
  }

  // Transaction APIs
  async getTransactions(params: {
    page?: number;
    limit?: number;
    type?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  } = {}): Promise<ApiResponse<{ transactions: Transaction[]; total: number; pages: number }>> {
    const response = await this.api.get('/transactions', { params });
    return response.data;
  }

  async getTransaction(id: string): Promise<ApiResponse<{ transaction: Transaction }>> {
    const response = await this.api.get(`/transactions/${id}`);
    return response.data;
  }

  async createTransaction(data: Partial<Transaction>): Promise<ApiResponse<{ transaction: Transaction }>> {
    const response = await this.api.post('/transactions', data);
    return response.data;
  }

  async updateTransaction(id: string, data: Partial<Transaction>): Promise<ApiResponse<{ transaction: Transaction }>> {
    const response = await this.api.put(`/transactions/${id}`, data);
    return response.data;
  }

  async deleteTransaction(id: string): Promise<ApiResponse> {
    const response = await this.api.delete(`/transactions/${id}`);
    return response.data;
  }

  async duplicateTransaction(id: string): Promise<ApiResponse<{ transaction: Transaction }>> {
    const response = await this.api.post(`/transactions/${id}/duplicate`);
    return response.data;
  }

  async getCategories(): Promise<ApiResponse<{ categories: string[]; categoryStats: any[] }>> {
    const response = await this.api.get('/transactions/categories');
    return response.data;
  }

  // Analytics APIs
  async getDashboardOverview(params: { period?: string } = {}): Promise<ApiResponse> {
    const response = await this.api.get('/analytics/overview', { params });
    return response.data;
  }

  async getExpenseBreakdown(params: {
    startDate?: string;
    endDate?: string;
    currency?: string;
  } = {}): Promise<ApiResponse> {
    const response = await this.api.get('/analytics/expense-breakdown', { params });
    return response.data;
  }

  async getIncomeExpenseTrends(params: {
    period?: string;
    duration?: number;
  } = {}): Promise<ApiResponse> {
    const response = await this.api.get('/analytics/trends', { params });
    return response.data;
  }

  async getMonthlySummary(params: { year?: number } = {}): Promise<ApiResponse> {
    const response = await this.api.get('/analytics/monthly-summary', { params });
    return response.data;
  }

  async getFinancialHealth(params: { period?: string } = {}): Promise<ApiResponse> {
    const response = await this.api.get('/analytics/financial-health', { params });
    return response.data;
  }

  // AI APIs
  async categorizeExpense(data: {
    description: string;
    merchant?: string;
    amount?: number;
  }): Promise<ApiResponse> {
    const response = await this.api.post('/ai/categorize', data);
    return response.data;
  }

  async scanReceipt(imageData: string | File): Promise<ApiResponse> {
    const formData = new FormData();
    
    if (typeof imageData === 'string') {
      formData.append('receiptImage', imageData);
    } else {
      formData.append('receipt', imageData);
    }

    const response = await this.api.post('/ai/scan-receipt', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async createTransactionFromReceipt(data: {
    receiptData: any;
    overrides?: Partial<Transaction>;
  }): Promise<ApiResponse<{ transaction: Transaction }>> {
    const response = await this.api.post('/ai/create-from-receipt', data);
    return response.data;
  }

  async chatWithAI(data: {
    question: string;
    includeFinancialData?: boolean;
  }): Promise<ApiResponse> {
    const response = await this.api.post('/ai/chat', data);
    return response.data;
  }

  async getFinancialInsights(params: { period?: string } = {}): Promise<ApiResponse> {
    const response = await this.api.get('/ai/insights', { params });
    return response.data;
  }

  async bulkCategorizeTransactions(data: {
    transactionIds: string[];
    overrideExisting?: boolean;
  }): Promise<ApiResponse> {
    const response = await this.api.post('/ai/bulk-categorize', data);
    return response.data;
  }

  // CSV APIs
  async exportTransactions(params: {
    startDate?: string;
    endDate?: string;
    category?: string;
    type?: string;
  } = {}): Promise<Blob> {
    const response = await this.api.get('/transactions/export', {
      params,
      responseType: 'blob',
    });
    return response.data;
  }

  async importTransactions(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await this.api.post('/transactions/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async getImportTemplate(): Promise<Blob> {
    const response = await this.api.get('/transactions/import/template', {
      responseType: 'blob',
    });
    return response.data;
  }

  async validateCSV(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await this.api.post('/transactions/import/validate', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // User Profile APIs
  async updateProfile(data: Partial<User>): Promise<ApiResponse<{ user: User }>> {
    const response = await this.api.put('/users/profile', data);
    return response.data;
  }

  async uploadProfilePhoto(file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('profilePhoto', file);

    const response = await this.api.post('/users/profile-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async deleteProfilePhoto(): Promise<ApiResponse> {
    const response = await this.api.delete('/users/profile-photo');
    return response.data;
  }

  async updatePreferences(data: {
    notifications?: any;
    dashboard?: any;
  }): Promise<ApiResponse> {
    const response = await this.api.put('/users/preferences', data);
    return response.data;
  }

  async getUserStats(): Promise<ApiResponse> {
    const response = await this.api.get('/users/stats');
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;