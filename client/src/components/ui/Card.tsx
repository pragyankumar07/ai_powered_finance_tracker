import React, { HTMLAttributes } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> { }

interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
}

interface CardContentProps extends HTMLAttributes<HTMLDivElement> { }

interface CardFooterProps extends HTMLAttributes<HTMLDivElement> { }

interface CardComponent extends React.FC<CardProps> {
  Header: React.FC<CardHeaderProps>;
  Title: React.FC<CardTitleProps>;
  Content: React.FC<CardContentProps>;
  Footer: React.FC<CardFooterProps>;
}


const Card = ({
  className,
  variant = 'default',
  padding = 'md',
  children,
  ...props
}: CardProps) => {
  const baseClasses = 'backdrop-blur-md rounded-2xl transition-all duration-300';

  const variants = {
    default: 'glass-card border-white/40 shadow-premium hover:shadow-2xl hover:-translate-y-1',
    elevated: 'bg-white shadow-xl hover:shadow-2xl border border-gray-100 hover:-translate-y-1.5',
    outlined: 'bg-transparent border-2 border-gray-200/50 hover:border-primary-400/50 hover:bg-primary-50/5'
  };

  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-8',
    lg: 'p-10'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn(
        baseClasses,
        variants[variant],
        paddings[padding],
        className
      )}
      {...(props as any)}
    >
      {children}
    </motion.div>
  );
};

const CardHeader: React.FC<CardHeaderProps> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn('border-b border-gray-200 pb-4 mb-4', className)}
      {...props}
    >
      {children}
    </div>
  );
};

const CardTitle: React.FC<CardTitleProps> = ({
  className,
  as: Component = 'h3',
  children,
  ...props
}) => {
  return (
    <Component
      className={cn('text-xl font-bold text-gray-900 tracking-tight', className)}
      {...props}
    >
      {children}
    </Component>
  );
};

const CardContent: React.FC<CardContentProps> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn('text-gray-600', className)}
      {...props}
    >
      {children}
    </div>
  );
};

const CardFooter: React.FC<CardFooterProps> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn('border-t border-gray-200 pt-4 mt-4', className)}
      {...props}
    >
      {children}
    </div>
  );
};

const InternalCard = Card as any;
InternalCard.Header = CardHeader;
InternalCard.Title = CardTitle;
InternalCard.Content = CardContent;
InternalCard.Footer = CardFooter;

export default InternalCard as CardComponent;
