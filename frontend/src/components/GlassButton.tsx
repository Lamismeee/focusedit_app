import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
}

export default function GlassButton({
  children,
  icon: Icon,
  variant = 'secondary',
  loading = false,
  disabled,
  className = '',
  ...props
}: GlassButtonProps) {
  return (
    <button
      className={`glass-button glass-button-${variant} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <span className="spinner h-4 w-4" aria-hidden="true" /> : Icon ? <Icon size={17} /> : null}
      <span>{children}</span>
    </button>
  );
}
