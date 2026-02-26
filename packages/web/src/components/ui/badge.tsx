'use client';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';
interface BadgeProps { children: React.ReactNode; variant?: BadgeVariant; size?: 'sm' | 'md'; }

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-field-100 text-field-800 border-field-200',
  warning: 'bg-harvest-100 text-harvest-700 border-harvest-200',
  error: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  neutral: 'bg-soil-100 text-soil-700 border-soil-200',
};
const sizeStyles = { sm: 'text-xs px-2 py-0.5', md: 'text-sm px-2.5 py-1' };

export function Badge({ children, variant = 'neutral', size = 'sm' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center font-medium rounded-full border ${variantStyles[variant]} ${sizeStyles[size]}`}>
      {children}
    </span>
  );
}
