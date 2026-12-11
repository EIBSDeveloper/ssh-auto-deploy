import React from 'react';
import Tooltip from './Tooltip';
import user from '../assets/images/auth/login_bg.jpg'; // Import default user image

interface AvatarProps {
    src?: string;
    alt?: string;
    name?: string; // for initials
    size?: 'sm' | 'md' | 'lg';
    tooltip?: string;
    defaultImage?: string; // Optional custom default image
    showInitials?: boolean; // Show initials if no image
}

const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
};

const Avatar: React.FC<AvatarProps> = ({
    src,
    alt = 'avatar',
    name,
    size = 'md',
    tooltip,
    defaultImage,
    showInitials = true,
}) => {
    const [imageError, setImageError] = React.useState(false);

    const baseClass = `
        ${sizeClasses[size]}
        rounded-full
        object-cover
        flex items-center justify-center
        bg-gray-200
        border-2 border-white
        ring-2 ring-primary
        relative
        transition-all duration-300
        hover:scale-105
        overflow-hidden
        flex-shrink-0
    `;

    // Determine which image to show
    const getImageSrc = () => {
        if (src && !imageError) {
            return src;
        }
        return defaultImage || user; // Use custom default or default user image
    };

    const imageSrc = getImageSrc();

    // Check if image is valid (has src and no error)
    const hasValidImage = src && !imageError;

    const avatarContent = hasValidImage ? (
        <img
            src={imageSrc}
            alt={alt}
            className={`${baseClass} object-cover`}
            onError={() => setImageError(true)}
            loading="lazy"
        />
    ) : (
        // Show initials or default icon
        <span className={`${baseClass} bg-gray-300 font-medium text-gray-700`}>
            {showInitials && name ? (
                name.slice(0, 2).toUpperCase()
            ) : (
                // Default user icon (SVG)
                <svg className="w-1/2 h-1/2 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
            )}
        </span>
    );

    const avatarElement = tooltip ? (
        <Tooltip content={tooltip}>
            {avatarContent}
        </Tooltip>
    ) : (
        avatarContent
    );

    return avatarElement;
};

export default Avatar;
