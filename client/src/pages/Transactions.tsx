import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  useTransactions,
  useDeleteTransaction,
  useDuplicateTransaction,
  useExportTransactions,
  useCategories,
  useCreateTransaction,
  useUpdateTransaction,
} from '../hooks/useApi';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate, getTransactionTypeColor, getCategoryColor, getStatusColor, debounce } from '../utils';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { Transaction } from '../services/api';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  EllipsisVerticalIcon,
  PencilIcon,
  TrashIcon,
  DocumentDuplicateIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';

const TRANSACTION_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' },
];

const TRANSACTION_FORM_TYPES = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'transfer', label: 'Transfer' },
];

const TRANSACTION_STATUS_OPTIONS = [
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank Transfer' },
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'upi', label: 'UPI / Digital Wallet' },
  { value: 'other', label: 'Other' },
];

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'INR', label: 'INR — Indian Rupee' },
  { value: 'CAD', label: 'CAD — Canadian Dollar' },
  { value: 'AUD', label: 'AUD — Australian Dollar' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
  { value: 'CNY', label: 'CNY — Chinese Yuan' },
  { value: 'SGD', label: 'SGD — Singapore Dollar' },
  { value: 'ZAR', label: 'ZAR — South African Rand' },
];

type ModalMode = 'view' | 'form';

const TYPE_BADGE_CLASSES: Record<string, string> = {
  income: 'bg-green-100 text-green-800',
  expense: 'bg-red-100 text-red-800',
  transfer: 'bg-blue-100 text-blue-800',
};

const Transactions: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    type: searchParams.get('type') || '',
    category: searchParams.get('category') || '',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
  });
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTransactions, setSelectedTransactions] = useState<string[]>([]);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [modalMode, setModalMode] = useState<ModalMode>('form');
  
  // Debounced search
  const debouncedSearch = debounce((value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set('search', value);
    } else {
      newParams.delete('search');
    }
    setSearchParams(newParams);
    setPage(1);
  }, 300);
  
  const { data: transactionsData, isLoading, error } = useTransactions({
    page,
    limit: 20,
    ...filters,
  });
  
  const { data: categoriesData } = useCategories();
  const deleteTransactionMutation = useDeleteTransaction();
  const duplicateTransactionMutation = useDuplicateTransaction();
  const exportTransactionsMutation = useExportTransactions();

  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...(categoriesData?.categories || []).map((cat: string) => ({
      value: cat,
      label: cat,
    })),
  ];

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
    setPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFilters(prev => ({ ...prev, search: value }));
    debouncedSearch(value);
  };

  const handleSelectTransaction = (id: string) => {
    setSelectedTransactions(prev => 
      prev.includes(id) 
        ? prev.filter(tid => tid !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedTransactions.length === transactionsData?.transactions?.length) {
      setSelectedTransactions([]);
    } else {
      setSelectedTransactions(transactionsData?.transactions?.map((t: any) => t._id) || []);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await deleteTransactionMutation.mutateAsync(id);
      } catch (error) {
        // Error handled by mutation
      }
    }
  };

  const handleDuplicateTransaction = async (id: string) => {
    try {
      await duplicateTransactionMutation.mutateAsync(id);
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleExportTransactions = async () => {
    try {
      await exportTransactionsMutation.mutateAsync(filters);
    } catch (error) {
      // Error handled by mutation
    }
  };

  const closeModal = () => {
    setShowTransactionModal(false);
    setSelectedTransaction(null);
    setModalMode('form');
  };

  const handleAddTransaction = () => {
    setSelectedTransaction(null);
    setModalMode('form');
    setShowTransactionModal(true);
  };

  const handleEditTransaction = (transaction: any) => {
    setSelectedTransaction(transaction);
    setModalMode('form');
    setShowTransactionModal(true);
  };

  const handleViewTransaction = (transaction: any) => {
    setSelectedTransaction(transaction);
    setModalMode('view');
    setShowTransactionModal(true);
  };

  const handleTransactionFormSuccess = () => {
    closeModal();
  };

  const clearFilters = () => {
    const clearedFilters = {
      search: '',
      type: '',
      category: '',
      startDate: '',
      endDate: '',
    };
    setFilters(clearedFilters);
    setSearchParams({});
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(value => value !== '');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="mt-2 text-gray-600">
            Manage your income, expenses, and transfers
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <Button
            variant="outline"
            onClick={handleExportTransactions}
            leftIcon={<ArrowDownTrayIcon className="h-4 w-4" />}
            isLoading={exportTransactionsMutation.isPending}
          >
            Export
          </Button>
          <Button
            onClick={() => {
              handleAddTransaction();
            }}
            leftIcon={<PlusIcon className="h-4 w-4" />}
          >
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="p-4 space-y-4">
          {/* Search and Filter Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1 max-w-md">
              <Input
                placeholder="Search transactions..."
                value={filters.search}
                onChange={handleSearchChange}
                leftIcon={<MagnifyingGlassIcon className="h-5 w-5" />}
              />
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                leftIcon={<FunnelIcon className="h-4 w-4" />}
              >
                Filters
                {hasActiveFilters && (
                  <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-primary-700 bg-primary-100 rounded-full">
                    {Object.values(filters).filter(v => v !== '').length}
                  </span>
                )}
              </Button>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  onClick={clearFilters}
                  className="text-sm"
                >
                  Clear all
                </Button>
              )}
            </div>
          </div>

          {/* Expandable Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
              <Select
                placeholder="Select type"
                options={TRANSACTION_TYPES}
                value={filters.type}
                onChange={(value) => handleFilterChange('type', value)}
              />
              <Select
                placeholder="Select category"
                options={categoryOptions}
                value={filters.category}
                onChange={(value) => handleFilterChange('category', value)}
              />
              <Input
                type="date"
                placeholder="Start date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
              />
              <Input
                type="date"
                placeholder="End date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
              />
            </div>
          )}
        </div>
      </Card>

      {/* Transactions List */}
      <Card padding="none">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600 font-medium mb-2">Error loading transactions</p>
            <p className="text-sm text-gray-500">
              {error instanceof Error ? error.message : 'Please try refreshing the page'}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => window.location.reload()}
            >
              Refresh Page
            </Button>
          </div>
        ) : !transactionsData?.transactions?.length ? (
          <div className="text-center py-12">
            <div className="mx-auto w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              <PlusIcon className="h-6 w-6 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No transactions found
            </h3>
            <p className="text-gray-500 mb-6">
              {hasActiveFilters 
                ? 'Try adjusting your filters or search terms'
                : 'Get started by adding your first transaction'
              }
            </p>
            <Button
              onClick={() => {
                setSelectedTransaction(null);
                setShowTransactionModal(true);
              }}
            >
              Add Transaction
            </Button>
          </div>
        ) : (
          <>
            {/* Bulk Actions */}
            {selectedTransactions.length > 0 && (
              <div className="bg-primary-50 px-6 py-3 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-primary-700">
                    {selectedTransactions.length} transaction(s) selected
                  </p>
                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline">
                      Bulk Edit
                    </Button>
                    <Button size="sm" variant="danger">
                      Delete Selected
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Table Header */}
            <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
              <div className="flex items-center">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedTransactions.length === transactionsData.transactions.length}
                    onChange={handleSelectAll}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-6 grid grid-cols-5 gap-4 flex-1 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <div>Description</div>
                  <div>Category</div>
                  <div>Amount</div>
                  <div>Date</div>
                  <div>Actions</div>
                </div>
              </div>
            </div>

            {/* Transactions */}
            <div className="divide-y divide-gray-200">
              {transactionsData.transactions.map((transaction: any) => (
                <div key={transaction._id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedTransactions.includes(transaction._id)}
                        onChange={() => handleSelectTransaction(transaction._id)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                    </div>
                    <div className="ml-6 grid grid-cols-5 gap-4 flex-1 items-center">
                      {/* Description */}
                      <div>
                        <p className="font-medium text-gray-900">
                          {transaction.description}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            getTransactionTypeColor(transaction.type).replace('text-', 'bg-').replace('-600', '-100 text-') + transaction.type === 'income' ? 'green' : transaction.type === 'expense' ? 'red' : 'blue' + '-800'
                          }`}>
                            {transaction.type}
                          </span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            getStatusColor(transaction.status)
                          }`}>
                            {transaction.status}
                          </span>
                        </div>
                      </div>

                      {/* Category */}
                      <div>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          getCategoryColor(transaction.category)
                        }`}>
                          {transaction.category}
                        </span>
                        {transaction.subcategory && (
                          <p className="text-xs text-gray-500 mt-1">
                            {transaction.subcategory}
                          </p>
                        )}
                      </div>

                      {/* Amount */}
                      <div>
                        <p className={`font-semibold ${
                          getTransactionTypeColor(transaction.type)
                        }`}>
                          {transaction.type === 'expense' ? '-' : '+'}
                          {formatCurrency(transaction.amount, transaction.currency)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {transaction.paymentMethod}
                        </p>
                      </div>

                      {/* Date */}
                      <div>
                        <p className="text-gray-900">
                          {formatDate(transaction.date)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(transaction.createdAt, 'relative')}
                        </p>
                      </div>

                      {/* Actions */}
                      <div>
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleViewTransaction(transaction)}
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditTransaction(transaction)}
                          >
                            <PencilIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDuplicateTransaction(transaction._id)}
                          >
                            <DocumentDuplicateIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteTransaction(transaction._id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {transactionsData.pages > 1 && (
              <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    Showing {((page - 1) * 20) + 1} to {Math.min(page * 20, transactionsData.total)} of {transactionsData.total} results
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === 1}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === transactionsData.pages}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Transaction Detail Modal */}
      <Modal
        isOpen={showTransactionModal}
        onClose={closeModal}
        title={
          modalMode === 'view'
            ? 'Transaction Details'
            : selectedTransaction
              ? 'Edit Transaction'
              : 'Add Transaction'
        }
        size="lg"
      >
        <div className="space-y-4">
          {modalMode === 'view' && selectedTransaction ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <DetailItem label="Description" value={selectedTransaction.description} />
                <DetailItem
                  label="Amount"
                  value={`${selectedTransaction.type === 'expense' ? '-' : '+'}${formatCurrency(
                    selectedTransaction.amount,
                    selectedTransaction.currency
                  )}`}
                  valueClassName={getTransactionTypeColor(selectedTransaction.type)}
                />
                <DetailItem label="Category" value={selectedTransaction.category} />
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type</label>
                  <span
                    className={`inline-flex mt-1 items-center px-2 py-0.5 rounded text-xs font-medium ${
                      TYPE_BADGE_CLASSES[selectedTransaction.type] || 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {selectedTransaction.type}
                  </span>
                </div>
                <DetailItem label="Status" value={selectedTransaction.status} />
                <DetailItem label="Payment Method" value={selectedTransaction.paymentMethod} />
                <DetailItem
                  label="Date"
                  value={formatDate(selectedTransaction.date, 'long')}
                />
              </div>

              {selectedTransaction.notes && (
                <DetailItem label="Notes" value={selectedTransaction.notes} fullWidth />
              )}

              {selectedTransaction.tags?.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tags</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedTransaction.tags.map((tag: string) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-full bg-gray-100 px-3 py-0.5 text-xs font-medium text-gray-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3">
                <Button variant="outline" onClick={closeModal}>
                  Close
                </Button>
                <Button onClick={() => handleEditTransaction(selectedTransaction)}>
                  Edit Transaction
                </Button>
              </div>
            </div>
          ) : (
            <TransactionForm
              transaction={modalMode === 'form' ? selectedTransaction : null}
              categories={categoriesData?.categories || []}
              userCurrency={user?.currency}
              onSuccess={handleTransactionFormSuccess}
              onCancel={closeModal}
            />
          )}
        </div>
      </Modal>
    </div>
  );
};

interface TransactionFormState {
  type: string;
  status: string;
  amount: string;
  currency: string;
  description: string;
  category: string;
  subcategory: string;
  date: string;
  paymentMethod: string;
  tags: string;
  notes: string;
  locationName: string;
}

interface TransactionFormProps {
  transaction: Transaction | null;
  categories: string[];
  userCurrency?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const getDefaultFormState = (
  transaction: Transaction | null,
  currency?: string
): TransactionFormState => ({
  type: transaction?.type || 'expense',
  status: transaction?.status || 'completed',
  amount: transaction ? String(transaction.amount) : '',
  currency: transaction?.currency || currency || 'USD',
  description: transaction?.description || '',
  category: transaction?.category || '',
  subcategory: transaction?.subcategory || '',
  date: transaction?.date
    ? transaction.date.slice(0, 10)
    : new Date().toISOString().split('T')[0],
  paymentMethod: transaction?.paymentMethod || 'cash',
  tags: transaction?.tags?.join(', ') || '',
  notes: transaction?.notes || '',
  locationName: transaction?.location?.name || '',
});

const TransactionForm: React.FC<TransactionFormProps> = ({
  transaction,
  categories,
  userCurrency,
  onSuccess,
  onCancel,
}) => {
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const [formState, setFormState] = useState<TransactionFormState>(() =>
    getDefaultFormState(transaction, userCurrency)
  );

  useEffect(() => {
    setFormState(getDefaultFormState(transaction, userCurrency));
  }, [transaction, userCurrency]);

  const handleInputChange = (
    field: keyof TransactionFormState,
    value: string
  ) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload: Partial<Transaction> = {
      type: formState.type as Transaction['type'],
      status: formState.status as Transaction['status'],
      amount: Number(formState.amount),
      currency: formState.currency,
      description: formState.description,
      category: formState.category,
      subcategory: formState.subcategory || undefined,
      date: formState.date,
      paymentMethod: formState.paymentMethod,
      tags: formState.tags
        ? formState.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
        : [],
      notes: formState.notes || undefined,
      location: formState.locationName
        ? { name: formState.locationName }
        : undefined,
    };

    try {
      if (transaction?._id) {
        await updateTransaction.mutateAsync({ id: transaction._id, data: payload });
      } else {
        await createTransaction.mutateAsync(payload);
        setFormState(getDefaultFormState(null, userCurrency));
      }
      onSuccess();
    } catch (error) {
      // errors handled via toast in hook
    }
  };

  const isSubmitting =
    createTransaction.isPending || updateTransaction.isPending;

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <Select
          label="Transaction type"
          value={formState.type}
          onChange={(value) => handleInputChange('type', value)}
          options={TRANSACTION_FORM_TYPES}
        />
        <Select
          label="Status"
          value={formState.status}
          onChange={(value) => handleInputChange('status', value)}
          options={TRANSACTION_STATUS_OPTIONS}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Amount"
          type="number"
          step="0.01"
          value={formState.amount}
          onChange={(event) => handleInputChange('amount', event.target.value)}
          placeholder="0.00"
          required
        />
        <Select
          label="Currency"
          value={formState.currency}
          onChange={(value) => handleInputChange('currency', value.toUpperCase())}
          options={
            formState.currency && !CURRENCY_OPTIONS.some((option) => option.value === formState.currency)
              ? [
                  ...CURRENCY_OPTIONS,
                  {
                    value: formState.currency,
                    label: `${formState.currency} (current)`,
                  },
                ]
              : CURRENCY_OPTIONS
          }
          placeholder="Choose currency"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Description"
          value={formState.description}
          onChange={(event) =>
            handleInputChange('description', event.target.value)
          }
          placeholder="e.g. Grocery run at Whole Foods"
          required
        />
        <Input
          label="Date"
          type="date"
          value={formState.date}
          onChange={(event) => handleInputChange('date', event.target.value)}
          required
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Input
            label="Category"
            value={formState.category}
            onChange={(event) =>
              handleInputChange('category', event.target.value)
            }
            list="category-suggestions"
            placeholder="Food & Dining"
            required
          />
          <datalist id="category-suggestions">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>
        <Input
          label="Subcategory"
          value={formState.subcategory}
          onChange={(event) =>
            handleInputChange('subcategory', event.target.value)
          }
          placeholder="Groceries, Ride share, etc."
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Select
          label="Payment method"
          value={formState.paymentMethod}
          onChange={(value) => handleInputChange('paymentMethod', value)}
          options={PAYMENT_METHOD_OPTIONS}
        />
        <Input
          label="Location / Merchant"
          value={formState.locationName}
          onChange={(event) =>
            handleInputChange('locationName', event.target.value)
          }
          placeholder="e.g. Starbucks, Downtown"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Tags"
          value={formState.tags}
          onChange={(event) => handleInputChange('tags', event.target.value)}
          placeholder="Separate tags with commas"
          helper="Example: groceries, family, recurring"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Notes
        </label>
        <textarea
          className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
          rows={4}
          placeholder="Add any additional context..."
          value={formState.notes}
          onChange={(event) => handleInputChange('notes', event.target.value)}
        />
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {transaction?._id ? 'Update Transaction' : 'Create Transaction'}
        </Button>
      </div>
    </form>
  );
};

interface DetailItemProps {
  label: string;
  value: React.ReactNode;
  valueClassName?: string;
  fullWidth?: boolean;
}

const DetailItem: React.FC<DetailItemProps> = ({
  label,
  value,
  valueClassName,
  fullWidth,
}) => (
  <div className={fullWidth ? 'md:col-span-2' : undefined}>
    <label className="block text-sm font-medium text-gray-700">{label}</label>
    <p className={`mt-1 text-gray-900 ${valueClassName || ''}`}>{value}</p>
  </div>
);

export default Transactions;