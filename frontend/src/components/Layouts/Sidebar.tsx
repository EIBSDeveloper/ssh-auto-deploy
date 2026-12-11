import PerfectScrollbar from 'react-perfect-scrollbar';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, useLocation } from 'react-router-dom';
import { toggleSidebar } from '../../store/themeConfigSlice';
import AnimateHeight from 'react-animate-height';
import { IRootState } from '../../store';
import { useState, useEffect, useCallback, useRef } from 'react';
import IconCaretsDown from '../Icon/IconCaretsDown';
import IconCaretDown from '../Icon/IconCaretDown';
import IconMenuDashboard from '../Icon/Menu/IconMenuDashboard';
import IconMenuInvoice from '../Icon/Menu/IconMenuInvoice';
import IconMenuUsers from '../Icon/Menu/IconMenuUsers';
import IconMenuBuilding from '../Icon/Menu/IconMenuBuilding';
import IconPhoneCall from '../Icon/IconPhoneCall';
import IconSpeaker from '../Icon/IconSpeaker';
import IconUser from '../Icon/IconUser';
import IconBell from '../Icon/IconBell';
import IconUserCheck from '../Icon/IconUserCheck';
import IconOpenBook from '../Icon/IconOpenBook';
import IconCalendar from '../Icon/IconCalendar';
import IconMenuAcademy from '../Icon/Menu/IconMenuAcademy';
import IconSettings from '../Icon/IconSettings';
import IconMenuSettings from '../Icon/Menu/IconMenuSettings';
import IconCashBanknotes from '../Icon/IconCashBanknotes';
import IconTrendingUp from '../Icon/IconTrendingUp';
import IconMenuSuitcase from '../Icon/Menu/IconMenuSuitcase';
import IconMenuUserShield from '../Icon/Menu/IconMenuUserShield';
import IconMenuBox from '../Icon/Menu/IconMenuBox';
import IconMenuUserGroup from '../Icon/Menu/IconMenuUserGroup';
import IconTicket from '../Icon/IconTicket';
import IconTask from '../Icon/IconTicketSupport';
import IconTaskList from '../Icon/IconTickets';
import IconTaskNew from '../Icon/IconTaskNew';
import IconTaskCheck from '../Icon/IconTaskCheck';
import IconTickCircle from '../Icon/IconTicketOpen';
import IconUserTicket from '../Icon/IconUserTicket';
import { usePermissions } from '../../hooks/usePermissions';
import { useAuth } from '../../hooks/useAuth';
import config from '../../config';
import defaultLogo from '../../assets/images/auth/logo.png';

const Sidebar = () => {
    const [currentMenu, setCurrentMenu] = useState<string>('');
    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const semidark = useSelector((state: IRootState) => state.themeConfig.semidark);
    const location = useLocation();
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const reduxPermissions = useSelector((state: IRootState) => state.permissions.permissions);
    const { hasPermission, isAdmin } = usePermissions();
    const { settings } = useAuth();

    const isAdminUser = isAdmin()
    // Use ref to track previous permissions to avoid infinite loops
    const prevPermissionsRef = useRef<string>();

    // Get logo URL
    const getLogoUrl = () => {
        if (settings?.logo) {
            if (settings.logo.startsWith('http')) {
                return settings.logo;
            }
            return `${config.storageUrl}/${settings.logo}`;
        }
        return defaultLogo;
    };

    // Function to check if a menu should be shown based on permissions
    const hasMenuPermission = useCallback((menuKey: string): boolean => {
        if (isAdminUser) return true;
        return hasPermission(`${menuKey}.view`) ||
               hasPermission(`${menuKey}.create`) ||
               hasPermission(`${menuKey}.edit`) ||
               hasPermission(`${menuKey}.delete`);
    }, [isAdminUser, hasPermission]);

    // Function to check if a child menu item should be shown
    const hasChildPermission = useCallback((childKey: string): boolean => {
        if (isAdminUser) return true;
        return hasPermission(`${childKey}.view`) ||
               hasPermission(`${childKey}.create`) ||
               hasPermission(`${childKey}.edit`) ||
               hasPermission(`${childKey}.delete`);
    }, [isAdminUser, hasPermission]);

    const toggleMenu = (value: string) => {
        setCurrentMenu((oldValue) => {
            return oldValue === value ? '' : value;
        });
    };

    // Auto-expand menu based on current route
    useEffect(() => {
        const currentPath = location.pathname;

        if (currentPath.includes('/manage_marketing') || currentPath.includes('/manage_leads') ||
            currentPath.includes('/manage_remainder') || currentPath.includes('/manage_call_log')) {
            setCurrentMenu('lead_management');
        } else if (currentPath.includes('/manage_schedule') || currentPath.includes('/manage_courses') ||
                   currentPath.includes('/attendance')) {
            setCurrentMenu('training');
        } else if (currentPath.includes('/fees_payments') || currentPath.includes('/manage_expenses')) {
            setCurrentMenu('accounts');
        } else if (currentPath.includes('/general_settings')) {
            setCurrentMenu('settings');
        }
    }, [location.pathname]);

    // Set active class on current route - runs only when route changes
    useEffect(() => {
        const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
        if (selector) {
            document.querySelectorAll('.sidebar ul a').forEach(link => {
                link.classList.remove('active');
            });
            selector.classList.add('active');
            const parentMenu = selector.closest('li.menu');
            if (parentMenu) {
                const button = parentMenu.querySelector('.nav-link');
                if (button) {
                    button.classList.add('active');
                }
            }
        }
    }, [location.pathname]);

    // Handle responsive sidebar
    useEffect(() => {
        if (window.innerWidth < 1024 && themeConfig.sidebar) {
            dispatch(toggleSidebar());
        }
    }, [location, dispatch, themeConfig.sidebar]);

    // Log permissions changes without causing re-renders
    useEffect(() => {
        const currentPerms = JSON.stringify(reduxPermissions);
        if (prevPermissionsRef.current !== currentPerms) {
            console.log('Permissions changed:', reduxPermissions);
            prevPermissionsRef.current = currentPerms;
        }
    }, [reduxPermissions]);

    return (
        <div className={semidark ? 'dark' : ''}>
            <nav
                className={`sidebar fixed min-h-screen h-full top-0 bottom-0 w-[240px] shadow-[5px_0_25px_0_rgba(94,92,154,0.1)] z-50 transition-all duration-300 ${semidark ? 'text-white-dark' : ''}`}
                style={{ background: '#0f172b' }}
            >
                <div className="h-full">
                    <div className="flex justify-between items-center px-4 py-3">
                        <NavLink to="/" className="main-logo flex items-center shrink-0">
                            <img className="w-12 p-1 ml-[5px] flex-none bg-white/90 rounded-md" src={getLogoUrl()} alt="logo" />
                            <span className="text-2xl ltr:ml-1.5 rtl:mr-1.5 font-medium align-middle text-white lg:inline dark:text-white">
                                {settings?.title?.split(' - ')[0] || 'Tesra'}
                            </span>
                        </NavLink>

                        <button
                            type="button"
                            className="collapse-icon w-8 h-8 rounded-full flex items-center text-white hover:bg-gray-500/10 dark:hover:bg-dark-light/10 dark:text-white-light transition duration-300 rtl:rotate-180"
                            onClick={() => dispatch(toggleSidebar())}
                        >
                            <IconCaretsDown className="m-auto rotate-90" />
                        </button>
                    </div>
                    <PerfectScrollbar className="h-[calc(100vh-80px)] relative">
                        <ul className="relative font-semibold space-y-0.5 p-4 py-0">
                            {/* Dashboard */}
                            <li className="nav-item">
                                <NavLink to="/dashboard" className="group">
                                    <div className="flex items-center">
                                        <IconMenuDashboard className="group-hover:!text-primary shrink-0" />
                                        <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Dashboard</span>
                                    </div>
                                </NavLink>
                            </li>

                            {/* Manage Branch */}
                            {hasMenuPermission('branch') && (
                                <li className="nav-item">
                                    <NavLink to="/manage_branch" className="group">
                                        <div className="flex items-center">
                                            <IconMenuBuilding className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Branch</span>
                                        </div>
                                    </NavLink>
                                </li>
                            )}

                            {/* Lead & Marketing */}
                            {(hasChildPermission('marketing') || hasChildPermission('leads') ||
                              hasChildPermission('reminders') || hasChildPermission('call_logs')) && (
                                <li className="menu nav-item">
                                    <button
                                        type="button"
                                        className={`${currentMenu === 'lead_management' ? 'active open' : ''} nav-link group w-full`}
                                        onClick={() => toggleMenu('lead_management')}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuUsers className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Lead & Marketing</span>
                                        </div>
                                        <div className={currentMenu !== 'lead_management' ? 'rtl:rotate-90 -rotate-90' : ''}>
                                            <IconCaretDown />
                                        </div>
                                    </button>

                                    <AnimateHeight duration={300} height={currentMenu === 'lead_management' ? 'auto' : 0}>
                                        <ul className="sub-menu text-gray-500">
                                            {hasChildPermission('marketing') && (
                                                <li>
                                                    <NavLink to="/manage_marketing" className="flex items-center gap-2">
                                                        <IconSpeaker className="submenu-icon" />
                                                        Marketing
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('leads') && (
                                                <li>
                                                    <NavLink to="/manage_leads" className="flex items-center gap-2">
                                                        <IconUser className="submenu-icon" />
                                                        Leads
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('reminders') && (
                                                <li>
                                                    <NavLink to="/manage_remainder" className="flex items-center gap-2">
                                                        <IconBell className="submenu-icon" />
                                                        Reminders
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('call_logs') && (
                                                <li>
                                                    <NavLink to="/manage_call_log" className="flex items-center gap-2">
                                                        <IconPhoneCall className="submenu-icon" />
                                                        Call Logs
                                                    </NavLink>
                                                </li>
                                            )}
                                        </ul>
                                    </AnimateHeight>
                                </li>
                            )}

                            {/* Manage Training */}
                            {(hasChildPermission('schedule') || hasChildPermission('courses') || hasChildPermission('attendance')) && (
                                <li className="menu nav-item">
                                    <button
                                        type="button"
                                        className={`${currentMenu === 'training' ? 'active open' : ''} nav-link group w-full`}
                                        onClick={() => toggleMenu('training')}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuAcademy className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Training</span>
                                        </div>
                                        <div className={currentMenu !== 'training' ? 'rtl:rotate-90 -rotate-90' : ''}>
                                            <IconCaretDown />
                                        </div>
                                    </button>

                                    <AnimateHeight duration={300} height={currentMenu === 'training' ? 'auto' : 0}>
                                        <ul className="sub-menu text-gray-500">
                                             {hasChildPermission('courses') && (
                                                <li>
                                                    <NavLink to="/manage_courses" className="flex items-center gap-2">
                                                        <IconOpenBook className="submenu-icon" />
                                                        Courses
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('schedule') && (
                                                <li>
                                                    <NavLink to="/manage_schedule" className="flex items-center gap-2">
                                                        <IconCalendar className="submenu-icon" />
                                                        Schedule
                                                    </NavLink>
                                                </li>
                                            )}

                                            {hasChildPermission('attendance') && (
                                                <li>
                                                    <NavLink to="/attendance" className="flex items-center gap-2">
                                                        <IconUserCheck className="submenu-icon" />
                                                        Attendance
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('freeslot') && (
                                                <li>
                                                    <NavLink to="/free_slot" className="flex items-center gap-2">
                                                        <IconUserCheck className="submenu-icon" />
                                                        Free Slot
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('studenttickets') && (
                                                <li>
                                                    <NavLink to="/student_tickets" className="flex items-center gap-2">
                                                         <IconTicket className="submenu-icon  w-5 h-5" />
                                                        Student Tickets
                                                    </NavLink>
                                                </li>
                                            )}
                                        </ul>
                                    </AnimateHeight>
                                </li>
                            )}

                            {/* Manage Students */}
                            {hasMenuPermission('students') && (
                                <li className="nav-item">
                                    <NavLink to="/manage_students" className="group">
                                        <div className="flex items-center">
                                            <IconMenuUserGroup className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Students</span>
                                        </div>
                                    </NavLink>
                                </li>
                            )}

                            {/* Manage Accounts */}
                            {(hasChildPermission('fees_payments') || hasChildPermission('expenses')) && (
                                <li className="menu nav-item">
                                    <button
                                        type="button"
                                        className={`${currentMenu === 'accounts' ? 'active open' : ''} nav-link group w-full`}
                                        onClick={() => toggleMenu('accounts')}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuInvoice className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Accounts</span>
                                        </div>
                                        <div className={currentMenu !== 'accounts' ? 'rtl:rotate-90 -rotate-90' : ''}>
                                            <IconCaretDown />
                                        </div>
                                    </button>

                                    <AnimateHeight duration={300} height={currentMenu === 'accounts' ? 'auto' : 0}>
                                        <ul className="sub-menu text-gray-500">
                                            {hasChildPermission('fees_payments') && (
                                                <li>
                                                    <NavLink to="/fees_payments" className="flex items-center gap-2">
                                                        <IconCashBanknotes className="submenu-icon" />
                                                        Fees & Payments
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('expenses') && (
                                                <li>
                                                    <NavLink to="/manage_expenses" className="flex items-center gap-2">
                                                        <IconTrendingUp className="submenu-icon" />
                                                        Expenses
                                                    </NavLink>
                                                </li>
                                            )}
                                        </ul>
                                    </AnimateHeight>
                                </li>
                            )}

                            {/* Manage Inventory */}
                            {hasMenuPermission('inventory') && (
                                <li className="nav-item">
                                    <NavLink to="/manage_inventory"
                                    className={() => {
                                            const currentPath = location.pathname;
                                            const isStaffActive = currentPath === '/manage_inventory' ||
                                                                currentPath === '/manage_stock_in_out' ||
                                                                currentPath === '/manage_inventory_asset' ||
                                                                currentPath === '/manage_tickets' ||
                                                                currentPath === '/manage_task';
                                            return isStaffActive ? 'group active' : 'group';
                                        }}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuBox className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Inventory</span>
                                        </div>
                                    </NavLink>
                                </li>
                            )}
                            {/* Manage Task */}
                            {(hasChildPermission('task') || hasChildPermission('tickets')) && (
                                <li className="menu nav-item">
                                    <button
                                        type="button"
                                        className={`${currentMenu === 'task_management' ? 'active open' : ''} nav-link group w-full`}
                                        onClick={() => toggleMenu('task_management')}
                                    >
                                        <div className="flex items-center">
                                            <IconTickCircle className="group-hover:!text-primary shrink-0 w-5 h-5" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Task</span>
                                        </div>
                                        <div className={currentMenu !== 'task_management' ? 'rtl:rotate-90 -rotate-90' : ''}>
                                            <IconCaretDown />
                                        </div>
                                    </button>

                                    <AnimateHeight duration={300} height={currentMenu === 'task_management' ? 'auto' : 0}>
                                        <ul className="sub-menu text-gray-500">
                                            {hasChildPermission('task') && (
                                                <li>
                                                    <NavLink to="/manage_task" className="flex items-center gap-2">
                                                        <IconTaskNew className="submenu-icon w-5 h-5" />
                                                        Task
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('daily_task') && (
                                                <li>
                                                    <NavLink to="/daily_task" className="flex items-center gap-2">
                                                        <IconTaskNew className="submenu-icon w-5 h-5" />
                                                        Daily Task
                                                    </NavLink>
                                                </li>
                                            )}
                                             {hasChildPermission('verify_task') && (
                                                <li>
                                                    <NavLink to="/manage_verified_task" className="flex items-center gap-2">
                                                        <IconTaskCheck className="submenu-icon w-5 h-5" />
                                                      Verifed Task
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('tickets') && (
                                                <li>
                                                    <NavLink to="/manage_tickets" className="flex items-center gap-2">
                                                        <IconTicket className="submenu-icon  w-5 h-5" />
                                                        Tickets
                                                    </NavLink>
                                                </li>
                                            )}
                                        </ul>
                                    </AnimateHeight>
                                </li>
                            )}

                           {/* Manage Staffs */}
                            {hasMenuPermission('staff') && (
                                <li className="nav-item">
                                    <NavLink
                                        to="/manage_staff"
                                        className={() => {
                                            const currentPath = location.pathname;
                                            const isStaffActive = currentPath === '/manage_staff' ||
                                                                currentPath === '/manage_attendance' ||
                                                                currentPath === '/manage_payroll' ||
                                                                currentPath === '/manage_performance' ||
                                                                currentPath === '/manage_user_role';
                                            return isStaffActive ? 'group active' : 'group';
                                        }}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuSuitcase className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Manage Staffs
                                            </span>
                                        </div>
                                    </NavLink>
                                </li>
                            )}

                            {/* Manage Placements */}
                            {hasMenuPermission('placements') && (
                                <li className="nav-item">
                                    <NavLink to="/manage_placements"
                                      className={() => {
                                            const currentPath = location.pathname;
                                            const isStaffActive = currentPath === '/manage_placements' ||
                                                                currentPath === '/manage_alumni' ||
                                                                currentPath === '/manage_placed_student';
                                            return isStaffActive ? 'group active' : 'group';
                                        }}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuUserShield className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Manage Placements</span>
                                        </div>
                                    </NavLink>
                                </li>
                            )}

                            {/* Settings */}
                            {(hasChildPermission('general')) && (
                                <li className="menu nav-item">
                                    <button
                                        type="button"
                                        className={`${currentMenu === 'settings' ? 'active open' : ''} nav-link group w-full`}
                                        onClick={() => toggleMenu('settings')}
                                    >
                                        <div className="flex items-center">
                                            <IconMenuSettings className="group-hover:!text-primary shrink-0" />
                                            <span className="ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">Settings</span>
                                        </div>
                                        <div className={currentMenu !== 'settings' ? 'rtl:rotate-90 -rotate-90' : ''}>
                                            <IconCaretDown />
                                        </div>
                                    </button>

                                    <AnimateHeight duration={300} height={currentMenu === 'settings' ? 'auto' : 0}>
                                        <ul className="sub-menu text-gray-500">
                                            {hasChildPermission('general') && (
                                                <li>
                                                    <NavLink to="/general_settings" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        General
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('department') && (
                                                <li>
                                                    <NavLink to="/department_settings" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Department
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('materials') && (
                                                <li>
                                                    <NavLink to="/materials" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Materials
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('courseCategory') && (
                                                <li>
                                                    <NavLink to="/course_category" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Course Category
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('contacttype') && (
                                                <li>
                                                    <NavLink to="/contact_type" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Contact Type
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('leadSource') && (
                                                <li>
                                                    <NavLink to="/lead_source_settings" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Lead Source
                                                    </NavLink>
                                                </li>
                                            )}
                                             {hasChildPermission('eventType') && (
                                                <li>
                                                    <NavLink to="/event_type_settings" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Event Type
                                                    </NavLink>
                                                </li>
                                            )}
                                              {hasChildPermission('expensCategory') && (
                                                <li>
                                                    <NavLink to="/expens_category_settings" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Expens Category
                                                    </NavLink>
                                                </li>
                                            )}
                                            
                                             {hasChildPermission('leadStatus') && (
                                                <li>
                                                    <NavLink to="/lead_status_settings" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Lead Status
                                                    </NavLink>
                                                </li>
                                            )}
                                             {hasChildPermission('unit') && (
                                                <li>
                                                    <NavLink to="/unit" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Unit
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('task_checklist') && (
                                                <li>
                                                    <NavLink to="/onboard_task_checklist" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Task Checklist
                                                    </NavLink>
                                                </li>
                                            )}
                                            {hasChildPermission('supplier') && (
                                                <li>
                                                    <NavLink to="/supplier" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Supplier
                                                    </NavLink>
                                                </li>
                                            )}
                                             {hasChildPermission('paymentmode') && (
                                                <li>
                                                    <NavLink to="/payment_mode" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Payment Mode
                                                    </NavLink>
                                                </li>
                                            )}

                                             {hasChildPermission('room') && (
                                                <li>
                                                    <NavLink to="/room" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Room
                                                    </NavLink>
                                                </li>
                                            )}
                                             {hasChildPermission('shift_time') && (
                                                <li>
                                                    <NavLink to="/shift_time" className="flex items-center gap-2">
                                                        <IconSettings className="submenu-icon" />
                                                        Shift Time
                                                    </NavLink>
                                                </li>
                                            )}
                                        </ul>
                                    </AnimateHeight>
                                </li>
                            )}
                        </ul>
                    </PerfectScrollbar>
                </div>
            </nav>
        </div>
    );
};

export default Sidebar;
