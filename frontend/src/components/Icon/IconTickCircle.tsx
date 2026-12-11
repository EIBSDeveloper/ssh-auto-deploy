import { FC } from 'react';

interface IconTickCircleProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconTickCircle: FC<IconTickCircleProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" className={className}>
            {/* Icon from Solar by 480 Design - https://creativecommons.org/licenses/by/4.0/ */}
            <g fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10" opacity=".5" />
            <path strokeLinecap="round" strokeLinejoin="round" d="m8.5 12.5l2 2l5-5" /></g>
        </svg>
    );
};

export default IconTickCircle;
