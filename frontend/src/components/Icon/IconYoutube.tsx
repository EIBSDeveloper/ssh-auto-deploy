import { FC } from 'react';

interface IconYoutubeProps {
    className?: string;
    fill?: boolean;
    duotone?: boolean;
}

const IconYoutube: FC<IconYoutubeProps> = ({ className, fill = false, duotone = true }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={fill ? 'currentColor' : 'none'}
            stroke={!fill ? 'currentColor' : 'none'}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            {/* YouTube rounded rectangle */}
            <path
                d="M22.54 6.42a2.78 2.78 0 0 0-1.94-1.96C18.88 4 12 4 12 4s-6.88 0-8.6.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 1.96C5.12 20 12 20 12 20s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"
                fill={fill ? 'currentColor' : 'none'}
                stroke={!fill ? 'currentColor' : 'currentColor'}
            />

            {/* Play button */}
            <polygon
                points="10 15 15 12 10 9 10 15"
                fill={fill ? 'white' : 'currentColor'}
            />
        </svg>
    );
};

export default IconYoutube;
