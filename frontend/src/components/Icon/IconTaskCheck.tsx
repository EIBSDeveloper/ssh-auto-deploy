// src/components/Icon/IconTaskCheck.tsx
import { FC } from 'react';

interface IconTaskCheckProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTaskCheck: FC<IconTaskCheckProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Task/Checklist icon */}
                <path
                    d="M7 5C7 4.44772 7.44772 4 8 4H16C16.5523 4 17 4.44772 17 5V6C17 6.55228 16.5523 7 16 7H8C7.44772 7 7 6.55228 7 6V5Z"
                    stroke="currentColor"
                />
                <path
                    d="M4 8C4 7.44772 4.44772 7 5 7H19C19.5523 7 20 7.44772 20 8V19C20 20.1046 19.1046 21 18 21H6C4.89543 21 4 20.1046 4 19V8Z"
                    stroke="currentColor"
                    opacity="0.5"
                />
                {/* Large checkmark */}
                <path
                    d="M8 14L11 17L16 10"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                />
                {/* Small circle with check */}
                <g transform="translate(15, 3)">
                    <circle cx="3" cy="3" r="3.5" stroke="currentColor" fill="currentColor" strokeWidth="1.5" />
                    <path
                        d="M1.5 3L2.5 4L4.5 2"
                        stroke="white"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                    />
                </g>
            </g>
        </svg>
    );
};

export default IconTaskCheck;
