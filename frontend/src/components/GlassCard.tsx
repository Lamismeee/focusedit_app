import type { HTMLAttributes, ReactNode } from 'react';

interface GlassCardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  as?: 'section' | 'div' | 'article';
}

export default function GlassCard({ children, className = '', as: Tag = 'section', ...props }: GlassCardProps) {
  return (
    <Tag className={`glass-card ${className}`} {...props}>
      {children}
    </Tag>
  );
}
