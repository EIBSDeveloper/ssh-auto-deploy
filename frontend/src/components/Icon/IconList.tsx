// components/Icon/IconList.tsx
import { FC } from 'react';

interface IconListProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconList: FC<IconListProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <>
            {!fill ? (
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={className}
                >
                    <path
                        d="M8 6H21"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                    <path
                        opacity={duotone ? '0.5' : '1'}
                        d="M8 12H21"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                    <path
                        opacity={duotone ? '0.5' : '1'}
                        d="M8 18H21"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                    <path
                        d="M3 6H3.008"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                    <path
                        opacity={duotone ? '0.5' : '1'}
                        d="M3 12H3.008"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                    <path
                        opacity={duotone ? '0.5' : '1'}
                        d="M3 18H3.008"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                </svg>
            ) : (
                <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={className}
                >
                    <path
                        d="M9 6H21"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                    <path
                        opacity={duotone ? '0.5' : '1'}
                        d="M9 12H21"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                    <path
                        opacity={duotone ? '0.5' : '1'}
                        d="M9 18H21"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                    <circle
                        cx="4"
                        cy="6"
                        r="1.5"
                        fill="currentColor"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <circle
                        opacity={duotone ? '0.5' : '1'}
                        cx="4"
                        cy="12"
                        r="1.5"
                        fill="currentColor"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <circle
                        opacity={duotone ? '0.5' : '1'}
                        cx="4"
                        cy="18"
                        r="1.5"
                        fill="currentColor"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                </svg>
            )}
        </>
    );
};

export default IconList;
