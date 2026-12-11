import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useMatches } from 'react-router-dom';
import { IRootState } from '../../store';
import { toggleSidebar } from '../../store/themeConfigSlice';
import Dropdown from '../Dropdown';
import IconMenu from '../Icon/IconMenu';
import IconSearch from '../Icon/IconSearch';
import IconXCircle from '../Icon/IconXCircle';
import IconInfoCircle from '../Icon/IconInfoCircle';
import IconBellBing from '../Icon/IconBellBing';
import IconUser from '../Icon/IconUser';
import IconMail from '../Icon/IconMail';
import IconLockDots from '../Icon/IconLockDots';
import IconLogout from '../Icon/IconLogout';
import ThemeToggle from '../ThemeToggle';
import shasLogo from "../../assets/images/shas-Logo.png";
import type { RouteObject } from "react-router-dom";
import { useSettings } from '../../context/SettingsContext';

import ViewAdmin from '../viewadmin';
import { orderApi } from '../../api/orderApi';
import { notificationApi } from '../../api/notificationApi';

import { authApi } from '../../api/authApi';
import { BACKEND_URL } from '../../api/axiosInstance';

type RouteHandle = {
    title?: string;
};

interface HeaderProps {
    user: any;
    onRefreshUser: () => void;
}

const Header = ({ user, onRefreshUser }: HeaderProps) => {
    const { logoUrl } = useSettings();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const location = useLocation();
    const matches = useMatches() as Array<{
        handle?: RouteHandle;
    }>;

    const [dynamicTitle, setDynamicTitle] = useState<string | null>(null);

    useEffect(() => {
        const handleCustomTitle = (e: any) => {
            if (e.detail) {
                setDynamicTitle(e.detail);
            } else {
                setDynamicTitle(null);
            }
        };
        window.addEventListener('setPageTitle', handleCustomTitle);
        return () => window.removeEventListener('setPageTitle', handleCustomTitle);
    }, []);

    const title = dynamicTitle || matches.at(-1)?.handle?.title;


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

    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const dispatch = useDispatch();

    const [notifications, setNotifications] = useState<any[]>([]);

    const fetchNotifications = async () => {
        try {
            const res = await notificationApi.getAllNotifications();
            if (res.success && Array.isArray(res.data)) {
                setNotifications(res.data.slice(0, 5));
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchNotifications();

        // Listen for order updates to refresh notifications
        window.addEventListener('ordersUpdated', fetchNotifications);
        return () => window.removeEventListener('ordersUpdated', fetchNotifications);
    }, []);

    const removeNotification = (value: number) => {
        setNotifications(notifications.filter((n) => n.id !== value));
    };

    const handleReadAll = async () => {
        try {
            await notificationApi.markAllAsRead();
            fetchNotifications();
        } catch (err) {
            console.error(err);
        }
    };

    const handleClearAll = async () => {
        try {
            await notificationApi.clearAll();
            setNotifications([]);
        } catch (err) {
            console.error(err);
        }
    };

    const unreadCount = notifications.filter(n => !n.is_read).length;


    return (
        <>
            <header className={`z-40 w-full max-w-full ${themeConfig.semidark && themeConfig.menu === 'horizontal' ? 'dark' : ''}`}>
                <div className="shadow-sm">
                    <div className="relative bg-[#F8FAFC] flex w-full items-center px-1.5 py-4.5 xs:px-1 sm:px-1 dark:bg-black">
                        <div className="horizontal-logo flex lg:hidden justify-between items-center mr-0 lg:mr-2">
                            <Link to="/" className="main-logo flex items-center shrink-0">
                                <img className="w-32 h-10 flex-none object-contain" src={logoUrl || shasLogo} alt="logo" />
                                <span className="text-2xl ltr:ml-1.5 rtl:mr-1.5  font-semibold  align-middle hidden md:inline dark:text-surface-light transition-all duration-300"></span>
                            </Link>
                            <button
                                type="button"
                                className="collapse-icon flex-none dark:text-[#d0d2d6] hover:text-primary dark:hover:text-primary flex lg:hidden ltr:ml-2 rtl:mr-2 p-2 rounded-full bg-surface-light/40 dark:bg-dark/40 hover:bg-surface-light/90 dark:hover:bg-dark/60"
                                onClick={() => {
                                    dispatch(toggleSidebar());
                                }}
                            >
                                <IconMenu className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex items-center justify-between w-full ml-2 lg:ml-6 md:ml-4 sm:ml-3 xs:ml-3 mr-2 lg:mr-6 md:mr-4 sm:mr-3 xs:mr-3">
                            <div className="flex-1 flex justify-center sm:justify-start xs:justify-start">
                                <div className="text-left">
                                    <h2 className="text-2xl font-bold font-sans text-slate-900 dark:text-white leading-tight">
                                        {title}
                                    </h2>
                                    {/* <span className="text-xs text-slate-500 dark:text-slate-400">

                                </span> */}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {/* <div className="">
                                <form
                                    className={`${search && '!block'} sm:relative absolute inset-x-0 sm:top-0 top-1/2 sm:translate-y-0 -translate-y-1/2 sm:mx-0 mx-4 z-10 sm:block hidden`}
                                    onSubmit={() => setSearch(false)}
                                >
                                    <div className="relative">
                                        <input
                                            type="text"
                                            className="form-input ltr:pl-9 rtl:pr-9 ltr:sm:pr-4 rtl:sm:pl-4 ltr:pr-9 rtl:pl-9 peer sm:bg-transparent bg-gray-100 placeholder:tracking-widest"
                                            placeholder="Search..."
                                        />
                                        <button type="button" className="absolute w-9 h-9 inset-0 ltr:right-auto rtl:left-auto appearance-none peer-focus:text-primary">
                                            <IconSearch className="mx-auto" />
                                        </button>
                                        <button type="button" className="hover:opacity-80 sm:hidden block absolute top-1/2 -translate-y-1/2 ltr:right-2 rtl:left-2" onClick={() => setSearch(false)}>
                                            <IconXCircle />
                                        </button>
                                    </div>
                                </form>
                                <button
                                    type="button"
                                    onClick={() => setSearch(!search)}
                                    className="search_btn sm:hidden p-2 rounded-full bg-surface-light/40 dark:bg-dark/40 hover:bg-surface-light/90 dark:hover:bg-dark/60"
                                >
                                    <IconSearch className="w-4.5 h-4.5 mx-auto dark:text-[#d0d2d6]" />
                                </button>
                            </div> */}
                                {/* <div>
                                <ThemeToggle/>
                            </div> */}
                                <div className="dropdown shrink-0">
                                    <Dropdown
                                        offset={[0, 8]}
                                        placement={`${isRtl ? 'bottom-start' : 'bottom-end'}`}
                                        btnClassName="relative block p-2 rounded-full bg-surface-light/40 dark:bg-dark/40 hover:text-primary hover:bg-surface-light/90 dark:hover:bg-dark/60"
                                        button={
                                            <span>
                                                <IconBellBing />
                                                {unreadCount > 0 && (
                                                    <span className="flex absolute w-3 h-3 ltr:right-0 rtl:left-0 top-0">
                                                        <span className="animate-ping absolute ltr:-left-[3px] rtl:-right-[3px] -top-[3px] inline-flex h-full w-full rounded-full bg-success/50 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full w-[6px] h-[6px] bg-success"></span>
                                                    </span>
                                                )}
                                            </span>
                                        }
                                    >
                                        <ul className="!py-0 text-dark dark:text-surface-dark w-[300px] sm:w-[350px] divide-y dark:divide-white/10">
                                            <li onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center px-4 py-2 justify-between font-semibold">
                                                    <h4 className="text-lg">Notification</h4>
                                                    {unreadCount > 0 ? <span className="badge bg-primary/80">{unreadCount} New</span> : ''}
                                                </div>
                                            </li>
                                            {notifications.length > 0 ? (
                                                <>
                                                    {notifications.map((notification) => {
                                                        return (
                                                            <li key={notification.id} className="dark:text-surface-light/90" onClick={(e) => e.stopPropagation()}>
                                                                <div className="group flex items-center px-4 py-2">
                                                                    <div className="grid place-content-center rounded">
                                                                        <div className="w-12 h-12 relative">
                                                                            <img className="w-12 h-12 rounded-full object-cover" alt="profile" src={`/assets/images/${notification.profile}`} />
                                                                            <span className="bg-success w-2 h-2 rounded-full block absolute right-[6px] bottom-0"></span>
                                                                        </div>
                                                                    </div>
                                                                    <div className="ltr:pl-3 rtl:pr-3 flex flex-auto">
                                                                        <div className="ltr:pr-3 rtl:pl-3">
                                                                            <h6
                                                                                dangerouslySetInnerHTML={{
                                                                                    __html: notification.message,
                                                                                }}
                                                                            ></h6>
                                                                            <span className="text-xs block font-normal dark:text-gray-500">
                                                                                {new Date(notification.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                                                                            </span>
                                                                        </div>
                                                                        <button
                                                                            type="button"
                                                                            className="ltr:ml-auto rtl:mr-auto text-neutral-300 hover:text-danger opacity-0 group-hover:opacity-100"
                                                                            onClick={() => removeNotification(notification.id)}
                                                                        >
                                                                            <IconXCircle />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </li>
                                                        );
                                                    })}
                                                    <li>
                                                        <div className="p-4 flex gap-2">
                                                            <button 
                                                                type="button"
                                                                className="btn btn-primary block w-full btn-small"
                                                                onClick={handleReadAll}
                                                            >
                                                                Read All
                                                            </button>
                                                            <button 
                                                                type="button" 
                                                                className="btn btn-danger block w-full btn-small"
                                                                onClick={handleClearAll}
                                                            >
                                                                Clear All
                                                            </button>
                                                        </div>
                                                    </li>
                                                </>
                                            ) : (
                                                <li onClick={(e) => e.stopPropagation()}>
                                                    <button type="button" className="!grid place-content-center hover:!bg-transparent text-lg min-h-[200px]">
                                                        <div className="mx-auto ring-4 ring-primary/30 rounded-full mb-4 text-primary">
                                                            <IconInfoCircle fill={true} className="w-10 h-10" />
                                                        </div>
                                                        No data available.
                                                    </button>
                                                </li>
                                            )}
                                        </ul>
                                    </Dropdown>
                                </div>
                                <div className="dropdown shrink-0 flex">
                                    <Dropdown
                                        offset={[0, 8]}
                                        placement={`${isRtl ? 'bottom-start' : 'bottom-end'}`}
                                        btnClassName="relative group block"
                                        button={
                                            <img
                                                className="w-9 h-9 rounded-full object-cover saturate-50 group-hover:saturate-100"
                                                src={user?.profile_picture ? `${BACKEND_URL}${user.profile_picture}` : "/assets/images/user-profile.jpeg"}
                                                onError={(e) => {
                                                    (e.currentTarget as HTMLImageElement).src = "/assets/images/user-profile.jpeg";
                                                }}
                                                alt="userProfile"
                                            />
                                        }
                                    >
                                        <ul className="text-dark dark:text-surface-dark !py-2 w-[230px] font-semibold dark:text-surface-light/90">
                                            <li>
                                                <div className="flex items-center px-4 py-4">
                                                    <img
                                                        className="rounded-md w-10 h-10 object-cover"
                                                        src={user?.profile_picture ? `${BACKEND_URL}${user.profile_picture}` : "/assets/images/user-profile.jpeg"}
                                                        onError={(e) => {
                                                            (e.currentTarget as HTMLImageElement).src = "/assets/images/user-profile.jpeg";
                                                        }}
                                                        alt="userProfile"
                                                    />
                                                    <div className="ltr:pl-4 rtl:pr-4 truncate">
                                                        <h4 className="text-base">
                                                            {user?.name || 'Super Admin'}
                                                            <span className="text-xs bg-success-light rounded text-success px-1 ltr:ml-2 rtl:ml-2">Pro</span>
                                                        </h4>
                                                        <button type="button" className="text-black/60 hover:text-primary dark:text-dark-light/60 dark:hover:text-white">
                                                            {user?.email || 'admin@gmail.com'}
                                                        </button>
                                                    </div>
                                                </div>
                                            </li>
                                            <li>
                                                <div
                                                    onClick={() => setIsProfileOpen(true)}
                                                    className="flex ms-3 !py-3 items-center cursor-pointer dark:hover:text-white"
                                                >
                                                    <IconUser className="w-4.5 h-4.5 mr-2" />
                                                    Profile
                                                </div>
                                            </li>
                                            <li className="border-t border-surface-light dark:border-surface-light/10">
                                                <Link to="#" onClick={async (e) => {
                                                    e.preventDefault();
                                                    try {
                                                        await authApi.logout();
                                                    } catch (err) {
                                                        console.error('Logout API failed', err);
                                                    } finally {
                                                        localStorage.removeItem('token');
                                                        localStorage.removeItem('user');
                                                        window.location.href = '/';
                                                    }
                                                }} className="text-danger !py-3">
                                                    <IconLogout className="w-4.5 h-4.5 ltr:mr-2 rtl:ml-2 rotate-90 shrink-0" />
                                                    Sign Out
                                                </Link>
                                            </li>
                                        </ul>
                                    </Dropdown>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>
            <ViewAdmin
				isOpen={isProfileOpen}
				onClose={() => setIsProfileOpen(false)}
				user={user}
				refreshUser={onRefreshUser}
			/>
        </>
    );
};

export default Header;
