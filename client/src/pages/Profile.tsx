import React, { useEffect, useState } from 'react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Avatar from '../components/ui/Avatar';
import {
  useCurrentUser,
  useUpdateProfile,
  useUploadProfilePhoto,
  useDeleteProfilePhoto,
} from '../hooks/useApi';

const currencyOptions = [
  { value: 'USD', label: 'USD • United States Dollar' },
  { value: 'EUR', label: 'EUR • Euro' },
  { value: 'GBP', label: 'GBP • British Pound' },
  { value: 'INR', label: 'INR • Indian Rupee' },
  { value: 'JPY', label: 'JPY • Japanese Yen' },
];

const Profile: React.FC = () => {
  const { data: user, isLoading } = useCurrentUser();
  const updateProfile = useUpdateProfile();
  const uploadPhoto = useUploadProfilePhoto();
  const deletePhoto = useDeleteProfilePhoto();

  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    currency: 'USD',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        currency: user.currency || 'USD',
      });
    }
  }, [user]);

  const handleProfileChange = (
    field: keyof typeof profileForm,
    value: string
  ) => {
    setProfileForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleProfileSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateProfile.mutate({
      firstName: profileForm.firstName,
      lastName: profileForm.lastName,
      currency: profileForm.currency,
    });
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    uploadPhoto.mutate(file);
    // Reset file input so the same file can be uploaded again if needed
    event.target.value = '';
  };

  const handleRemovePhoto = () => {
    deletePhoto.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-16">
        <p className="text-lg text-gray-600">
          We couldn&apos;t load your profile right now. Please try again in a
          moment.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative group">
              <Avatar
                src={user.profilePhoto?.url || undefined}
                alt={`${user.firstName} ${user.lastName}`}
                firstName={user.firstName}
                lastName={user.lastName}
                className="h-32 w-32 border-4 border-white shadow-xl"
                iconClassName="h-16 w-16"
              />
              <div className="absolute -bottom-2 -right-2 bg-green-500 text-white p-1.5 rounded-full border-2 border-white shadow-lg">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <input
                id="profile-photo-upload"
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handlePhotoUpload}
              />
            </div>

            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                {user.firstName} {user.lastName}
              </h1>
              <p className="text-gray-500">{user.email}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <label htmlFor="profile-photo-upload" className="inline-flex">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="cursor-pointer"
                  isLoading={uploadPhoto.isPending}
                >
                  Update Photo
                </Button>
              </label>

              {user.profilePhoto?.url && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemovePhoto}
                  isLoading={deletePhoto.isPending}
                >
                  Remove
                </Button>
              )}
            </div>

            <div className="w-full border-t border-gray-200 pt-4 space-y-2 text-left">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Subscription</span>
                <span className="text-sm font-medium capitalize">
                  {user.subscription?.plan || 'Free'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Status</span>
                <span
                  className={`text-sm font-medium ${user.subscription?.status === 'active'
                      ? 'text-green-600'
                      : 'text-gray-600'
                    }`}
                >
                  {user.subscription?.status || 'inactive'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Verified Email</span>
                <span
                  className={`text-sm font-medium ${user.isEmailVerified ? 'text-green-600' : 'text-red-500'
                    }`}
                >
                  {user.isEmailVerified ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <Card.Header className="flex flex-row items-center justify-between">
            <div>
              <Card.Title className="text-xl">Personal Information</Card.Title>
              <p className="text-sm text-gray-500">
                Update your personal details and default currency preferences.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setProfileForm({
                  firstName: 'Pragyan',
                  lastName: 'Kumar',
                  currency: 'INR',
                });
              }}
              className="border-primary-200 text-primary-600 hover:bg-primary-50"
            >
              ✨ Magic Fill
            </Button>
          </Card.Header>

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="First name"
                value={profileForm.firstName}
                onChange={(event) =>
                  handleProfileChange('firstName', event.target.value)
                }
                placeholder="Jane"
                required
              />
              <Input
                label="Last name"
                value={profileForm.lastName}
                onChange={(event) =>
                  handleProfileChange('lastName', event.target.value)
                }
                placeholder="Doe"
                required
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Input label="Email" value={user.email} disabled />
              <Select
                label="Default currency"
                value={profileForm.currency}
                onChange={(value) => handleProfileChange('currency', value)}
                options={currencyOptions}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                isLoading={updateProfile.isPending}
                loadingText="Saving..."
              >
                Save changes
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <Card.Header>
            <Card.Title>Account Overview</Card.Title>
            <p className="text-sm text-gray-500">
              Key information about your finance workspace
            </p>
          </Card.Header>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Default Dashboard
                </p>
                <p className="text-sm text-gray-500">
                  {user.preferences?.dashboard?.defaultView || 'Overview'}
                </p>
              </div>
              <span className="text-xs uppercase tracking-wide text-gray-500">
                Dashboard
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Chart preference
                </p>
                <p className="text-sm text-gray-500">
                  {user.preferences?.dashboard?.chartType
                    ? user.preferences.dashboard.chartType
                    : 'Line'}
                </p>
              </div>
              <span className="text-xs uppercase tracking-wide text-gray-500">
                Visualization
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title>Notification Preferences</Card.Title>
            <p className="text-sm text-gray-500">
              Summary of how we keep you informed (edit under Settings).
            </p>
          </Card.Header>

          <div className="space-y-4">
            <PreferenceItem
              label="Email alerts"
              description="Receive login and password related alerts"
              enabled={Boolean(user.preferences?.notifications?.email)}
            />
            <PreferenceItem
              label="Monthly reports"
              description="Monthly digest of your spending and goals"
              enabled={Boolean(user.preferences?.notifications?.monthlyReports)}
            />
            <PreferenceItem
              label="Budget alerts"
              description="Heads up when you approach category budgets"
              enabled={Boolean(user.preferences?.notifications?.budgetAlerts)}
            />
          </div>
        </Card>
      </div>
    </div>
  );
};

interface PreferenceItemProps {
  label: string;
  description: string;
  enabled: boolean;
}

const PreferenceItem: React.FC<PreferenceItemProps> = ({
  label,
  description,
  enabled,
}) => {
  return (
    <div className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
      <div>
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <span
        className={`text-sm font-semibold ${enabled ? 'text-green-600' : 'text-gray-400'
          }`}
      >
        {enabled ? 'Enabled' : 'Disabled'}
      </span>
    </div>
  );
};

export default Profile;