// src/components/Icon/IconTaskNew.tsx
import { FC } from 'react';

interface IconTaskNewProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTaskNew: FC<IconTaskNewProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Document with plus */}
                <path
                    d="M6 4H14L18 8V19C18 20.1046 17.1046 21 16 21H8C6.89543 21 6 20.1046 6 19V4Z"
                    stroke="currentColor"
                />
                <path
                    d="M14 4V8H18"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    opacity="0.5"
                />
                {/* Plus in a circle */}
                <g transform="translate(13, 13)">
                    <circle cx="3" cy="3" r="5" stroke="currentColor" fill="white" strokeWidth="1.5" />
                    <path
                        d="M3 0.5V5.5M0.5 3H5.5"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="2"
                    />
                </g>
            </g>
        </svg>
    );
};

export default IconTaskNew;
