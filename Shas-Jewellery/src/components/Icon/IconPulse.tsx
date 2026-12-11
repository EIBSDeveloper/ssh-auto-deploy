import { FC } from 'react';

interface IconPulseProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconPulse: FC<IconPulseProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" className={className}>
            <path opacity={duotone ? '0.5' : '1'} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12h4l3 7l4-14l3 7h4" />
        </svg>
    );
};

export default IconPulse;


