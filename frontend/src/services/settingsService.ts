// services/settingsService.ts
import api from '../api/axios';
import store from '../store';
import { setSettings } from '../store/settingsSlice';
import { setSiteTitle } from '../store/themeConfigSlice';
import config from '../config';

let fetchingSettings = false; // Prevent concurrent calls

export const settingsService = {
    // Fetch settings from API and update Redux and localStorage
    async fetchAndUpdateSettings() {
        // Prevent multiple concurrent calls
        if (fetchingSettings) {
            console.log('Settings fetch already in progress, skipping...');
            return null;
        }

        try {
            fetchingSettings = true;
            const token = localStorage.getItem('token');
            if (!token) {
                console.log('No token found, skipping settings fetch');
                return null;
            }

            const response = await api.get('/general_settings');
            const settings = response.data;

            // Update Redux store
            store.dispatch(setSettings(settings));

            // Update localStorage
            localStorage.setItem('settings', JSON.stringify(settings));

            // Update site title if exists
            if (settings.title) {
                store.dispatch(setSiteTitle(settings.title));
            }

            // Update favicon
            if (settings.favicon) {
                const faviconUrl = settings.favicon.startsWith('http')
                    ? settings.favicon
                    : `${config.storageUrl}/${settings.favicon}`;

                const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
                if (link) {
                    link.href = faviconUrl;
                }

                const appleLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement;
                if (appleLink) {
                    appleLink.href = faviconUrl;
                }
            }

            return settings;
        } catch (error: any) {
            console.error('Failed to fetch settings:', error);

            if (error?.response?.status === 401) {
                console.log('Unauthorized, clearing settings');
                localStorage.removeItem('settings');
                store.dispatch(setSettings(null as any));
            }

            throw error;
        } finally {
            fetchingSettings = false;
        }
    },

    // Update settings and refresh
    // services/settingsService.ts - Update the updateSettings method
    async updateSettings(formData: FormData) {
        try {
            const response = await api.post('/general_settings_update', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            // After successful update, fetch fresh settings
            if (response.data.status || response.data.data) {
                const freshSettings = await this.fetchAndUpdateSettings();
                return { ...response.data, freshSettings };
            }

            return response.data;
        } catch (error) {
            console.error('Failed to update settings:', error);
            throw error;
        }
    }
};
