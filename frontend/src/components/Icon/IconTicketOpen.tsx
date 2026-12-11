// src/components/Icon/IconTickCircle.tsx
import { FC } from 'react';

interface IconTickCircleProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTickCircle: FC<IconTickCircleProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Circle */}
                <circle cx="12" cy="12" r="10" stroke="currentColor" opacity="0.3" />

                {/* Checkmark inside circle */}
                <path
                    d="M8 12L11 15L16 9"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                />

                {/* Small decorative dots */}
                <circle cx="12" cy="12" r="4" stroke="currentColor" opacity="0.1" fill={fill ? "currentColor" : "none"} />
            </g>
        </svg>
    );
};

export default IconTickCircle;
