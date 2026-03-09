import React, { useEffect, useState } from 'react';
import { UserIcon } from '@heroicons/react/24/outline';
import { cn } from '../../utils';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  className?: string;
  iconClassName?: string;
}

const Avatar: React.FC<AvatarProps & { firstName?: string; lastName?: string }> = ({
  src,
  alt = 'User avatar',
  className = 'h-8 w-8',
  iconClassName = 'h-5 w-5',
  firstName,
  lastName,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const initials = firstName && lastName
    ? `${firstName[0]}${lastName[0]}`.toUpperCase()
    : firstName ? firstName[0].toUpperCase() : null;

  if (!src || hasError) {
    return (
      <div
        className={cn(
          'rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-inner border border-white/20',
          className
        )}
      >
        {initials ? (
          <span style={{ fontSize: '40%' }}>{initials}</span>
        ) : (
          <UserIcon
            className={cn('text-white/90', iconClassName)}
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  return (
    <div className={cn('relative inline-block', className)}>
      <img
        className="h-full w-full rounded-full object-cover border border-gray-100 shadow-sm"
        src={src}
        alt={alt}
        onError={() => setHasError(true)}
      />
    </div>
  );
};

export default Avatar;

