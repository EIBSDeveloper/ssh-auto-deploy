// src/components/Icon/IconTickets.tsx
import { FC } from 'react';

interface IconTicketsProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTickets: FC<IconTicketsProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* First ticket */}
                <path
                    d="M3 7C3 5.89543 3.89543 5 5 5H19C20.1046 5 21 5.89543 21 7V10C19.8954 10 19 10.8954 19 12C19 13.1046 19.8954 14 21 14V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V14C4.10457 14 5 13.1046 5 12C5 10.8954 4.10457 10 3 10V7Z"
                    stroke="currentColor"
                />
                {/* Second ticket (overlapping) */}
                <path
                    d="M7 8L17 8"
                    stroke="currentColor"
                    strokeLinecap="round"
                    opacity="0.4"
                />
                <path
                    d="M7 12L15 12"
                    stroke="currentColor"
                    strokeLinecap="round"
                    opacity="0.4"
                />
                <path
                    d="M7 16L13 16"
                    stroke="currentColor"
                    strokeLinecap="round"
                    opacity="0.4"
                />
                {/* Checkmark on first ticket */}
                <path
                    d="M13 8L15 10L18 7"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    opacity="0.6"
                />
            </g>
        </svg>
    );
};

export default IconTickets;
