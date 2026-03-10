import React, { useState } from 'react';
import { useExpenseBreakdown, useIncomeExpenseTrends, useFinancialHealth } from '../hooks/useApi';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, formatDate, calculatePercentage } from '../utils';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CurrencyDollarIcon,
} from '@heroicons/react/24/outline';

const PERIOD_OPTIONS = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'quarter', label: 'This Quarter' },
  { value: 'year', label: 'This Year' },
];

const Analytics: React.FC = () => {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  
  const { data: expenseBreakdown, isLoading: expenseLoading } = useExpenseBreakdown();
  const { data: trends, isLoading: trendsLoading } = useIncomeExpenseTrends({ period: selectedPeriod });
  const { data: healthData, isLoading: healthLoading } = useFinancialHealth(selectedPeriod);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="mt-2 text-gray-600">
            Get insights into your financial patterns and trends
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Select
            options={PERIOD_OPTIONS}
            value={selectedPeriod}
            onChange={setSelectedPeriod}
          />
        </div>
      </div>

      {/* Financial Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <Card.Content className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <ArrowTrendingUpIcon className="h-5 w-5 text-green-600" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Financial Health Score</p>
                <p className="text-2xl font-bold text-gray-900">
                  {healthLoading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    `${healthData?.score || 0}/100`
                  )}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <ChartBarIcon className="h-5 w-5 text-blue-600" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Avg Monthly Spending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {trendsLoading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    formatCurrency(trends?.avgMonthlyExpenses || 0, user?.currency)
                  )}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <CurrencyDollarIcon className="h-5 w-5 text-purple-600" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Top Category</p>
                <p className="text-2xl font-bold text-gray-900">
                  {expenseLoading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    expenseBreakdown?.topCategory || 'N/A'
                  )}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>
      </div>

      {/* Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <Card.Header>
            <Card.Title>Expense Breakdown</Card.Title>
          </Card.Header>
          <Card.Content>
            {expenseLoading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner size="md" />
              </div>
            ) : (
              <div className="space-y-4">
                {expenseBreakdown?.categories?.slice(0, 5).map((category: any, index: number) => (
                  <div key={category.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: `hsl(${index * 60}, 70%, 50%)` }}
                      />
                      <span className="font-medium text-gray-900">{category.name}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {formatCurrency(category.amount, user?.currency)}
                      </p>
                      <p className="text-sm text-gray-500">
                        {calculatePercentage(category.amount, expenseBreakdown.total)}%
                      </p>
                    </div>
                  </div>
                )) || (
                  <p className="text-center text-gray-500 py-8">
                    No expense data available
                  </p>
                )}
              </div>
            )}
          </Card.Content>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title>Income vs Expenses Trend</Card.Title>
          </Card.Header>
          <Card.Content>
            <div className="text-center py-12">
              <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Interactive charts coming soon</p>
              <p className="text-sm text-gray-400">
                Charts will show income vs expense trends, spending patterns, and financial insights
              </p>
            </div>
          </Card.Content>
        </Card>
      </div>

      {/* Insights */}
      <Card>
        <Card.Header>
          <Card.Title>Financial Insights</Card.Title>
        </Card.Header>
        <Card.Content>
          {healthLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="md" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium text-gray-900">Good Habits</h4>
                {healthData?.insights?.positive?.length ? (
                  healthData.insights.positive.map((insight: string, index: number) => (
                    <div key={index} className="flex items-start space-x-2">
                      <ArrowTrendingUpIcon className="h-5 w-5 text-green-500 mt-0.5" />
                      <p className="text-sm text-gray-600">{insight}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">Keep tracking transactions to get personalized insights!</p>
                )}
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium text-gray-900">Areas for Improvement</h4>
                {healthData?.insights?.negative?.length ? (
                  healthData.insights.negative.map((insight: string, index: number) => (
                    <div key={index} className="flex items-start space-x-2">
                      <ArrowTrendingDownIcon className="h-5 w-5 text-red-500 mt-0.5" />
                      <p className="text-sm text-gray-600">{insight}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No improvement areas identified. Great job!</p>
                )}
              </div>
            </div>
          )}
        </Card.Content>
      </Card>
    </div>
  );
};

export default Analytics;