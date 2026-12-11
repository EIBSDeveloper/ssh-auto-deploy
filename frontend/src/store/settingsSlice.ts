import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Settings {
    title: string;
    logo: string | null;
    favicon: string | null;
    website_url?: string;
    mobile?: string;
    email?: string;
    address?: string;
    date_format?: string;
}

interface SettingsState {
    settings: Settings | null;
}

const initialState: SettingsState = {
    settings: null,
};

const settingsSlice = createSlice({
    name: 'settings',
    initialState,
    reducers: {
        setSettings: (state, action: PayloadAction<Settings>) => {
            state.settings = action.payload;
        },
        updateSettings: (state, action: PayloadAction<Partial<Settings>>) => {
            if (state.settings) {
                state.settings = { ...state.settings, ...action.payload };
            } else {
                state.settings = action.payload as Settings;
            }
        },
        clearSettings: (state) => {
            state.settings = null;
        },
    },
});

export const { setSettings, updateSettings, clearSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
