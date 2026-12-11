// src/components/Icon/IconPlayerPause.tsx
import React from 'react';

const IconPlayerPause = ({ className = "w-5 h-5" }) => {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6" y="4" width="4" height="16"></rect>
            <rect x="14" y="4" width="4" height="16"></rect>
        </svg>
    );
};

export default IconPlayerPause;
