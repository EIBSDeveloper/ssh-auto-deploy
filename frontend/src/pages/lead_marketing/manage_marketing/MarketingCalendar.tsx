import IconUser from '../../../components/Icon/IconUser';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState } from 'react';
import { setPageTitle } from '../../../store/themeConfigSlice';
import Button from '../../../components/Buttons';
import IconPlus from '../../../components/Icon/IconPlus';
import MiniDashboard from '../../../components/MiniDashboard';
import IconCalendar from '../../../components/Icon/IconCalendar';
import IconClock from '../../../components/Icon/IconClock';
import AddEvent from '../../../modals/lead_marketing/AddEvent';
import EditEvent from '../../../modals/lead_marketing/EditEvent';
import EventHistory from '../../../modals/lead_marketing/EventHistory';
import IconListCheck from '../../../components/Icon/IconListCheck';
import Tabs from '../../../components/Tabs';
import IconCaretLeft from '../../../components/Icon/IconCaretLeft';
import IconCaretRight from '../../../components/Icon/IconCaretRight';
import api from '../../../api/axios';
import { toast } from 'react-toastify';

const MarketingCalendar = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        dispatch(setPageTitle('Manage Marketing - Calendar View'));
    }, [dispatch]);

    // State variables
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [dashboardData, setDashboardData] = useState({
        total_events: 0,
        upcoming_events: 0,
        total_leads: 0
    });

    // Modal states
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [historyEvent, setHistoryEvent] = useState<any | null>(null);
    const [currentDate, setCurrentDate] = useState(new Date());

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    const weekDays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

    // Fetch calendar events
    const fetchCalendarEvents = async () => {
        setLoading(true);
        try {
            const response = await api.get('/marketing/calendar', {
                params: {
                    month: currentDate.getMonth() + 1,
                    year: currentDate.getFullYear()
                }
            });

            if (response.data.status) {
                setEvents(response.data.data);
                // Calculate dashboard stats
                const totalEvents = response.data.data.length;
                const upcomingEvents = response.data.data.filter((e: any) => e.status === 'UPCOMING').length;
                const totalLeads = response.data.data.reduce((sum: number, e: any) => sum + (e.leads_count || 0), 0);

                setDashboardData({
                    total_events: totalEvents,
                    upcoming_events: upcomingEvents,
                    total_leads: totalLeads
                });
            }
        } catch (error) {
            console.error('Failed to fetch calendar events:', error);
            toast.error('Failed to load calendar events');
        } finally {
            setLoading(false);
        }
    };

    // Get days in month
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();
        const days: any[] = [];

        for (let i = 0; i < firstDay; i++) {
            days.push(null);
        }
        for (let d = 1; d <= totalDays; d++) {
            days.push(d);
        }
        return days;
    };

    // Get color for event based on status
    const getEventColor = (status: string) => {
        switch (status) {
            case 'UPCOMING': return 'bg-pink-500';
            case 'ONGOING': return 'bg-blue-500';
            case 'COMPLETED': return 'bg-green-500';
            default: return 'bg-pink-500';
        }
    };

    // Get light color for event background
    const getEventLightColor = (status: string) => {
        switch (status) {
            case 'UPCOMING': return 'bg-pink-100 text-pink-700';
            case 'ONGOING': return 'bg-blue-100 text-blue-700';
            case 'COMPLETED': return 'bg-green-100 text-green-700';
            default: return 'bg-pink-100 text-pink-700';
        }
    };

    // Calculate event bars for month view
    const getEventBars = () => {
        const firstDayOffset = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
        const currentMonth = currentDate.getMonth();
        const currentYear = currentDate.getFullYear();
        const eventBars: any[] = [];

        events.forEach((event: any) => {
            const start = new Date(event.start_date);
            const end = new Date(event.end_date);

            // Skip if event doesn't overlap with current month
            if ((start.getMonth() > currentMonth && end.getMonth() > currentMonth) ||
                (start.getMonth() < currentMonth && end.getMonth() < currentMonth)) {
                return;
            }

            const startDay = start.getMonth() === currentMonth ? start.getDate() : 1;
            const endDay = end.getMonth() === currentMonth
                ? end.getDate()
                : new Date(currentYear, currentMonth + 1, 0).getDate();

            const startIndex = firstDayOffset + startDay - 1;
            const row = Math.floor(startIndex / 7) + 1;
            const colStart = (startIndex % 7) + 1;
            const colEnd = colStart + (endDay - startDay);

            eventBars.push({
                id: event.id,
                title: event.event_name,
                status: event.status,
                row,
                colStart,
                colEnd,
            });
        });

        return eventBars;
    };

    // Group events by day for cell display
    const getEventsByDay = () => {
        const daysInMonth = getDaysInMonth(currentDate);
        const eventsByDay: { [key: number]: any[] } = {};

        events.forEach((event: any) => {
            const start = new Date(event.start_date);
            const end = new Date(event.end_date);
            const currentMonth = currentDate.getMonth();
            const currentYear = currentDate.getFullYear();

            const startDay = start.getMonth() === currentMonth ? start.getDate() : 1;
            const endDay = end.getMonth() === currentMonth ? end.getDate() : new Date(currentYear, currentMonth + 1, 0).getDate();

            for (let d = startDay; d <= endDay; d++) {
                if (!eventsByDay[d]) {
                    eventsByDay[d] = [];
                }
                if (!eventsByDay[d].find(e => e.id === event.id)) {
                    eventsByDay[d].push(event);
                }
            }
        });

        return eventsByDay;
    };

    const dashboardStats = [
        {
            title: "Total Events",
            value: dashboardData.total_events,
            subtitle: "Events up-to date",
            icon: <IconCalendar />,
            bgColor: "bg-pink-100",
            iconColor: "text-primary",
        },
        {
            title: "Upcoming Events",
            value: dashboardData.upcoming_events,
            subtitle: "Events in the future dates",
            icon: <IconClock />,
            bgColor: "bg-blue-100",
            iconColor: "text-blue-600",
        },
        {
            title: "Total Leads",
            value: dashboardData.total_leads,
            subtitle: "Across all events",
            icon: <IconUser />,
            bgColor: "bg-green-100",
            iconColor: "text-green-600",
        }
    ];

    const tabData = [
        { id: 'list', label: 'List View', icon: <IconListCheck />, path: '/manage_marketing' },
        { id: 'calendar', label: 'Calendar View', icon: <IconCalendar />, path: '/manage_marketing_calendar' },
    ];

    useEffect(() => {
        fetchCalendarEvents();
    }, [currentDate]);

    const handleSave = () => {
        fetchCalendarEvents();
    };

    const days = getDaysInMonth(currentDate);
    const eventsByDay = getEventsByDay();


    // Skeleton loader
    const CalendarSkeleton = () => (
        <div className="grid grid-cols-7 gap-1">
            {[...Array(35)].map((_, idx) => (
                <div key={idx} className="h-28 border rounded-lg bg-gray-50 p-2 animate-pulse">
                    <div className="w-6 h-5 bg-gray-200 rounded mb-2"></div>
                    <div className="space-y-1">
                        <div className="h-4 w-full bg-gray-200 rounded"></div>
                        <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
                    </div>
                </div>
            ))}
        </div>
    );

    const eventBars = getEventBars();   //  get data

    //  function (must be before usage OR use function keyword)
    const splitEventByWeek = (event: any) => {
        const bars = [];

        let start = event.colStart;
        let end = event.colEnd;
        let currentRow = event.row;

        while (start <= end) {
            // remaining space in current week
            const remainingDaysInWeek = 7 - ((start - 1) % 7);

            const weekEnd = Math.min(start + remainingDaysInWeek - 1, end);

            bars.push({
                ...event,
                row: currentRow,       //  FIX: update row
                colStart: ((start - 1) % 7) + 1, //  reset inside week
                colEnd: ((start - 1) % 7) + (weekEnd - start + 1),
            });

            start = weekEnd + 1;
            currentRow++; //  move to next row (next week)
        }

        return bars;
    };

    //  use it ONLY ONCE
    const fixedEventBars = eventBars.flatMap(splitEventByWeek);

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_marketing" className="text-primary text-lg hover:underline">
                            Manage Marketing
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Calendar View</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                    <Tabs
                        tabs={tabData}
                        defaultTab="calendar"
                        onChange={(tabId) => {
                            const selectedTab = tabData.find(t => t.id === tabId);
                            if (selectedTab?.path) {
                                navigate(selectedTab.path);
                            }
                        }}
                    />
                    <Button
                        icon={<IconPlus />}
                        iconPosition="left"
                        onClick={() => setOpen(true)}
                    >
                        New Event
                    </Button>
                </div>
            </div>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <MiniDashboard data={dashboardStats} />
                    <div className="mt-6">
                        {/* Calendar Header */}
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold">
                                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                            </h2>
                            <div className="flex gap-2">
                                <button
                                    className="px-3 py-2 border rounded hover:bg-gray-50 transition-colors"
                                    onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
                                >
                                    <IconCaretLeft />
                                </button>
                                <button
                                    className="px-3 py-2 border rounded hover:bg-gray-50 transition-colors"
                                    onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
                                >
                                    <IconCaretRight />
                                </button>
                            </div>
                        </div>

                        {/* Weekday Headers */}
                        <div className="grid grid-cols-7 text-center text-xs font-semibold text-gray-500 border-b pb-2 mb-1">
                            {weekDays.map((d) => (
                                <div key={d}>{d}</div>
                            ))}
                        </div>

                        {/* Calendar Grid */}
                        {loading ? (
                            <CalendarSkeleton />
                        ) : (
                            <div className="relative">
                                <div className="grid grid-cols-7">
                                    {days.map((day, idx) => (
                                        <div
                                            key={idx}
                                            className="min-h-[100px] border-r border-b p-1 bg-white relative"
                                            style={{
                                                borderColor: '#e5e7eb'
                                            }}
                                        >
                                            {day && (
                                                <>
                                                    <div className="text-right pr-2">
                                                        <span className={`text-sm font-medium inline-flex items-center justify-center w-6 h-6 rounded-full ${new Date().getDate() === day && new Date().getMonth() === currentDate.getMonth() ? 'bg-primary text-white' : 'text-gray-700'}`}>
                                                            {day}
                                                        </span>
                                                    </div>
                                                    <div className="mt-1 space-y-1 max-h-[80px] overflow-y-auto">
                                                        {eventsByDay[day]?.slice(0, 2).map((event: any, eventIdx: number) => (
                                                            <div
                                                                key={event.id}
                                                                className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer truncate ${getEventLightColor(event.status)} hover:opacity-80 transition-colors`}
                                                                onClick={() => {
                                                                    setEditData(event);
                                                                    setEditOpen(true);
                                                                }}
                                                            >
                                                                {event.event_name}
                                                            </div>
                                                        ))}
                                                        {eventsByDay[day]?.length > 2 && (
                                                            <div className="text-[10px] text-gray-400 text-center cursor-pointer hover:text-primary">
                                                                +{eventsByDay[day].length - 2} more
                                                            </div>
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* Event Bars for multi-day events */}
                                {fixedEventBars.map((ev, i) => {
                                    const dayWidth = 100 / 7;

                                    const safeColStart = Math.max(ev.colStart, 1);
                                    const safeColEnd = Math.min(ev.colEnd, 7);

                                    const startPercent = (safeColStart - 1) * dayWidth;
                                    const width = (safeColEnd - safeColStart + 1) * dayWidth;

                                    return (
                                        <div
                                            key={i}
                                            className={`absolute text-white text-[10px] px-2 py-0.5 rounded-md truncate cursor-pointer z-10 ${getEventColor(ev.status)} hover:opacity-80 transition-opacity`}
                                            style={{
                                                left: `${startPercent}%`,
                                                width: `${width}%`,
                                                top: `${(ev.row - 1) * 100 + 28}px`,
                                                height: '22px',
                                                fontSize: '10px',
                                                lineHeight: '22px'
                                            }}
                                            onClick={() => {
                                                setEditData(events.find(e => (e as any).id === ev.id));
                                                setEditOpen(true);
                                            }}
                                        >
                                            {ev.title}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <AddEvent
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />



            <EventHistory
                open={historyOpen}
                onClose={() => {
                    setHistoryOpen(false);
                    setHistoryEvent(null);
                }}
                event={historyEvent}
            />
        </>
    );
};

export default MarketingCalendar;
