// src/components/Icon/IconFilter.tsx
import React from 'react';

interface IconProps {
    className?: string;
    onClick?: () => void;
}

const IconFilter = ({ className = "w-5 h-5", onClick }: IconProps) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            onClick={onClick}
        >
            <polygon points="22 3 2 3 10 13 10 21 14 18 14 13 22 3" />
        </svg>
    );
};

export default IconFilter;
