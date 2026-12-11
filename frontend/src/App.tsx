// App.tsx - Fixed Version
import { PropsWithChildren, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IRootState } from './store';
import { toggleRTL, toggleTheme, toggleLocale, toggleMenu, toggleLayout, toggleAnimation, toggleNavbar, toggleSemidark } from './store/themeConfigSlice';
import store from './store';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { settingsService } from './services/settingsService';
import { useAuth } from './hooks/useAuth';
import { usePermissions } from './hooks/usePermissions';
import HRPolicyModal from './modals/HRPolicyModal';
import api from './api/axios';
import { updateUser } from './store/authSlice';

function App({ children }: PropsWithChildren) {
    const { refreshPermissions } = usePermissions();
    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const dispatch = useDispatch();
    const { token, isAuthenticated, user } = useAuth();
    const [settingsLoaded, setSettingsLoaded] = useState(true);
    const [showHRPolicy, setShowHRPolicy] = useState(false);
    const [hrPolicyContent, setHrPolicyContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [hasCheckedPolicy, setHasCheckedPolicy] = useState(false);
    const [isUserLoaded, setIsUserLoaded] = useState(false);

    useEffect(() => {
        dispatch(toggleTheme(localStorage.getItem('theme') || themeConfig.theme));
        dispatch(toggleMenu(localStorage.getItem('menu') || themeConfig.menu));
        dispatch(toggleLayout(localStorage.getItem('layout') || themeConfig.layout));
        dispatch(toggleRTL(localStorage.getItem('rtlClass') || themeConfig.rtlClass));
        dispatch(toggleAnimation(localStorage.getItem('animation') || themeConfig.animation));
        dispatch(toggleNavbar(localStorage.getItem('navbar') || themeConfig.navbar));
        dispatch(toggleLocale(localStorage.getItem('i18nextLng') || themeConfig.locale));
        dispatch(toggleSemidark(localStorage.getItem('semidark') || themeConfig.semidark));
    }, [dispatch]);

    // Check HR Policy - Only runs when user is fully loaded
    const checkHRPolicy = async () => {
        // Skip if already checked or no user
        if (hasCheckedPolicy || !user) {
            setIsLoading(false);
            return;
        }

        try {
            // Check if user has accepted HR policy
            const hasAccepted = user?.hr_policy === 1 || user?.staff?.hr_policy === 1;

            console.log('HR Policy Check:', {
                userHrPolicy: user?.hr_policy,
                staffHrPolicy: user?.staff?.hr_policy,
                hasAccepted
            });

            // Only show modal if NOT accepted
            if (!hasAccepted) {
                const response = await api.get('/staffs/general_details');
                if (response.data.status === 200) {
                    setHrPolicyContent(response.data.hr_policy || '');
                    setShowHRPolicy(true);
                }
            } else {
                setShowHRPolicy(false);
            }
        } catch (error) {
            console.error('Error checking HR policy:', error);
            setShowHRPolicy(false);
        } finally {
            setHasCheckedPolicy(true);
            setIsLoading(false);
        }
    };

    // Handle Accept
    const handleHRPolicyAccept = async () => {
        try {
            const response = await api.post('/staff/update-hr-policy', {
                hr_policy: true
            });

            if (response.data.status === 200) {
                // Update Redux
                dispatch(updateUser({
                    hr_policy: 1,
                    staff: {
                        ...user?.staff,
                        hr_policy: 1
                    }
                }));

                // Close modal
                setShowHRPolicy(false);
                setHasCheckedPolicy(true);
            }
        } catch (error: any) {
            console.error('Error accepting HR Policy:', error);
        }
    };

    // Main effect - runs when user changes (login/logout)
    useEffect(() => {
        // Reset on logout
        if (!token || !isAuthenticated) {
            setSettingsLoaded(true);
            setIsLoading(false);
            setHasCheckedPolicy(false);
            setShowHRPolicy(false);
            setIsUserLoaded(false);
            return;
        }

        // Only check when user exists
        if (user) {
            setIsUserLoaded(true);
            const loadData = async () => {
                try {
                    setSettingsLoaded(false);
                    await settingsService.fetchAndUpdateSettings();
                    // Check HR policy only if not checked yet
                    if (!hasCheckedPolicy) {
                        await checkHRPolicy();
                    }
                } catch (error) {
                    console.error('Error loading data:', error);
                } finally {
                    setSettingsLoaded(true);
                }
            };
            refreshPermissions();
            loadData();
        } else {
            // User not loaded yet
            setIsUserLoaded(false);
        }
    }, [token, isAuthenticated, user]);

    // Loading state - only show if user is authenticated but still loading
    if (!settingsLoaded && token && isAuthenticated && !user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div
            className={`${(store.getState().themeConfig.sidebar && 'toggle-sidebar') || ''} ${themeConfig.menu} ${themeConfig.layout} ${
                themeConfig.rtlClass
            } main-section antialiased relative font-nunito text-sm font-normal`}
        >
            {children}
            <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnHover
                draggable
                theme={themeConfig.theme === 'dark' ? 'dark' : 'light'}
            />
            {/* Only show modal when user is loaded and authenticated */}
            {isUserLoaded && (
                <HRPolicyModal
                    open={showHRPolicy}
                    onClose={() => {}}
                    onAccept={handleHRPolicyAccept}
                    policyContent={hrPolicyContent}
                />
            )}
        </div>
    );
}

export default App;
