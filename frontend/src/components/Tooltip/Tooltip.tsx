// Create a new file: components/Tooltip/Tooltip.tsx
import React, { useState, useRef, useEffect } from 'react';

interface TooltipProps {
    children: React.ReactNode;
    content: string;
    position?: 'top' | 'bottom' | 'left' | 'right';
    maxWidth?: string;
}

const Tooltip: React.FC<TooltipProps> = ({
    children,
    content,
    position = 'top',
    maxWidth = '300px'
}) => {
    const [isVisible, setIsVisible] = useState(false);
    const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);

    const showTooltip = () => setIsVisible(true);
    const hideTooltip = () => setIsVisible(false);

    useEffect(() => {
        if (isVisible && triggerRef.current && tooltipRef.current) {
            const triggerRect = triggerRef.current.getBoundingClientRect();
            const tooltipRect = tooltipRef.current.getBoundingClientRect();

            let top = 0;
            let left = 0;

            switch (position) {
                case 'top':
                    top = triggerRect.top - tooltipRect.height - 8;
                    left = triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2);
                    break;
                case 'bottom':
                    top = triggerRect.bottom + 8;
                    left = triggerRect.left + (triggerRect.width / 2) - (tooltipRect.width / 2);
                    break;
                case 'left':
                    top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
                    left = triggerRect.left - tooltipRect.width - 8;
                    break;
                case 'right':
                    top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
                    left = triggerRect.right + 8;
                    break;
            }

            // Ensure tooltip stays in viewport
            const padding = 10;
            if (left < padding) left = padding;
            if (left + tooltipRect.width > window.innerWidth - padding) {
                left = window.innerWidth - tooltipRect.width - padding;
            }
            if (top < padding) top = padding;
            if (top + tooltipRect.height > window.innerHeight - padding) {
                top = window.innerHeight - tooltipRect.height - padding;
            }

            setTooltipPosition({ top, left });
        }
    }, [isVisible, position]);

    return (
        <div
            ref={triggerRef}
            className="relative inline-block"
            onMouseEnter={showTooltip}
            onMouseLeave={hideTooltip}
        >
            {children}
            {isVisible && content && (
                <div
                    ref={tooltipRef}
                    className="fixed z-[9999] pointer-events-none"
                    style={{
                        top: tooltipPosition.top,
                        left: tooltipPosition.left,
                        maxWidth: maxWidth,
                    }}
                >
                    <div className="bg-black text-white text-sm rounded-lg px-4 py-3 shadow-2xl relative">
                        {/* Arrow */}
                        <div
                            className="absolute w-0 h-0 border-solid border-8 border-transparent"
                            style={{
                                [position === 'top' ? 'bottom' : position === 'bottom' ? 'top' : position === 'left' ? 'right' : 'left']: '-8px',
                                [position === 'top' || position === 'bottom' ? 'left' : 'top']: '50%',
                                transform: 'translateX(-50%)',
                                borderTopColor: position === 'top' ? 'black' : 'transparent',
                                borderBottomColor: position === 'bottom' ? 'black' : 'transparent',
                                borderLeftColor: position === 'left' ? 'black' : 'transparent',
                                borderRightColor: position === 'right' ? 'black' : 'transparent',
                            }}
                        />
                        <div className="whitespace-pre-wrap break-words max-h-[200px] overflow-y-auto">
                            {content}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tooltip;
