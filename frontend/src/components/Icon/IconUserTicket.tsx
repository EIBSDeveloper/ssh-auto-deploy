// src/components/Icon/IconUserTicket.tsx
import { FC } from 'react';

interface IconUserTicketProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconUserTicket: FC<IconUserTicketProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* User circle */}
                <circle
                    cx="12"
                    cy="8"
                    r="4"
                    stroke="currentColor"
                />
                {/* User body */}
                <path
                    d="M5.5 20C5.5 16.6863 8.41015 14 12 14C15.5899 14 18.5 16.6863 18.5 20"
                    stroke="currentColor"
                    strokeLinecap="round"
                />
                {/* Ticket badge */}
                <path
                    d="M16 2L18.5 4.5L16 7"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.6"
                />
                <path
                    d="M19 4H16.5C15.3954 4 14.5 4.89543 14.5 6V8"
                    stroke="currentColor"
                    strokeLinecap="round"
                    opacity="0.4"
                />
                {/* Ticket icon on user */}
                <rect
                    x="17"
                    y="9"
                    width="5"
                    height="3.5"
                    rx="0.5"
                    stroke="currentColor"
                    opacity="0.5"
                />
                <path
                    d="M18 10.5L20 10.5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    opacity="0.6"
                />
                <path
                    d="M18 11.5L19.5 11.5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    opacity="0.6"
                />
            </g>
        </svg>
    );
};

export default IconUserTicket;
