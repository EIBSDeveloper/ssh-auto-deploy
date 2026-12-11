import { useSelector, useDispatch } from 'react-redux';
import { IRootState } from '../store';
import { setPermissions, clearPermissions } from '../store/permissionsSlice';
import api from '../api/axios';
import { useEffect } from 'react';

export const usePermissions = () => {
    const dispatch = useDispatch();
    // ✅ Safely access permissions with optional chaining
    const permissionsState = useSelector((state: IRootState) => state.permissions);
    const permissions = permissionsState?.permissions ?? null;

    const hasPermission = (permission: string): boolean => {
        if (!permissions?.permissions) {
            return false;
        }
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
        return permissions.permissions.some(perm => perm.startsWith(`${menuKey}.`));
    };

    const getMenuActions = (menuKey: string): string[] => {
        if (!permissions?.permissions) return [];
        return permissions.permissions
            .filter(perm => perm.startsWith(`${menuKey}.`))
            .map(perm => perm.split('.')[1]);
    };

    // Function to refresh permissions with version checking
    const refreshPermissions = async () => {
        try {
            // ✅ Safely get current version
            let currentVersion = permissions?.permission_version ?? 0;

            if (currentVersion === 0) {
                // Try to load from localStorage
                const storedPermissions = localStorage.getItem('permissions');
                if (storedPermissions) {
                    try {
                        const parsed = JSON.parse(storedPermissions);
                        currentVersion = parsed.permission_version ?? 0;
                        console.log('📦 Loaded version from localStorage:', currentVersion);
                    } catch (e) {
                        console.error('Error parsing stored permissions:', e);
                    }
                }
            }

            console.log('Current permission version:', currentVersion);

            const response = await api.get(`/user/permissions?version=${currentVersion}`);
            console.log('Refresh API Response:', response.data);

            if (response.data.status) {
                // If version matches → do nothing but ensure Redux has data
                if (response.data.match === true) {
                    console.log('✅ Permission version matched. No update needed.');

                    // ✅ If Redux is empty but localStorage has data, load it
                    if (!permissions) {
                        const storedPermissions = localStorage.getItem('permissions');
                        if (storedPermissions) {
                            const parsed = JSON.parse(storedPermissions);
                            dispatch(setPermissions(parsed));
                            return parsed;
                        }
                    }
                    return permissions;
                }

                // If mismatch → update Redux + localStorage
                const updatedPermissions = {
                    role_id: response.data.role_id,
                    role_name: response.data.role_name,
                    permissions: response.data.permissions,
                    permission_version: response.data.permission_version,
                    status: 1
                };

                console.log('🔄 Permissions updated:', updatedPermissions);
                dispatch(setPermissions(updatedPermissions));

                return updatedPermissions;
            }
        } catch (error) {
            console.error('Failed to refresh permissions:', error);
        }
        return null;
    };

    //  Call refreshPermissions once on mount
    useEffect(() => {
        refreshPermissions();
    }, []);

    // Function to check if user has specific role
    const hasRole = (roleId: number): boolean => {
        return permissions?.role_id === roleId;
    };

    // // Function to check if user is admin (role_id = 1)
    const isAdmin = (): boolean => {
        return permissions?.role_id === 0;
    };

    // // Function to check if user has permission to update
    const canUpdate = (): boolean => {
        // Only role_id = 1 can update permissions
        return permissions?.role_id === 0;
    };

    return {
        permissions,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        getAllPermissions,
        canViewMenu,
        getMenuActions,
        refreshPermissions,
        hasRole,
        isAdmin,
        canUpdate,
        isSuperAdmin: permissions?.role_id === 2,
        isManager: permissions?.role_id === 3,
    };
};
