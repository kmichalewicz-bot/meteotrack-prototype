'use client';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: React.CSSProperties;
}

const paddingMap = { none: 'p-0', sm: 'p-4', md: 'p-5', lg: 'p-6' };

export function Card({ children, className = '', hover = false, onClick, padding = 'md', style }: CardProps) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={`bg-white rounded-card shadow-card ${hover ? 'hover:shadow-card-hover cursor-pointer' : ''} ${onClick ? 'cursor-pointer' : ''} transition-shadow duration-200 ${paddingMap[padding]} ${className}`}
    >
      {children}
    </div>
  );
}
