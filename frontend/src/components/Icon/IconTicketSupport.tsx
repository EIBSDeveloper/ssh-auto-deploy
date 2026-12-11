// src/components/Icon/IconTicketSupport.tsx
import { FC } from 'react';

interface IconTicketSupportProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTicketSupport: FC<IconTicketSupportProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Support ticket with headset */}
                <path
                    d="M2 9C2 7.11438 2 6.17157 2.58579 5.58579C3.17157 5 4.11438 5 6 5H18C19.8856 5 20.8284 5 21.4142 5.58579C22 6.17157 22 7.11438 22 9V15C22 16.8856 22 17.8284 21.4142 18.4142C20.8284 19 19.8856 19 18 19H6C4.11438 19 3.17157 19 2.58579 18.4142C2 17.8284 2 16.8856 2 15V9Z"
                    stroke="currentColor"
                />
                {/* Headset icon */}
                <path
                    d="M8 14.5C8 15.8807 9.11929 17 10.5 17H12"
                    stroke="currentColor"
                    strokeLinecap="round"
                />
                <path
                    d="M16 14.5C16 15.8807 14.8807 17 13.5 17H12"
                    stroke="currentColor"
                    strokeLinecap="round"
                />
                <circle
                    cx="12"
                    cy="12"
                    r="2"
                    stroke="currentColor"
                    opacity="0.5"
                />
                {/* Question mark */}
                <path
                    d="M12 8V9M12 13V13.5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                    opacity="0.6"
                />
            </g>
        </svg>
    );
};

export default IconTicketSupport;
