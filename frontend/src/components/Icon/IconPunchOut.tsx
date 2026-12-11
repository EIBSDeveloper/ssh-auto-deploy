import { FC } from 'react';

interface IconPunchOutProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconPunchOut: FC<IconPunchOutProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            {/* Punch Out Icon - Check-out/Logout */}
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Circular arrow for check-out */}
                <path
                    d="M12 22C17.523 22 22 17.523 22 12S17.523 2 12 2 2 6.477 2 12"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.5"
                />
                {/* Arrow pointing out from a door/person */}
                <path
                    d="M12 18v-6l-3-3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M8 12h4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.5"
                />
                {/* Door/exit element */}
                <path
                    d="M12 12l3 3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.3"
                />
            </g>
        </svg>
    );
};

export default IconPunchOut;
