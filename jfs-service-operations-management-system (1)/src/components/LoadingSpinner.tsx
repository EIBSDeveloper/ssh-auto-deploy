import React from 'react';
import { Sparkles } from 'lucide-react';

interface LoadingIconProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  variant?: 'blue' | 'white' | 'slate';
}

export const LoadingIcon: React.FC<LoadingIconProps> = ({
  size = 'md',
  className = '',
  variant = 'blue',
}) => {
  const sizeMap = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-10 h-10',
    xl: 'w-16 h-16',
  };

  const colorMap = {
    blue: {
      ring: 'text-blue-200/50',
      arc: 'text-blue-600',
      glow: 'shadow-blue-500/20',
    },
    white: {
      ring: 'text-white/30',
      arc: 'text-white',
      glow: 'shadow-white/20',
    },
    slate: {
      ring: 'text-slate-200',
      arc: 'text-slate-700',
      glow: 'shadow-slate-500/10',
    },
  };

  const colors = colorMap[variant] || colorMap.blue;

  return (
    <div className={`relative inline-flex items-center justify-center ${sizeMap[size]} ${className}`}>
      {/* Outer Rotating Arc */}
      <svg
        className="animate-spin w-full h-full"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          className={colors.ring}
          cx="12"
          cy="12"
          r="9.5"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path
          className={colors.arc}
          d="M12 2.5C17.2467 2.5 21.5 6.75329 21.5 12C21.5 14.1507 20.7853 16.1345 19.5852 17.7249"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {/* Inner pulsing sparkle dot */}
      {(size === 'lg' || size === 'xl') && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles className={`${size === 'xl' ? 'w-6 h-6' : 'w-4 h-4'} text-blue-500 animate-pulse`} />
        </div>
      )}
    </div>
  );
};

interface LoadingOverlayProps {
  message?: string;
  subMessage?: string;
  fullscreen?: boolean;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  message = 'Loading...',
  subMessage = 'JFS Enterprise Operations Cloud',
  fullscreen = true,
}) => {
  return (
    <div
      className={`${
        fullscreen
          ? 'fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md'
          : 'absolute inset-0 z-20 bg-white/80 backdrop-blur-xs'
      } flex flex-col items-center justify-center p-6 transition-all duration-300`}
    >
      <div className="bg-white/95 rounded-3xl p-8 shadow-2xl border border-slate-200/80 flex flex-col items-center max-w-sm w-full text-center space-y-4">
        {/* Animated Icon Container */}
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-500 flex items-center justify-center text-white shadow-xl shadow-blue-500/25">
            <Sparkles className="w-9 h-9 animate-pulse" />
          </div>
          <div className="absolute -inset-1 rounded-2xl border-2 border-blue-500/30 animate-ping pointer-events-none" />
        </div>

        {/* Loading Spinner & Status */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-center gap-2.5">
            <LoadingIcon size="sm" variant="blue" />
            <h3 className="font-bold text-slate-900 text-base tracking-tight">{message}</h3>
          </div>
          <p className="text-xs text-slate-500 font-medium">{subMessage}</p>
        </div>

        {/* Subtle Progress Bar */}
        <div className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
          <div className="h-full bg-gradient-to-r from-blue-600 to-teal-500 rounded-full animate-pulse w-3/4" />
        </div>
      </div>
    </div>
  );
};
