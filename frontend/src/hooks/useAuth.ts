import { useSelector, useDispatch } from 'react-redux';
import type { IRootState } from '../store';
import { logout } from '../store/authSlice';
import { clearSettings } from '../store/settingsSlice';
import { clearPermissions } from '../store/permissionsSlice';

export const useAuth = () => {
    const dispatch = useDispatch();
    const { user, token, isAuthenticated } = useSelector((state: IRootState) => state.auth);
    const { settings } = useSelector((state: IRootState) => state.settings);
    const { permissions } = useSelector((state: IRootState) => state.permissions);

    // Permission helper functions
    const hasPermission = (permission: string): boolean => {
        if (!permissions?.permissions) return false;
        return permissions.permissions.includes(permission);
    };

    const hasAnyPermission = (permissionList: string[]): boolean => {
        if (!permissions?.permissions) return false;
        return permissionList.some(permission => permissions.permissions.includes(permission));
    };

    const hasAllPermissions = (permissionList: string[]): boolean => {
        if (!permissions?.permissions) return false;
        return permissionList.every(permission => permissions.permissions.includes(permission));
    };

    const getAllPermissions = (): string[] => {
        return permissions?.permissions || [];
    };

    const canViewMenu = (menuKey: string): boolean => {
        if (!permissions?.permissions) return false;
        return permissions.permissions.some(perm => perm.startsWith(menuKey));
    };

    const getMenuActions = (menuKey: string): string[] => {
        if (!permissions?.permissions) return [];
        return permissions.permissions
            .filter(perm => perm.startsWith(menuKey))
            .map(perm => perm.split('.')[1]);
    };

    const handleLogout = () => {
        dispatch(logout());
        dispatch(clearSettings());
        dispatch(clearPermissions());

        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('settings');
        localStorage.removeItem('permissions');
    };

    return {
        user,
        token,
        isAuthenticated,
        settings,
        permissions,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        getAllPermissions,
        canViewMenu,
        getMenuActions,
        isAdmin: permissions?.role_name === 'Admin',
        logout: handleLogout,
    };
};
