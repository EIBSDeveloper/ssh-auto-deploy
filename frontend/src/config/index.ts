interface Config {
    apiUrl: string;
    storageUrl: string;
    appTitle: string;
    appVersion: string;
    isDevelopment: boolean;
    isProduction: boolean;
}

const config: Config = {
    apiUrl: import.meta.env.VITE_API_URL || 'https://webhook-auto-deploy.elysiumproduct.com/api',
    storageUrl: import.meta.env.VITE_STORAGE_URL || 'https://webhook-auto-deploy.elysiumproduct.com/storage',
    appTitle: import.meta.env.VITE_APP_TITLE || 'Laravel',
    appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',
    isDevelopment: import.meta.env.DEV,
    isProduction: import.meta.env.PROD,
};

export default config;

 
