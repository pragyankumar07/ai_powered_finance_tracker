import React, { useEffect, useState } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Select from '../components/ui/Select';
import { useCurrentUser, useUpdatePreferences } from '../hooks/useApi';

type NotificationKey = 'email' | 'monthlyReports' | 'budgetAlerts';

const Settings: React.FC = () => {
  const { data: user, isLoading } = useCurrentUser();
  const updatePreferences = useUpdatePreferences();

  const [notifications, setNotifications] = useState({
    email: true,
    monthlyReports: true,
    budgetAlerts: true,
  });

  const [dashboardPrefs, setDashboardPrefs] = useState({
    defaultView: 'overview',
    chartType: 'line',
  });

  useEffect(() => {
    if (user?.preferences) {
      setNotifications({
        email: Boolean(user.preferences.notifications?.email),
        monthlyReports: Boolean(user.preferences.notifications?.monthlyReports),
        budgetAlerts: Boolean(user.preferences.notifications?.budgetAlerts),
      });
      setDashboardPrefs({
        defaultView: user.preferences.dashboard?.defaultView || 'overview',
        chartType: user.preferences.dashboard?.chartType || 'line',
      });
    }
  }, [user]);

  const toggleNotification = (key: NotificationKey) => {
    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleDashboardChange = (field: keyof typeof dashboardPrefs, value: string) => {
    setDashboardPrefs((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updatePreferences.mutate({
      notifications,
      dashboard: dashboardPrefs,
    });
  };

  const handleResetDashboard = () => {
    setDashboardPrefs({
      defaultView: 'overview',
      chartType: 'line',
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <form className="space-y-8" onSubmit={handleSubmit}>
      <div className="space-y-6">
        <Card>
          <Card.Header>
            <Card.Title className="text-xl">Notification preferences</Card.Title>
            <p className="text-sm text-gray-500">
              Choose the alerts you want to receive about your finances.
            </p>
          </Card.Header>

          <div className="space-y-4">
            <ToggleRow
              label="Email security alerts"
              description="Login attempts, password updates, and important notices."
              enabled={notifications.email}
              onToggle={() => toggleNotification('email')}
            />
            <ToggleRow
              label="Monthly performance report"
              description="Summary of budgets, insights, and savings delivered monthly."
              enabled={notifications.monthlyReports}
              onToggle={() => toggleNotification('monthlyReports')}
            />
            <ToggleRow
              label="Budget threshold reminders"
              description="Get notified when a category is nearing its limit."
              enabled={notifications.budgetAlerts}
              onToggle={() => toggleNotification('budgetAlerts')}
            />
          </div>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title className="text-xl">Dashboard preferences</Card.Title>
            <p className="text-sm text-gray-500">
              Control the landing view and chart style for your analytics.
            </p>
          </Card.Header>

          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Default dashboard view"
              value={dashboardPrefs.defaultView}
              onChange={(value) => handleDashboardChange('defaultView', value)}
              options={[
                { value: 'overview', label: 'Overview' },
                { value: 'transactions', label: 'Transactions' },
                { value: 'analytics', label: 'Analytics' },
              ]}
            />
            <Select
              label="Preferred chart type"
              value={dashboardPrefs.chartType}
              onChange={(value) => handleDashboardChange('chartType', value)}
              options={[
                { value: 'line', label: 'Line' },
                { value: 'bar', label: 'Bar' },
                { value: 'area', label: 'Area' },
                { value: 'radial', label: 'Radial' },
              ]}
            />
          </div>

          <div className="mt-6 flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
            <div>
              <p className="font-medium text-gray-900">Reset dashboard settings</p>
              <p className="text-sm text-gray-500">
                Restore defaults for layout and visualization preferences.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetDashboard}
            >
              Reset
            </Button>
          </div>
        </Card>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="submit" isLoading={updatePreferences.isPending}>
          Save settings
        </Button>
      </div>
    </form>
  );
};

interface ToggleRowProps {
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  enabled,
  onToggle,
}) => {
  return (
    <div className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
      <div className="mr-4">
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`flex h-6 w-12 items-center rounded-full transition ${
          enabled ? 'bg-primary-600' : 'bg-gray-300'
        }`}
      >
        <span
          className={`h-5 w-5 transform rounded-full bg-white shadow transition ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
};

export default Settings;