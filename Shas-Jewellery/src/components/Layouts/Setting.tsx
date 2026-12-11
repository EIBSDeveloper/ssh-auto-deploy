import { NavLink, Outlet } from "react-router-dom";
import { useRef, useState, useEffect } from "react";
import IconCaretLeft from "../../components/Icon/IconCaretLeft";
import IconCaretRight from "../../components/Icon/IconCaretRight";
import { useLocation } from "react-router-dom";

const SettingsLayout = () => {
    const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
    const location = useLocation();

    useEffect(() => {
        const activeTab = tabs.find((t) =>
            location.pathname.includes(t.path)
        );

        if (activeTab) {
            const el = tabRefs.current[activeTab.path];

            if (el && scrollRef.current) {
                el.scrollIntoView({
                    behavior: "smooth",
                    inline: "center",
                    block: "nearest",
                });
            }
        }
    }, [location.pathname]);
    const tabs = [
        { label: "General Settings", path: "general_settings" },
        { label: "Email & Notifications", path: "email_settings" },
        { label: "India Post Integration", path: "indiapost" },
        { label: "WooCommerce Sync", path: "woo_sync" },
        { label: "Order Status", path: "order_status" },
        { label: "Payment Status", path: "payment_status" },
    ];

    const scrollRef = useRef<HTMLDivElement>(null);

    const [showLeft, setShowLeft] = useState(false);
    const [showRight, setShowRight] = useState(false);

    const checkScroll = () => {
        const el = scrollRef.current;
        if (!el) return;

        setShowLeft(el.scrollLeft > 0);
        setShowRight(el.scrollLeft + el.clientWidth < el.scrollWidth);
    };

    useEffect(() => {
        checkScroll();
    }, []);

    const scroll = (dir: "left" | "right") => {
        const el = scrollRef.current;
        if (!el) return;

        el.scrollBy({
            left: dir === "left" ? -200 : 200,
            behavior: "smooth",
        });
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Tabs Header */}
            <div className="border-b px-4 relative flex items-center">

                {/* Left Button */}
                {showLeft && (
                    <button
                        onClick={() => scroll("left")}
                        className="p-2 bg-[#e37101] shadow rounded-full mr-2"
                    >
                        <IconCaretLeft />
                    </button>
                )}

                {/* Scrollable Tabs */}
                <div
                    ref={scrollRef}
                    onScroll={checkScroll}
                    className="flex gap-6 overflow-x-auto scroll-smooth no-scrollbar flex-1"
                >
                    {tabs.map((tab) => (
                        <NavLink
                            key={tab.path}
                            to={tab.path}
                            ref={(el) => {
                                tabRefs.current[tab.path] = el;
                            }}
                            className={({ isActive }) =>
                                `py-3 text-sm font-medium border-b-2 whitespace-nowrap transition ${
                                    isActive
                                        ? "border-red-900 text-red-900"
                                        : "border-transparent text-slate-500 hover:text-red-800"
                                }`
                            }
                        >
                            {tab.label}
                        </NavLink>
                    ))}
                </div>

                {/* Right Button */}
                {showRight && (
                    <button
                        onClick={() => scroll("right")}
                        className="p-2 bg-[#e37101] shadow rounded-full ml-2"
                    >
                        <IconCaretRight />
                    </button>
                )}
            </div>

            <div className="p-6">
                <Outlet />
            </div>
        </div>
    );
};

export default SettingsLayout;