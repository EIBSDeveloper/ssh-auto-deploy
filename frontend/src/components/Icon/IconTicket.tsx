// src/components/Icon/IconTicket.tsx
import { FC } from 'react';

interface IconTicketProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTicket: FC<IconTicketProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Ticket body */}
                <path
                    d="M2 9C2 7.11438 2 6.17157 2.58579 5.58579C3.17157 5 4.11438 5 6 5H18C19.8856 5 20.8284 5 21.4142 5.58579C22 6.17157 22 7.11438 22 9V10C20.8954 10 20 10.8954 20 12C20 13.1046 20.8954 14 22 14V15C22 16.8856 22 17.8284 21.4142 18.4142C20.8284 19 19.8856 19 18 19H6C4.11438 19 3.17157 19 2.58579 18.4142C2 17.8284 2 16.8856 2 15V14C3.10457 14 4 13.1046 4 12C4 10.8954 3.10457 10 2 10V9Z"
                    stroke="currentColor"
                />
                {/* Ticket stub / perforation */}
                <path
                    d="M8 5V19"
                    stroke="currentColor"
                    strokeDasharray="2 4"
                    opacity="0.4"
                />
                {/* Star/checkmark on ticket */}
                <path
                    d="M12 9L13.5 11.5L16.5 12L13.5 12.5L12 15L10.5 12.5L7.5 12L10.5 11.5L12 9Z"
                    fill={fill ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeLinejoin="round"
                    opacity="0.7"
                />
            </g>
        </svg>
    );
};

export default IconTicket;
