import React from 'react';
import clsx from 'clsx';

interface BadgeProps {
    children: React.ReactNode;

    // variants
    variant?: 'filled' | 'outline' | 'solid';

    // colors - expanded for more options
    color?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | 'blue' | 'cyan' | 'emerald' | 'purple' | 'amber' | 'rose' | 'gray' | 'red';

    // styles
    rounded?: boolean;
    radius?: string;
    className?: string;

    // interaction
    onClick?: () => void;
}

const Badge = ({
    children,
    variant = 'filled',
    color = 'primary',
    rounded = false,
    radius,
    className,
    onClick,
}: BadgeProps) => {

    const colorMap = {
        // Filled variants
        primary: 'bg-blue-500 text-white',
        secondary: 'bg-gray-500 text-white',
        success: 'bg-green-500 text-white',
        danger: 'bg-red-500 text-white',
        warning: 'bg-yellow-500 text-white',
        info: 'bg-cyan-500 text-white',
        dark: 'bg-gray-800 text-white',
        blue: 'bg-blue-100 text-blue-800',
        cyan: 'bg-cyan-100 text-cyan-800',
        emerald: 'bg-emerald-100 text-emerald-800',
        purple: 'bg-purple-100 text-purple-800',
        amber: 'bg-amber-100 text-amber-800',
        rose: 'bg-rose-100 text-rose-800',
        gray: 'bg-gray-100 text-gray-800',
        red: 'bg-red-100 text-red-800',
    };

    const outlineMap = {
        primary: 'border-blue-500 text-blue-600',
        secondary: 'border-gray-500 text-gray-600',
        success: 'border-green-500 text-green-600',
        danger: 'border-red-500 text-red-600',
        warning: 'border-yellow-500 text-yellow-600',
        info: 'border-cyan-500 text-cyan-600',
        dark: 'border-gray-800 text-gray-800',
        blue: 'border-blue-300 text-blue-700',
        cyan: 'border-cyan-300 text-cyan-700',
        emerald: 'border-emerald-300 text-emerald-700',
        purple: 'border-purple-300 text-purple-700',
        amber: 'border-amber-300 text-amber-700',
        rose: 'border-rose-300 text-rose-700',
        gray: 'border-gray-300 text-gray-700',
        red: 'border-red-300 text-red-700',
    };

    const base = 'px-2.5 py-0.5 text-xs font-medium inline-flex items-center gap-1 transition-all duration-200';

    const getVariantStyles = () => {
        if (variant === 'outline') {
            return `border ${outlineMap[color]}`;
        }
        if (variant === 'solid') {
            return colorMap[color];
        }
        // filled default
        return colorMap[color];
    };

    const getHoverStyles = () => {
        if (!onClick) return '';
        switch (variant) {
            case 'outline':
                return `hover:bg-${color}-50`;
            case 'solid':
                return `hover:opacity-90`;
            default:
                return `hover:opacity-80`;
        }
    };

    return (
        <span
            onClick={onClick}
            className={clsx(
                base,
                getVariantStyles(),
                rounded && 'rounded-full',
                radius,
                onClick && 'cursor-pointer hover:shadow-sm',
                getHoverStyles(),
                className
            )}
        >
            {children}
        </span>
    );
};

export default Badge;
