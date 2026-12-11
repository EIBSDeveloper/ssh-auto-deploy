// store/permissionsSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface PermissionsState {
    permissions: {
        role_id: number | null;
        role_name: string | null;
        permissions: string[];
        permission_version: number;
        status: number;
    } | null;
}

const loadPermissionsFromStorage = (): PermissionsState['permissions'] => {
    try {
        const stored = localStorage.getItem('permissions');
        if (stored) {
            const parsed = JSON.parse(stored);
            // Validate that the stored permissions have the correct structure
            if (parsed && typeof parsed === 'object' && Array.isArray(parsed.permissions)) {
                return parsed;
            }
        }
    } catch (error) {
        console.error('Failed to load permissions from storage:', error);
    }

    // Return default permissions if nothing is stored
    return null; //  Return null instead of object with null values
};

const initialState: PermissionsState = {
    permissions: loadPermissionsFromStorage()
};

const permissionsSlice = createSlice({
    name: 'permissions',
    initialState,
    reducers: {
        setPermissions: (state, action: PayloadAction<PermissionsState['permissions']>) => {
            state.permissions = action.payload;
            // Also save to localStorage
            if (action.payload) {
                localStorage.setItem('permissions', JSON.stringify(action.payload));
            } else {
                localStorage.removeItem('permissions');
            }
        },
        clearPermissions: (state) => {
            state.permissions = null; //  Set to null instead of object
            localStorage.removeItem('permissions');
        },
        updatePermissionVersion: (state, action: PayloadAction<number>) => {
            if (state.permissions) {
                state.permissions.permission_version = action.payload;
                localStorage.setItem('permissions', JSON.stringify(state.permissions));
            }
        }
    }
});

export const { setPermissions, clearPermissions, updatePermissionVersion } = permissionsSlice.actions;
export default permissionsSlice.reducer;
