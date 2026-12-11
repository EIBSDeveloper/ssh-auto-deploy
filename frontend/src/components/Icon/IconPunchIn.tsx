import { FC } from 'react';

interface IconPunchInProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconPunchIn: FC<IconPunchInProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            className={className}
        >
            {/* Punch In Icon - Check-in/Login */}
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
                {/* Circular arrow for check-in */}
                <path
                    d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.5"
                />
                {/* Arrow pointing into a door/person */}
                <path
                    d="M12 6v6l3 3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M16 12h-4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.5"
                />
                {/* Clock element for time tracking */}
                <circle cx="12" cy="12" r="1.5" fill="currentColor" opacity="0.3"/>
            </g>
        </svg>
    );
};

export default IconPunchIn;
