// Header.tsx
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { IRootState } from '../../store';
import { toggleSidebar } from '../../store/themeConfigSlice';
import { logout } from '../../store/authSlice';
import Dropdown from '../Dropdown';
import IconMenu from '../Icon/IconMenu';
import IconUser from '../Icon/IconUser';
import IconLogout from '../Icon/IconLogout';
import Profile1 from '../../assets/images/auth/user.png';
import MyProfile from '../../modals/MyProfile';
import PunchCard from '../../components/PunchCard';
import PolicyModal from '../../modals/PolicyModal';
import api from '../../api/axios';
import config from '../../config';

const Header = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const dropdownRef = useRef<any>(null);
    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const authUser = useSelector((state: any) => state.auth.user);
    const [profileOpen, setProfileOpen] = useState(false);
    const [, forceUpdate] = useState({});

    // ==========================================
    // HR Policy Modal States
    // ==========================================
    const [showPolicyModal, setShowPolicyModal] = useState(false);
    const [policyContent, setPolicyContent] = useState('');
    const [loading, setLoading] = useState(false);

    // ==========================================
    // Punch Card Visibility State
    // ==========================================
    const [disableTask, setDisableTask] = useState(false);
    const [isPunchCardVisible, setIsPunchCardVisible] = useState(true);

    useEffect(() => {
        const selector = document.querySelector('ul.horizontal-menu a[href="' + window.location.pathname + '"]');
        if (selector) {
            selector.classList.add('active');
            const all: any = document.querySelectorAll('ul.horizontal-menu .nav-link.active');
            for (let i = 0; i < all.length; i++) {
                all[0]?.classList.remove('active');
            }
            const ul: any = selector.closest('ul.sub-menu');
            if (ul) {
                let ele: any = ul.closest('li.menu').querySelectorAll('.nav-link');
                if (ele) {
                    ele = ele[0];
                    setTimeout(() => {
                        ele?.classList.add('active');
                    });
                }
            }
        }
    }, [location]);

    const isRtl = useSelector((state: IRootState) => state.themeConfig.rtlClass) === 'rtl' ? true : false;

    const getImageUrl = (imagePath: string | null): string => {
        if (!imagePath) return Profile1;
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `${config.storageUrl}/${imagePath}`;
    };

    const handleSignOut = async () => {
        try {
            await api.post('/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            dispatch(logout());
            navigate('/login');
        }
    };

    const handleProfileUpdate = (updatedUser: any) => {
        forceUpdate({});
    };

    // ==========================================
    // Fetch Attendance Status for Punch Card Visibility
    // ==========================================
    const fetchAttendanceStatus = async () => {
        try {
            const response = await api.get('/staff/attendance-status');
            if (response.data.status === 200) {
                const data = response.data.data;
                // Check if disable_task is true
                if (data.disable_task === true) {
                    setIsPunchCardVisible(false);
                } else {
                    setIsPunchCardVisible(true);
                }
                setDisableTask(data.disable_task || false);
            }
        } catch (error) {
            console.error('Error fetching attendance status:', error);
            // On error, keep punch card visible
            setIsPunchCardVisible(true);
        }
    };

    // ==========================================
    // Handle Policy Click - Fetch and Show Policy
    // ==========================================
    const handlePolicyClick = async () => {
        setLoading(true);
        try {
            const response = await api.get('/staffs/general_details');
            if (response.data.status === 200) {
                setPolicyContent(response.data.hr_policy || '');
                setShowPolicyModal(true);
            } else {
                console.error('Failed to fetch policy');
            }
        } catch (error) {
            console.error('Error fetching HR policy:', error);
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // Handle Policy Accept (if needed)
    // ==========================================
    const handlePolicyAccept = async () => {
        try {
            const response = await api.post('/staff/update-hr-policy', {
                hr_policy: true
            });

            if (response.data.status === 200) {
                setShowPolicyModal(false);
            }
        } catch (error) {
            console.error('Error accepting HR Policy:', error);
        }
    };

    // Get user data from Redux store
    const userName = authUser?.staff?.staff_name || authUser?.name || 'User';
    const userEmail = authUser?.staff?.staff_email || authUser?.email || 'user@email.com';
    const userImage = authUser?.staff?.staff_pic || null;

    // Check if user has permission to view punch card
    const userRole = authUser?.role || authUser?.staff?.role || 'staff';
    const showPunchCard = (userRole === 'staff' || userRole === 'employee' || userRole === 'admin') && isPunchCardVisible;

    // ==========================================
    // Fetch attendance status on mount and periodically
    // ==========================================
    useEffect(() => {
        fetchAttendanceStatus();
        // Refresh every 60 seconds
        const interval = setInterval(fetchAttendanceStatus, 60000);
        return () => clearInterval(interval);
    }, []);

    return (
        <>
            <header className={`z-40 ${themeConfig.semidark && themeConfig.menu === 'horizontal' ? 'dark' : ''}`}>
                <div className="shadow-sm">
                    <div className="relative bg-white flex w-full items-center px-5 py-2.5 dark:bg-black">
                        {/* Logo Section - Mobile */}
                        <div className="horizontal-logo flex lg:hidden justify-between items-center ltr:mr-2 rtl:ml-2">
                            <Link to="/" className="main-logo flex items-center shrink-0">
                                <img className="w-10 ltr:-ml-1 rtl:-mr-1 inline" src="/assets/images/auth/fav_icon.png" alt="logo" />
                                <span className="text-2xl ltr:ml-1.5 rtl:mr-1.5 font-medium align-middle hidden md:inline dark:text-white-light transition-all duration-300">Tesra</span>
                            </Link>
                            <button
                                type="button"
                                className="collapse-icon flex-none dark:text-[#d0d2d6] hover:text-primary dark:hover:text-primary flex lg:hidden ltr:ml-2 rtl:mr-2 p-2 rounded-full bg-white-light/40 dark:bg-dark/40 hover:bg-white-light/90 dark:hover:bg-dark/60"
                                onClick={() => {
                                    dispatch(toggleSidebar());
                                }}
                            >
                                <IconMenu className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Right Section - Punch Card + Profile */}
                        <div className="sm:flex-1 ltr:sm:ml-0 ltr:ml-auto sm:rtl:mr-0 rtl:mr-auto flex items-center justify-end space-x-1.5 lg:space-x-3 rtl:space-x-reverse dark:text-[#d0d2d6]">

                            {/* Punch Card - Only show if visible and not disabled */}
                            {showPunchCard && <PunchCard />}

                            {/* Profile Dropdown */}
                            <div className="dropdown shrink-0 flex">
                                <Dropdown
                                    offset={[0, 8]}
                                    ref={dropdownRef}
                                    placement={`${isRtl ? 'bottom-start' : 'bottom-end'}`}
                                    btnClassName="relative group block"
                                    button={
                                        <img
                                            className="w-9 h-9 rounded-full border-2 border-secondary object-cover saturate-50 group-hover:saturate-100 transition-all duration-300"
                                            src={getImageUrl(userImage)}
                                            alt="userProfile"
                                            key={userImage}
                                        />
                                    }
                                >
                                    <ul className="text-dark dark:text-white-dark !py-0 w-[230px] font-semibold dark:text-white-light/90">
                                        {/* User Info */}
                                        <li>
                                            <div className="flex items-center px-4 py-4">
                                                <img
                                                    className="rounded-full border-2 border-secondary w-10 h-10 object-cover"
                                                    src={getImageUrl(userImage)}
                                                    alt="userProfile"
                                                    key={userImage}
                                                />
                                                <div className="ltr:pl-4 rtl:pr-4 truncate">
                                                    <h4 className="text-base">
                                                        {userName}
                                                    </h4>
                                                    <button type="button" className="text-black/60 hover:text-primary dark:text-dark-light/60 dark:hover:text-white text-sm">
                                                        {userEmail}
                                                    </button>
                                                </div>
                                            </div>
                                        </li>

                                        {/* Profile Menu Item */}
                                        <li
                                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                dropdownRef.current?.close();
                                                setProfileOpen(true);
                                            }}
                                        >
                                            <div className="flex gap-4 items-center px-3 py-2">
                                                <IconUser />
                                                <span className="text-base fw-semibold">
                                                    Profile
                                                </span>
                                            </div>
                                        </li>

                                        {/* ========================================== */}
                                        {/* Policy Menu Item - NEW */}
                                        {/* ========================================== */}
                                        <li
                                            className="hover:bg-rose-700 hover:text-white cursor-pointer"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                dropdownRef.current?.close();
                                                handlePolicyClick();
                                            }}
                                        >
                                            <div className="flex gap-4 items-center px-3 py-2">
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <span className="text-base fw-semibold">
                                                    HR Policy
                                                </span>
                                            </div>
                                        </li>

                                        {/* Sign Out Menu Item */}
                                        <li
                                            className="border-t border-white-light dark:border-white-light/10 hover:bg-rose-700 hover:text-white"
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                dropdownRef.current?.close();
                                                handleSignOut();
                                            }}
                                        >
                                            <div className="flex gap-4 items-center px-3 py-2">
                                                <IconLogout/>
                                                <span className="text-base fw-semibold">Sign Out</span>
                                            </div>
                                        </li>
                                    </ul>
                                </Dropdown>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Profile Modal */}
            <MyProfile
                open={profileOpen}
                onClose={() => setProfileOpen(false)}
                onUpdateSuccess={handleProfileUpdate}
            />

            {/* ========================================== */}
            {/* HR Policy Modal - Show when user clicks Policy */}
            {/* ========================================== */}
            <PolicyModal
                open={showPolicyModal}
                onClose={() => setShowPolicyModal(false)}
                policyContent={policyContent}
            />
        </>
    );
};

export default Header;
