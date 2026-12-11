import { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import config from '../config';

const FaviconUpdater = () => {
    const { settings } = useAuth();

    useEffect(() => {
        if (settings?.favicon) {
            const faviconUrl = settings.favicon.startsWith('http')
                ? settings.favicon
                : `${config.storageUrl}/${settings.favicon}`;

            // Update standard favicon
            let link = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.head.appendChild(link);
            }
            link.href = faviconUrl;
            link.type = 'image/png';

            // Update apple touch icon
            let appleLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement;
            if (!appleLink) {
                appleLink = document.createElement('link');
                appleLink.rel = 'apple-touch-icon';
                document.head.appendChild(appleLink);
            }
            appleLink.href = faviconUrl;

            console.log('Favicon updated to:', faviconUrl);
        }
    }, [settings]);

    return null;
};

export default FaviconUpdater;
