// components/Icon/IconGrid.tsx
import { FC } from 'react';

interface IconGridProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconGrid: FC<IconGridProps> = ({ className, fill = false, duotone = true }) => {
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
                    <rect
                        x="3"
                        y="3"
                        width="7"
                        height="7"
                        rx="1"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <rect
                        opacity={duotone ? '0.5' : '1'}
                        x="14"
                        y="3"
                        width="7"
                        height="7"
                        rx="1"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <rect
                        opacity={duotone ? '0.5' : '1'}
                        x="3"
                        y="14"
                        width="7"
                        height="7"
                        rx="1"
                        stroke="currentColor"
                        strokeWidth="1.5"
                    />
                    <rect
                        opacity={duotone ? '0.5' : '1'}
                        x="14"
                        y="14"
                        width="7"
                        height="7"
                        rx="1"
                        stroke="currentColor"
                        strokeWidth="1.5"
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
                    <rect
                        x="3"
                        y="3"
                        width="7"
                        height="7"
                        rx="1.5"
                        fill="currentColor"
                    />
                    <rect
                        opacity={duotone ? '0.5' : '1'}
                        x="14"
                        y="3"
                        width="7"
                        height="7"
                        rx="1.5"
                        fill="currentColor"
                    />
                    <rect
                        opacity={duotone ? '0.5' : '1'}
                        x="3"
                        y="14"
                        width="7"
                        height="7"
                        rx="1.5"
                        fill="currentColor"
                    />
                    <rect
                        opacity={duotone ? '0.5' : '1'}
                        x="14"
                        y="14"
                        width="7"
                        height="7"
                        rx="1.5"
                        fill="currentColor"
                    />
                </svg>
            )}
        </>
    );
};

export default IconGrid;
