import PerfectScrollbar from 'react-perfect-scrollbar';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, useLocation } from 'react-router-dom';
import { toggleSidebar } from '../../store/themeConfigSlice';
import { IRootState } from '../../store';
import { useEffect, useState } from 'react';
import { orderApi } from '../../api/orderApi';
import IconCaretsDown from '../Icon/IconCaretsDown';
import IconBox from '../Icon/IconBox';
import IconLayoutGrid from '../Icon/IconLayoutGrid';
import IconShoppingCart from '../Icon/IconShoppingCart';
import IconSettings from '../Icon/IconSettings';
import IconDelivery from '../Icon/IconDelivery';
import IconUsers from '../Icon/IconUsers';
import shasLogo from "../../assets/images/shas-Logo-White-Bg.png";
import IconUsersGroup from '../Icon/IconUsersGroup';
import { useSettings } from '../../context/SettingsContext';

interface SidebarProps {
    user: any;
}

const Sidebar = ({ user }: SidebarProps) => {
    const { logoUrl } = useSettings();
    const hasPermission = (moduleName: string, action: string = 'View') => {
        if (!user) return false;
        if (user.role === 'Super Admin' || user.email === 'admin@shas.com') return true;
        return !!user.permissions?.[moduleName]?.[action];
    };
    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const semidark = useSelector((state: IRootState) => state.themeConfig.semidark);
    const location = useLocation();
    const dispatch = useDispatch();
    const { t } = useTranslation();
    const [pendingCount, setPendingCount] = useState(0);

    useEffect(() => {
        const fetchPendingCount = async () => {
            try {
                const res = await orderApi.getPendingCount();
                if (res.success && typeof res.count === 'number') {
                    setPendingCount(res.count);
                }
            } catch (error) {
                console.error("Failed to fetch pending orders", error);
            }
        };

        fetchPendingCount();
        window.addEventListener('ordersUpdated', fetchPendingCount);
        return () => window.removeEventListener('ordersUpdated', fetchPendingCount);
    }, []);

    useEffect(() => {
        const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
        if (selector) {
            selector.classList.add('active');
            const ul: any = selector.closest('ul.sub-menu');
            if (ul) {
                let ele: any = ul.closest('li.menu').querySelectorAll('.nav-link') || [];
                if (ele.length) {
                    ele = ele[0];
                    setTimeout(() => {
                        ele.click();
                    });
                }
            }
        }
    }, []);

    useEffect(() => {
        if (window.innerWidth < 1024 && themeConfig.sidebar) {
            dispatch(toggleSidebar());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location]);

    return (
        <div className={semidark ? 'dark' : ''}>
            <nav
                className={`sidebar fixed min-h-screen h-full top-0 bottom-0 w-[256px] shadow-[5px_0_25px_0_rgba(94,92,154,0.1)] z-50 transition-all duration-300 ${semidark ? 'text-surface-dark' : ''}`}
            >
                <div className="bg-[#1E110C] dark:bg-black h-full">
                    <div className="p-4 flex items-center justify-between border-b border-[#5C2412]/30">
                        <NavLink to="/" className="main-logo flex items-center shrink-0">
                            <img className="w-44 h-14 flex-none object-contain" src={logoUrl || shasLogo} alt="logo" />
                        </NavLink>

                        <button
                            type="button"
                            className="collapse-icon bg-[#C89B5E] hover:bg-[#B5854B] text-[#1E110C] p-1 rounded-full border border-[#1E110C] transition-transform duration-200 hidden md:block cursor-pointer shadow-md z-10"
                            onClick={() => dispatch(toggleSidebar())}
                        >
                            <IconCaretsDown className="m-auto rotate-90" />
                        </button>
                    </div>
                    <PerfectScrollbar className="h-[calc(100vh-80px)] px-3 py-6">
                        <p className="text-[10px] font-extrabold text-[#C89B5E]/60 tracking-widest uppercase mb-4 px-3">
                            Navigation
                        </p>
                        {hasPermission("Dashboard") && (
                            <NavLink
                                to="/dashboard"
                                className={({ isActive }) =>
                                    `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium transition-all duration-150 group ${isActive
                                        ? 'bg-[#8B3E1F] text-white shadow-md'
                                        : 'text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]'
                                    }`
                                }
                            >
                                <IconLayoutGrid className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Dashboard</span>
                            </NavLink>
                        )}
                        {hasPermission("Inventory") && (
                            <NavLink
                                to="/inventory"
                                className={({ isActive }) =>
                                    `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium transition-all duration-150 group ${isActive
                                        ? 'bg-[#8B3E1F] text-white shadow-md'
                                        : 'text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]'
                                    }`
                                }
                            >
                                <IconBox className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Inventory</span>
                            </NavLink>
                        )}
                        {hasPermission("Orders & Billing") && (
                            <NavLink
                                to="/manage_order"
                                className={({ isActive }) =>
                                    `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium transition-all duration-150 group ${isActive
                                        ? 'bg-[#8B3E1F] text-white shadow-md'
                                        : 'text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]'
                                    }`
                                }
                            >
                                <IconShoppingCart className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Orders & Billing</span>
                                {pendingCount > 0 && (
                                    <span className='bg-[#C89B5E] text-[#1E110C] text-xs font-bold px-1.5 py-1.5 rounded-full min-w-[20px] text-center shadow-sm group-hover:bg-[#1E110C] group-hover:text-white'>
                                        {pendingCount.toString().padStart(2, '0')}
                                    </span>
                                )}
                            </NavLink>
                        )}
                        {hasPermission("Shipments") && (
                            <NavLink
                                to="/manage_shipment"
                                className={({ isActive }) =>
                                    `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium transition-all duration-150 group ${isActive
                                        ? 'bg-[#8B3E1F] text-white shadow-md'
                                        : 'text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]'
                                    }`
                                }
                            >
                                <IconDelivery className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Shipments</span>
                            </NavLink>
                        )}
                        {hasPermission("Customers") && (
                            <NavLink
                                to="/manage_customer"
                                className={({ isActive }) =>
                                    `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium transition-all duration-150 group ${isActive
                                        ? 'bg-[#8B3E1F] text-white shadow-md'
                                        : 'text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]'
                                    }`
                                }
                            >
                                <IconUsers className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Customer</span>
                            </NavLink>
                        )}
                        {hasPermission("User Management") && (
                            <NavLink
                                to="/users_role"
                                className={({ isActive }) =>
                                    `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium transition-all duration-150 group ${isActive
                                        ? 'bg-[#8B3E1F] text-white shadow-md'
                                        : 'text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]'
                                    }`
                                }
                            >
                                <IconUsersGroup className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Users & Roles</span>
                            </NavLink>
                        )}
                        {hasPermission("Settings") && (
                            <NavLink
                                to="/settings/general_settings"
                                className={({ isActive }) => {
                                    const location = useLocation();

                                    const isSettingsActive =
                                        location.pathname.startsWith("/settings");

                                    return `w-full flex items-center gap-3.5 px-3.5 py-3 rounded-lg text-sm font-medium group transition-all duration-150 ${isSettingsActive
                                        ? "bg-[#8B3E1F] text-white shadow-md"
                                        : "text-[#D8C2B5]/80 hover:text-white hover:bg-[#C89B5E]"
                                        }`;
                                }}
                            >
                                <IconSettings className="text-[#C89B5E] group-hover:text-white" />
                                <span className="flex-1">Settings</span>
                            </NavLink>
                        )}
                    </PerfectScrollbar>
                </div>
            </nav>
        </div>
    );
};

export default Sidebar;
