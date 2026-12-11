// store/authSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
    id: number;
    branch_id: number;
    role_id: number;
    staff_id: number;
    name: string;
    email: string;
    hr_policy?: number;
    staff?: {
        id: number;
        staff_name: string;
        staff_email: string;
        staff_pic: string | null;
        staff_mobile: string;
        status: number;
        hr_policy?: number;
    };
}

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
}

const getUserFromStorage = (): User | null => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        try {
            return JSON.parse(userStr);
        } catch {
            return null;
        }
    }
    return null;
};

const initialState: AuthState = {
    user: getUserFromStorage(),
    token: localStorage.getItem('token'),
    isAuthenticated: !!localStorage.getItem('token'),
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (state, action: PayloadAction<{ user: User; token: string }>) => {
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.isAuthenticated = true;
            localStorage.setItem('token', action.payload.token);
            localStorage.setItem('user', JSON.stringify(action.payload.user));
        },

        updateUser: (state, action: PayloadAction<any>) => {
            if (state.user) {
                const updatedUser = {
                    ...state.user,
                    ...action.payload,
                    staff: {
                        ...state.user.staff,
                        ...action.payload,
                        ...(action.payload?.staff || {}),
                    }
                };

                if (action.payload.hr_policy !== undefined) {
                    updatedUser.staff = {
                        ...updatedUser.staff,
                        hr_policy: action.payload.hr_policy
                    };
                }

                state.user = updatedUser;
                localStorage.setItem('user', JSON.stringify(updatedUser));
            } else {
                state.user = action.payload;
                localStorage.setItem('user', JSON.stringify(action.payload));
            }
            state.isAuthenticated = true;
        },

        logout: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        },
    },
});

export const { setCredentials, logout, updateUser } = authSlice.actions;
export default authSlice.reducer;
