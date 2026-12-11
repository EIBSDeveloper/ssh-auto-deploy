import { FC } from 'react';

interface IconCaretRightProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconCaretRight: FC<IconCaretRightProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" className={className}>
                <path opacity={duotone ? '0.5' : '1'} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="m9 5l6 7l-6 7" />
            </svg>
        </>
    );
};

export default IconCaretRight;
