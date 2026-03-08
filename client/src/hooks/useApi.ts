import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import apiService, { 
  Transaction, 
  User, 
  ApiResponse,
  AuthResponse 
} from '../services/api';
import { getErrorMessage } from '../utils';

// Query Keys
export const QUERY_KEYS = {
  user: ['user'],
  transactions: ['transactions'],
  transaction: (id: string) => ['transaction', id],
  categories: ['categories'],
  analytics: {
    overview: (period?: string) => ['analytics', 'overview', period],
    expenseBreakdown: (params?: any) => ['analytics', 'expense-breakdown', params],
    trends: (params?: any) => ['analytics', 'trends', params],
    monthlySummary: (year?: number) => ['analytics', 'monthly-summary', year],
    financialHealth: (period?: string) => ['analytics', 'financial-health', period],
  },
  ai: {
    insights: (period?: string) => ['ai', 'insights', period],
  },
  userStats: ['user-stats'],
} as const;

// Auth Hooks
export const useLogin = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      apiService.login(email, password),
    onSuccess: (data: AuthResponse) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.data.user));
      queryClient.setQueryData(QUERY_KEYS.user, data.data.user);
      toast.success('Welcome back!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (userData: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    }) => apiService.register(userData),
    onSuccess: (data: AuthResponse) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.data.user));
      queryClient.setQueryData(QUERY_KEYS.user, data.data.user);
      toast.success('Account created successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => apiService.logout(),
    onSuccess: () => {
      queryClient.clear();
      toast.success('Logged out successfully');
    },
    onError: (error) => {
      // Still clear local data even if API call fails
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      queryClient.clear();
      toast.error(getErrorMessage(error));
    },
  });
};

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: (email: string) => apiService.forgotPassword(email),
    onSuccess: () => {
      toast.success('Password reset email sent!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useResetPassword = () => {
  return useMutation({
    mutationFn: ({ token, password }: { token: string; password: string }) =>
      apiService.resetPassword(token, password),
    onSuccess: () => {
      toast.success('Password reset successful!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useGoogleLogin = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (tokenId: string) => apiService.loginWithGoogle(tokenId),
    onSuccess: (data: AuthResponse) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.data.user));
      queryClient.setQueryData(QUERY_KEYS.user, data.data.user);
      toast.success('Welcome back!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

// User Hooks
export const useCurrentUser = () => {
  return useQuery({
    queryKey: QUERY_KEYS.user,
    queryFn: async () => {
      const response = await apiService.getCurrentUser();
      return response.data?.user;
    },
    initialData: () => {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: Partial<User>) => apiService.updateProfile(data),
    onSuccess: (response) => {
      queryClient.setQueryData(QUERY_KEYS.user, response.data?.user);
      localStorage.setItem('user', JSON.stringify(response.data?.user));
      toast.success('Profile updated successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useUploadProfilePhoto = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (file: File) => apiService.uploadProfilePhoto(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user });
      toast.success('Profile photo updated!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useDeleteProfilePhoto = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => apiService.deleteProfilePhoto(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user });
      toast.success('Profile photo removed!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useUpdatePreferences = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: { notifications?: any; dashboard?: any }) =>
      apiService.updatePreferences(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.user });
      toast.success('Preferences updated!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useUserStats = () => {
  return useQuery({
    queryKey: QUERY_KEYS.userStats,
    queryFn: async () => {
      const response = await apiService.getUserStats();
      return response.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Transaction Hooks
export const useTransactions = (params: {
  page?: number;
  limit?: number;
  type?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
} = {}) => {
  return useQuery({
    queryKey: [...QUERY_KEYS.transactions, params],
    queryFn: async () => {
      const response = await apiService.getTransactions(params);
      return response.data;
    },
    placeholderData: (previousData) => previousData,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const useTransaction = (id: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.transaction(id),
    queryFn: async () => {
      const response = await apiService.getTransaction(id);
      return response.data?.transaction;
    },
    enabled: !!id,
  });
};

export const useCreateTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: Partial<Transaction>) => apiService.createTransaction(data),
    onSuccess: () => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      // Invalidate all analytics queries (overview, breakdown, trends, health)
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transaction created successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useUpdateTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Transaction> }) =>
      apiService.updateTransaction(id, data),
    onSuccess: (_, variables) => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transaction(variables.id) });
      // Invalidate all analytics queries
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transaction updated successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useDeleteTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => apiService.deleteTransaction(id),
    onSuccess: () => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      // Invalidate all analytics queries
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transaction deleted successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useDuplicateTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => apiService.duplicateTransaction(id),
    onSuccess: () => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      // Invalidate all analytics queries
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transaction duplicated successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: QUERY_KEYS.categories,
    queryFn: async () => {
      const response = await apiService.getCategories();
      return response.data;
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};

// Analytics Hooks
export const useDashboardOverview = (period?: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.analytics.overview(period),
    queryFn: async () => {
      const response = await apiService.getDashboardOverview({ period });
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useExpenseBreakdown = (params: {
  startDate?: string;
  endDate?: string;
  currency?: string;
} = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.analytics.expenseBreakdown(params),
    queryFn: async () => {
      const response = await apiService.getExpenseBreakdown(params);
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useIncomeExpenseTrends = (params: {
  period?: string;
  duration?: number;
} = {}) => {
  return useQuery({
    queryKey: QUERY_KEYS.analytics.trends(params),
    queryFn: async () => {
      const response = await apiService.getIncomeExpenseTrends(params);
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useMonthlySummary = (year?: number) => {
  return useQuery({
    queryKey: QUERY_KEYS.analytics.monthlySummary(year),
    queryFn: async () => {
      const response = await apiService.getMonthlySummary({ year });
      return response.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useFinancialHealth = (period?: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.analytics.financialHealth(period),
    queryFn: async () => {
      const response = await apiService.getFinancialHealth({ period });
      return response.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

// AI Hooks
export const useCategorizeExpense = () => {
  return useMutation({
    mutationFn: (data: {
      description: string;
      merchant?: string;
      amount?: number;
    }) => apiService.categorizeExpense(data),
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useScanReceipt = () => {
  return useMutation({
    mutationFn: (imageData: string | File) => apiService.scanReceipt(imageData),
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useCreateTransactionFromReceipt = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: {
      receiptData: any;
      overrides?: Partial<Transaction>;
    }) => apiService.createTransactionFromReceipt(data),
    onSuccess: () => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      // Invalidate all analytics queries
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transaction created from receipt!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useChatWithAI = () => {
  return useMutation({
    mutationFn: (data: {
      question: string;
      includeFinancialData?: boolean;
    }) => apiService.chatWithAI(data),
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useFinancialInsights = (period?: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.ai.insights(period),
    queryFn: async () => {
      const response = await apiService.getFinancialInsights({ period });
      return response.data;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
  });
};

export const useBulkCategorizeTransactions = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: {
      transactionIds: string[];
      overrideExisting?: boolean;
    }) => apiService.bulkCategorizeTransactions(data),
    onSuccess: () => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      // Invalidate all analytics queries
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transactions categorized successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

// CSV Hooks
export const useExportTransactions = () => {
  return useMutation({
    mutationFn: (params: {
      startDate?: string;
      endDate?: string;
      category?: string;
      type?: string;
    } = {}) => apiService.exportTransactions(params),
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Transactions exported successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useImportTransactions = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (file: File) => apiService.importTransactions(file),
    onSuccess: () => {
      // Invalidate all transaction queries
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      // Invalidate all analytics queries
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      // Invalidate dashboard overview specifically
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.overview() });
      toast.success('Transactions imported successfully!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useValidateCSV = () => {
  return useMutation({
    mutationFn: (file: File) => apiService.validateCSV(file),
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export const useDownloadImportTemplate = () => {
  return useMutation({
    mutationFn: () => apiService.getImportTemplate(),
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transaction-import-template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Template downloaded!');
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};