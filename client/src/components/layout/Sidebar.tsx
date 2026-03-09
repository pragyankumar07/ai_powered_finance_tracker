import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../../utils';
import { useAuth } from '../../contexts/AuthContext';
import {
  HomeIcon,
  CreditCardIcon,
  ChartBarIcon,
  CogIcon,
  UserIcon,
  SparklesIcon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import Avatar from '../ui/Avatar';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Transactions', href: '/transactions', icon: CreditCardIcon },
  { name: 'Analytics', href: '/analytics', icon: ChartBarIcon },
  { name: 'AI Assistant', href: '/ai', icon: SparklesIcon },
  { name: 'Profile', href: '/profile', icon: UserIcon },
  { name: 'Settings', href: '/settings', icon: CogIcon },
];

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, isCollapsed, onToggleCollapse }) => {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <>
      {/* Desktop sidebar */}
      <motion.div
        animate={{ width: isCollapsed ? 80 : 256 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        className="hidden lg:flex lg:flex-shrink-0 z-30"
      >
        <div className="flex flex-col w-full h-full">
          <div className={cn(
            'flex flex-col h-full glass-sidebar shadow-premium transition-all duration-300',
            isCollapsed ? 'items-center' : ''
          )}>
            {/* Logo & Toggle Header */}
            <div className={cn(
              'flex items-center h-16 flex-shrink-0 border-b border-gray-100/50 w-full px-4',
              isCollapsed ? 'justify-center' : 'justify-between'
            )}>
              <Link
                to="/dashboard"
                className={cn(
                  'flex items-center group transition-all duration-300',
                  isCollapsed ? 'scale-110' : ''
                )}
                title={isCollapsed ? 'FinanceTracker' : undefined}
              >
                <img
                  src={`${process.env.PUBLIC_URL}/Finlogo.png`}
                  alt="Finance Tracker logo"
                  className="h-10 w-10 rounded-xl object-cover shadow-sm transition-transform group-hover:scale-110 group-active:scale-95"
                />
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="ml-3 text-lg font-bold text-gray-900 group-hover:text-primary-600 transition-colors whitespace-nowrap"
                    >
                      FinanceTracker
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>

              {/* Persistent Toggle at Top */}
              <button
                type="button"
                onClick={onToggleCollapse}
                className={cn(
                  'p-2 rounded-xl text-gray-400 hover:text-primary-600 hover:bg-primary-50/50 transition-all duration-300',
                  isCollapsed ? 'absolute -right-4 top-4 bg-white shadow-md border border-gray-100 scale-90 opacity-0 group-hover:opacity-100' : ''
                )}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {isCollapsed ? (
                  <ChevronRightIcon className="h-5 w-5" />
                ) : (
                  <ChevronLeftIcon className="h-5 w-5" />
                )}
              </button>
            </div>

            {/* Navigation */}
            <nav className={cn(
              'flex-1 py-6 space-y-2 w-full',
              isCollapsed ? 'px-2' : 'px-3'
            )}>
              {navigation.map((item) => {
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    title={isCollapsed ? item.name : undefined}
                    className={cn(
                      'group relative flex items-center py-2.5 text-sm font-medium rounded-xl transition-all duration-200 overflow-hidden',
                      isCollapsed ? 'justify-center w-12 h-12 mx-auto' : 'px-3',
                      isActive
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-200'
                        : 'text-gray-500 hover:bg-gray-100/80 hover:text-gray-900'
                    )}
                  >
                    <item.icon
                      className={cn(
                        'flex-shrink-0 h-5 w-5 transition-transform duration-200 group-hover:scale-110',
                        isCollapsed ? '' : 'mr-3',
                        isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'
                      )}
                    />
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="whitespace-nowrap"
                      >
                        {item.name}
                      </motion.span>
                    )}
                    {isActive && !isCollapsed && (
                      <motion.div
                        layoutId="active-pill"
                        className="absolute left-0 w-1 h-6 bg-white rounded-r-full"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* User info */}
            <div className={cn(
              'flex-shrink-0 border-t border-gray-100/50 w-full',
              isCollapsed ? 'p-3' : 'p-4'
            )}>
              <Link
                to="/profile"
                className={cn(
                  'flex items-center p-2 rounded-xl hover:bg-gray-100/50 transition-all duration-200 group',
                  isCollapsed ? 'justify-center w-12 h-12 mx-auto' : ''
                )}
              >
                <div className="flex-shrink-0 relative">
                  <Avatar
                    src={user?.profilePhoto?.url}
                    alt={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
                    firstName={user?.firstName}
                    lastName={user?.lastName}
                    className="h-9 w-9 border-2 border-white shadow-sm ring-1 ring-gray-100"
                  />
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                </div>
                {!isCollapsed && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="ml-3 min-w-0"
                  >
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 truncate uppercase tracking-wider">
                      Pro Member
                    </p>
                  </motion.div>
                )}
              </Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile sidebar */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-50 w-64 sm:w-72 bg-white transform transition-transform duration-300 ease-in-out lg:hidden',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full border-r border-gray-200">
          {/* Header with close button */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
            <Link
              to="/dashboard"
              onClick={onClose}
              className="flex items-center group"
            >
              <img
                src={`${process.env.PUBLIC_URL}/Finlogo.png`}
                alt="Finance Tracker logo"
                className="h-10 w-10 rounded-lg object-cover transition-transform group-hover:scale-105"
              />
              <span className="ml-3 text-lg font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                FinanceTracker
              </span>
            </Link>
            <button
              onClick={onClose}
              className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 py-4 space-y-1">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={onClose}
                  className={cn(
                    'group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors duration-150',
                    isActive
                      ? 'bg-primary-50 border-r-2 border-primary-500 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  )}
                >
                  <item.icon
                    className={cn(
                      'mr-3 flex-shrink-0 h-5 w-5',
                      isActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'
                    )}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User info */}
          <div className="flex-shrink-0 border-t border-gray-200 p-4">
            <Link
              to="/profile"
              onClick={onClose}
              className="flex items-center p-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex-shrink-0">
                <Avatar
                  src={user?.profilePhoto?.url}
                  alt={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
                  firstName={user?.firstName}
                  lastName={user?.lastName}
                  className="h-8 w-8"
                />
              </div>
              <div className="ml-3 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;