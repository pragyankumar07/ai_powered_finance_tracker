import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useDashboardOverview, useTransactions } from '../hooks/useApi';
import { formatCurrency, formatDate, cn } from '../utils';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import {
  PlusIcon,
  CreditCardIcon,
  ChartBarIcon,
  SparklesIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: 'spring' as const, stiffness: 300, damping: 24 }
  }
};

const StatMetricCard: React.FC<{
  title: string;
  amount: number;
  isLoading: boolean;
  currency?: string;
  iconBgClass: string;
  iconColorClass: string;
  amountColorClass: string;
  icon: React.ElementType;
}> = ({
  title,
  amount,
  isLoading,
  currency,
  iconBgClass,
  iconColorClass,
  amountColorClass,
  icon: IconComponent,
}) => (
    <Card className="group overflow-hidden">
      <Card.Content className="p-0">
        <div className="flex items-center p-6">
          <div className="flex-shrink-0">
            <div className={cn(
              'w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-sm',
              iconBgClass
            )}>
              <IconComponent className={cn('h-6 w-6', iconColorClass)} />
            </div>
          </div>
          <div className="ml-5 flex-1">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</p>
            <p className={cn('text-2xl font-black mt-1 tracking-tight', amountColorClass)}>
              {isLoading ? (
                <div className="h-8 w-24 bg-gray-100 animate-pulse rounded-md" />
              ) : (
                formatCurrency(amount, currency)
              )}
            </p>
          </div>
        </div>
        <div className={cn('h-1 w-full bg-current opacity-10', amountColorClass)} />
      </Card.Content>
    </Card>
  );

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { data: overview, isLoading: overviewLoading } = useDashboardOverview('month');
  const { data: recentTransactions, isLoading: transactionsLoading } = useTransactions({
    page: 1,
    limit: 5
  });

  const totalBalance = overview?.currentPeriod?.netIncome ?? 0;
  const monthlyIncome = overview?.currentPeriod?.totalIncome ?? 0;
  const monthlyExpenses = overview?.currentPeriod?.totalExpenses ?? 0;
  const savingsRate = overview?.currentPeriod?.savingsRate ?? 0;
  const formattedSavingsRate = savingsRate.toFixed(2);

  const currentHour = new Date().getHours();
  const getGreeting = () => {
    if (currentHour < 12) return 'Good morning';
    if (currentHour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const quickActions = [
    {
      title: 'Add Transaction',
      description: 'Record a new income or expense',
      icon: PlusIcon,
      href: '/transactions?action=create',
      color: 'bg-primary-50 text-primary-700'
    },
    {
      title: 'View Analytics',
      description: 'Analyze your spending patterns',
      icon: ChartBarIcon,
      href: '/analytics',
      color: 'bg-blue-50 text-blue-700'
    },
    {
      title: 'AI Features',
      description: 'Scan receipts & get insights',
      icon: SparklesIcon,
      href: '/ai',
      color: 'bg-purple-50 text-purple-700'
    }
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white/40 backdrop-blur-sm p-6 rounded-2xl border border-white/20 shadow-sm transition-all duration-300">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
            {getGreeting()}, <span className="text-gradient">{user?.firstName}!</span>
          </h1>
          <p className="mt-3 text-lg font-medium text-gray-500 max-w-2xl">
            Here's a quick look at your financial health for this month.
          </p>
        </div>
        <div className="mt-6 sm:mt-0 flex flex-shrink-0">
          <Link to="/transactions?action=create">
            <Button
              size="lg"
              className="shadow-xl shadow-primary-200/50"
              leftIcon={<PlusIcon className="h-5 w-5" />}
            >
              New Transaction
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* Overview Cards */}
      <motion.div variants={containerVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Balance */}
        <motion.div variants={itemVariants}>
          <Card>
            <Card.Content className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <CreditCardIcon className="h-5 w-5 text-green-600" />
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <p className="text-sm font-medium text-gray-600">Total Balance</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {overviewLoading ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      formatCurrency(totalBalance, user?.currency)
                    )}
                  </p>
                </div>
              </div>
            </Card.Content>
          </Card>
        </motion.div>

        {/* This Month Income */}
        <motion.div variants={itemVariants}>
          <StatMetricCard
            title="This Month Income"
            amount={monthlyIncome}
            currency={user?.currency}
            isLoading={overviewLoading}
            iconBgClass="bg-green-100"
            iconColorClass="text-green-600"
            amountColorClass="text-green-600"
            icon={ArrowUpIcon}
          />
        </motion.div>

        {/* This Month Expenses */}
        <motion.div variants={itemVariants}>
          <StatMetricCard
            title="This Month Expenses"
            amount={monthlyExpenses}
            currency={user?.currency}
            isLoading={overviewLoading}
            iconBgClass="bg-red-100"
            iconColorClass="text-red-600"
            amountColorClass="text-red-600"
            icon={ArrowDownIcon}
          />
        </motion.div>

        {/* Savings Rate */}
        <motion.div variants={itemVariants}>
          <Card className="group overflow-hidden">
            <Card.Content className="p-0">
              <div className="flex items-center p-6">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-blue-100/50 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-sm">
                    <ChartBarIcon className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
                <div className="ml-5 flex-1">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Savings Rate</p>
                  <p className="text-2xl font-black mt-1 tracking-tight text-blue-600">
                    {overviewLoading ? (
                      <div className="h-8 w-16 bg-gray-100 animate-pulse rounded-md" />
                    ) : (
                      `${formattedSavingsRate}%`
                    )}
                  </p>
                </div>
              </div>
              <div className="h-1 w-full bg-blue-600 opacity-10" />
            </Card.Content>
          </Card>
        </motion.div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card>
            <Card.Header>
              <div className="flex items-center justify-between">
                <Card.Title>Recent Transactions</Card.Title>
                <Link
                  to="/transactions"
                  className="text-sm text-primary-600 hover:text-primary-500 font-medium flex items-center"
                >
                  View all
                  <ArrowRightIcon className="h-4 w-4 ml-1" />
                </Link>
              </div>
            </Card.Header>
            <Card.Content>
              {transactionsLoading ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner size="md" />
                </div>
              ) : recentTransactions?.transactions?.length ? (
                <motion.div variants={containerVariants} className="space-y-4">
                  {recentTransactions.transactions.map((transaction: any) => (
                    <motion.div
                      key={transaction._id}
                      variants={itemVariants}
                      className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${transaction.type === 'income' ? 'bg-green-100' :
                          transaction.type === 'expense' ? 'bg-red-100' : 'bg-blue-100'
                          }`}>
                          <CreditCardIcon className={`h-5 w-5 ${transaction.type === 'income' ? 'text-green-600' :
                            transaction.type === 'expense' ? 'text-red-600' : 'text-blue-600'
                            }`} />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{transaction.description}</p>
                          <p className="text-sm text-gray-500">
                            {transaction.category} • {formatDate(transaction.date)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' :
                          transaction.type === 'expense' ? 'text-red-600' : 'text-blue-600'
                          }`}>
                          {transaction.type === 'expense' ? '-' : '+'}
                          {formatCurrency(transaction.amount, transaction.currency)}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <div className="text-center py-8">
                  <CreditCardIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No transactions yet</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Add your first transaction to get started
                  </p>
                  <Link to="/transactions?action=create" className="mt-4 inline-block">
                    <Button size="sm">
                      Add Transaction
                    </Button>
                  </Link>
                </div>
              )}
            </Card.Content>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div variants={itemVariants}>
          <Card>
            <Card.Header>
              <Card.Title>Quick Actions</Card.Title>
            </Card.Header>
            <Card.Content>
              <motion.div variants={containerVariants} className="space-y-3">
                {quickActions.map((action, index) => (
                  <motion.div key={index} variants={itemVariants}>
                    <Link
                      to={action.href}
                      className="block p-4 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-150"
                    >
                      <div className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${action.color}`}>
                          <action.icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{action.title}</p>
                          <p className="text-sm text-gray-500 mt-1">{action.description}</p>
                        </div>
                        <ArrowRightIcon className="h-4 w-4 text-gray-400" />
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </Card.Content>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;