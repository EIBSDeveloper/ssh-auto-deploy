import IconUser from '../../../components/Icon/IconUser';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState, useRef } from 'react';
import { setPageTitle } from '../../../store/themeConfigSlice';
import Button from '../../../components/Buttons';
import Badge from '../../../components/Badge';
import IconPlus from '../../../components/Icon/IconPlus';
import IconMapPin from '../../../components/Icon/IconMapPin';
import MiniDashboard from '../../../components/MiniDashboard';
import SearchBar from '../../../components/SearchBar';
import IconCalendar from '../../../components/Icon/IconCalendar';
import IconTarget from '../../../components/Icon/IconTarget';
import IconClock from '../../../components/Icon/IconClock';
import IconPencil from '../../../components/Icon/IconPencil';
import IconTrashLines from '../../../components/Icon/IconTrashLines';
import IconTicketOpen from '../../../components/Icon/IconTicketOpen';
import EventCount from '../../../modals/lead_marketing/EventCount';
import AddEvent from '../../../modals/lead_marketing/AddEvent';
import EditEvent from '../../../modals/lead_marketing/EditEvent';
import AddEventLead from '../../../modals/lead_marketing/AddEventLead';
import EventHistory from '../../../modals/lead_marketing/EventHistory';
import IconListCheck from '../../../components/Icon/IconListCheck';
import IconFilter from '../../../components/Icon/IconFilter';
import IconX from '../../../components/Icon/IconX';
import Tabs from '../../../components/Tabs';
import Tooltip from '../../../components/Tooltip';
import api from '../../../api/axios';
import config from '../../../config';
import { toast } from 'react-toastify';
import DeleteModal from '../../../modals/manage_staff/DeleteStaff';
import IconChevronLeft from '../../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../../components/Icon/IconChevronRight';
import { useAuth } from '../../../hooks/useAuth';
import IconPlusCircle from '../../../components/Icon/IconPlusCircle';


type marketingFilter = {
    event_type?: string;
    staff_id?: string;
};
interface FilterOptions {
    event_type?: string;
    staff_id?: string;
}
type Staff = {
  id: number;
  staff_name: string;
};
const ManageMarketing = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

    useEffect(() => {
        dispatch(setPageTitle('Manage Marketing'));
    }, [dispatch]);

    // State variables
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [perPage, setPerPage] = useState(25);
    const [pagination, setPagination] = useState({
        current_page: 1,
        per_page: 25,
        total: 0,
        last_page: 1
    });
    const [dashboardData, setDashboardData] = useState({
        total_events: 0,
        upcoming_events: 0,
        total_leads: 0
    });
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    // Modal states
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);
    const [leadModalOpen, setLeadModalOpen] = useState<any | null>(null);
    const [countModalOpen, setCountModalOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [historyEvent, setHistoryEvent] = useState<any | null>(null);
    const [leadSources, setLeadSources] = useState<{ id: number; name: string }[]>([]);
     const [leadStaff, setLeadStaff] = useState<Staff[]>([]);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<FilterOptions>({});
    // Skeleton Loader Component
    const EventSkeleton = () => (
        <div className="p-5 rounded-xl border bg-white shadow-sm animate-pulse">
            <div className="flex justify-between items-center">
                <div className="flex items-start gap-4">
                    <div className="bg-gray-200 p-3 rounded-lg w-12 h-12"></div>
                    <div>
                        <div className="h-5 w-48 bg-gray-200 rounded mb-2"></div>
                        <div className="flex gap-4 mt-1">
                            <div className="h-4 w-32 bg-gray-200 rounded"></div>
                            <div className="h-4 w-24 bg-gray-200 rounded"></div>
                            <div className="h-4 w-28 bg-gray-200 rounded"></div>
                        </div>
                        <div className="mt-2 flex gap-2">
                            <div className="h-3 w-20 bg-gray-200 rounded"></div>
                            <div className="h-3 w-24 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <div className="h-3 w-24 bg-gray-200 rounded"></div>
                    <div className="h-8 w-12 bg-gray-200 rounded"></div>
                    <div className="h-8 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        </div>
    );

    // Fetch lead sources
    useEffect(() => {
        const fetchLeadSources = async () => {
            try {
                const response = await api.get('/event_type_list');
                if (response.data.status === 200) {
                    setLeadSources(response.data.data);
                }
            } catch (error) {
                console.error('Error fetching event type:', error);
            }
        };
        fetchLeadSources();
    }, []);

    useEffect(() => {
        const fecthLeadStaff = async () => {
            try {
                const response = await api.get('/staff/lists');
                if (response.data.status === 200) {
                    setLeadStaff(response.data.data);
                }
            } catch (error) {
                console.error('Error fetching lead staff:', error);
            }
        };
        fecthLeadStaff();
    }, []);

    // Fetch events list
    const fetchEvents = async (page = 1, search = '', filtersParams: marketingFilter = {}, per_page = perPage) => {
        setLoading(true);
        try {

             const params: any = {
                page: page,
                per_page: per_page,
                search: search
            };
             // Add filters to params
            if (filtersParams.event_type) params.event_type = filtersParams.event_type;
            if (filtersParams.staff_id) params.staff_id = filtersParams.staff_id;

            const response = await api.get('/marketing/list',{ params });


            if (response.data.status) {
                setEvents(response.data.data.data);
                setPagination({
                    current_page: response.data.data.current_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total,
                    last_page: response.data.data.last_page
                });
                setDashboardData(response.data.dashboard);
            }
        } catch (error) {
            console.error('Failed to fetch events:', error);
            toast.error('Failed to load events');
        } finally {
            setLoading(false);
        }
    };

    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = Number(e.target.value);
        setPerPage(newPerPage);
        fetchEvents(1, searchTerm, filters, newPerPage);
    };
     // Handle filter change
    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    // Apply filters
    const applyFilters = () => {
        setShowFilters(false);
        fetchEvents(1, searchTerm, filters);
    };

    // Clear filters
    const clearFilters = () => {
        setFilters({});
        setSearchTerm('');
        fetchEvents(1, '', {});
    };

    // Handle search with debounce
    const handleSearch = (value: string) => {
        setSearchTerm(value);
        if (searchTimeout) clearTimeout(searchTimeout);
        const timeout = setTimeout(() => {
            fetchEvents(1, value);
        }, 500);
        setSearchTimeout(timeout);
    };

    // Handle refresh
    const handleRefresh = () => {
        fetchEvents(pagination.current_page, searchTerm);
    };

    // Handle add/edit/delete
    const handleAddEvent = () => {
        fetchEvents(pagination.current_page, searchTerm);
    };

    const handleEditEvent = () => {
        fetchEvents(pagination.current_page, searchTerm);
    };

    const handleDeleteEvent = async () => {
        if (!deleteRow) return;

        try {
            const response = await api.delete(`/marketing/${deleteRow.id}`);
            if (response.data.status) {
                toast.success('Event cancelled successfully');
                fetchEvents(pagination.current_page, searchTerm);
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to cancel event');
        } finally {
            setDeleteOpen(false);
            setDeleteRow(null);
        }
    };

    // Get status badge color
    const getStatusColor = (color: string) => {
        switch (color) {
            case 'info': return 'info';
            case 'warning': return 'warning';
            case 'success': return 'success';
            case 'danger': return 'danger';
            default: return 'secondary';
        }
    };

    // Format date
    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

        // Handle page change
    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchEvents(page, searchTerm);
    };

    const tabData = [
        { id: 'task_list', label: 'Task', icon: <IconTicketOpen />, path: '/manage_marketing_task' },
        { id: 'list', label: 'List View', icon: <IconListCheck />, path: '/manage_marketing' },
        { id: 'calendar', label: 'Calendar View', icon: <IconCalendar />, path: '/manage_marketing_calendar' },
    ];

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

    useEffect(() => {
        fetchEvents();
    }, []);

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
                        <span>Lead & Marketing</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                    <Tabs
                        tabs={tabData}
                        defaultTab="list"
                        onChange={(tabId) => {
                            const selectedTab = tabData.find(t => t.id === tabId);
                            if (selectedTab?.path) {
                                navigate(selectedTab.path);
                            }
                        }}
                    />
                    {hasPermission('marketing.create') && (
                        <Button
                            icon={<IconPlus />}
                            iconPosition="left"
                            onClick={() => setOpen(true)}
                        >
                            New Event
                        </Button>
                    )}
                </div>
            </div>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden relative">

                     {/* Top-right filter buttons */}
                    <div className="absolute top-4 right-4 flex gap-2 z-10">
                        <Button
                            variant="secondary"
                            icon={<IconFilter />}
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            Filters
                            {Object.keys(filters).length > 0 && (
                                <span className="ml-1 px-1.5 py-0.5 bg-primary text-white text-xs rounded-full">
                                    {Object.keys(filters).length}
                                </span>
                            )}
                        </Button>

                        {Object.keys(filters).length > 0 && (
                            <Button
                                variant="secondary"
                                icon={<IconX />}
                                onClick={clearFilters}
                            >
                                Clear
                            </Button>
                        )}
                    </div>
                    <MiniDashboard data={dashboardStats} />

                    <div className="flex justify-between items-center mb-4">
                        <SearchBar
                            placeholder="Search by Event Name, Location, Event Type..."
                            onSearch={(val: string) => {
                                setSearchTerm(val);
                                handleSearch(val);
                            }}
                            onRefresh={handleRefresh}
                        />
                    </div>


                    {/* Filter Panel */}
                    {showFilters && (
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Event Type</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.event_type || ''}
                                        onChange={(e) => handleFilterChange('event_type', e.target.value)}
                                    >
                                        <option value="">All Event Type</option>
                                        {leadSources.map(source => (
                                            <option key={source.id} value={source.id}>
                                                {source.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Assigned Staff</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.staff_id || ''}
                                        onChange={(e) => handleFilterChange('staff_id', e.target.value)}
                                    >
                                        <option value="">All Staff</option>
                                        {leadStaff.map(staff => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.staff_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                            </div>
                            <div className="mt-4 flex justify-end">
                                <Button onClick={applyFilters}>
                                    Apply Filters
                                </Button>
                            </div>
                        </div>
                    )}



                    {/* Events List */}
                    <div className="space-y-4 mt-4">
                        {loading ? (
                            <>
                                <EventSkeleton />
                                <EventSkeleton />
                                <EventSkeleton />
                                <EventSkeleton />
                                <EventSkeleton />
                            </>
                        ) : events.length > 0 ? (
                            events.map((event: any) => (
                                <div
                                    key={event.id}
                                    className="p-5 rounded-xl border bg-white shadow-sm hover:shadow-md transition-shadow"
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-start gap-4 flex-1">
                                            <div className="bg-pink-100 text-primary p-3 rounded-lg">
                                                <IconCalendar />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className="font-semibold text-lg">
                                                        {event.event_name}
                                                    </h3>
                                                    <Badge
                                                        color={getStatusColor(event.status_color)}
                                                        variant="outline"
                                                        className="text-xs"
                                                        rounded
                                                    >
                                                        {event.status_text}
                                                    </Badge>
                                                </div>
                                                <div className="text-sm text-gray-500 mt-1 flex flex-wrap gap-4">
                                                    <span className='flex items-center gap-1'>
                                                        <IconCalendar className="w-4 h-4" />
                                                        <Tooltip content="Start Date">
                                                            <span>{formatDate(event.start_date)}</span>
                                                        </Tooltip>
                                                        {" - "}
                                                        <Tooltip content="End Date">
                                                            <span className='text-danger'>{formatDate(event.end_date)}</span>
                                                        </Tooltip>
                                                    </span>
                                                    <span className='flex items-center gap-1'>
                                                        <IconMapPin className="w-4 h-4" />
                                                        {event.location}
                                                    </span>
                                                    <span className='flex items-center gap-1'>
                                                        <IconTarget className="w-4 h-4" />
                                                        {event.event_types?.name || 'N/A'}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-gray-500 mt-2 flex gap-2">
                                                    <span>Target: {event.target_lead || 0} Leads</span>
                                                    <span>|</span>
                                                    <span
                                                        className="cursor-pointer text-primary hover:underline"
                                                        onClick={() => {
                                                            setHistoryEvent(event);
                                                            setHistoryOpen(true);
                                                        }}
                                                    >
                                                        View Timeline
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-2 ml-4">
                                            <div className="text-xs text-gray-400">
                                                LEADS GENERATED
                                            </div>
                                            <div className="text-2xl font-bold text-primary">
                                                {event.leads_count || 0}
                                            </div>
                                            <div className="flex gap-2 mt-2">
                                                {event.status === "COMPLETED" && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedEvent(event);
                                                            setLeadModalOpen(true);
                                                        }}
                                                    >
                                                        <IconPlus className="w-4 h-4 mr-1" />
                                                        Add Leads
                                                    </Button>
                                                )}

                                                {(hasPermission('marketing.edit') && event.status === 0 || event.status === "ONGOING") && (
                                                    <>
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            className="bg-gray-100 text-black"
                                                            onClick={() => {
                                                                setEditData(event);
                                                                setEditOpen(true);
                                                            }}
                                                        >
                                                            <IconPencil className="w-4 h-4" />
                                                        </Button>
                                                         <Button
                                                            className="mt-2"
                                                            onClick={() => {
                                                                setSelectedEvent(event);
                                                                setLeadModalOpen(true);
                                                            }}
                                                        >
                                                            <IconPlus/>Add Leads from Event
                                                        </Button>
                                                        <Button
                                                            variant="secondary"
                                                            size="sm"
                                                            className="bg-red-50 text-red-600 relative"
                                                            onClick={() => {
                                                                setCountModalOpen(true);
                                                                setSelectedEvent(event);
                                                            }}
                                                        >
                                                            <IconPlusCircle className="w-4 h-4" />
                                                            {/* Top right circle badge */}
                                                            {event?.lead_count > 0 && (
                                                                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                                                    {event.lead_count > 99 ? '99+' : event.lead_count}
                                                                </span>
                                                            )}
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-12">
                                <div className="text-gray-400 mb-2">No events found</div>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {!loading && events.length > 0 && (
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                            <div className="text-sm text-gray-600">
                                Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to{' '}
                                {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of{' '}
                                {pagination.total} entries
                                <select
                                    value={perPage}
                                    onChange={handlePerPageChange}
                                    className="ml-3 px-2 py-1 border rounded-md text-sm"
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                            </div>
                            <div className="flex gap-2">
                               <button
                                    onClick={() => handlePageChange(pagination.current_page - 1)}
                                    disabled={pagination.current_page === 1}
                                    className="w-8 h-8 flex items-center justify-center border rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                                >
                                    <IconChevronLeft className="w-4 h-4" />
                                </button>
                                <div className="flex gap-1">
                                    {Array.from({ length: Math.min(5, pagination.last_page) }, (_, i) => {
                                        let pageNum;
                                        if (pagination.last_page <= 5) {
                                            pageNum = i + 1;
                                        } else if (pagination.current_page <= 3) {
                                            pageNum = i + 1;
                                        } else if (pagination.current_page >= pagination.last_page - 2) {
                                            pageNum = pagination.last_page - 4 + i;
                                        } else {
                                            pageNum = pagination.current_page - 2 + i;
                                        }

                                        return (
                                            <button
                                                key={pageNum}
                                                onClick={() => handlePageChange(pageNum)}
                                                className={`w-8 h-8 flex items-center justify-center border rounded-full transition-colors ${
                                                    pagination.current_page === pageNum
                                                        ? 'bg-primary text-white border-primary'
                                                        : 'hover:bg-gray-50'
                                                }`}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    })}
                                </div>
                               <button
                                    onClick={() => handlePageChange(pagination.current_page + 1)}
                                    disabled={pagination.current_page === pagination.last_page}
                                    className="w-8 h-8 flex items-center justify-center border rounded-full
                                    hover:bg-primary/10 transition-colors
                                    disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#3b82f6]/10"
                                >
                                    <IconChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <AddEvent
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleAddEvent}
            />

            <EditEvent
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={handleEditEvent}
                data={editData}
            />

            <DeleteModal
                open={deleteOpen}
                title="Cancel Event"
                message={`Are you sure you want to cancel "${deleteRow?.event_name}"?`}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                onConfirm={handleDeleteEvent}
            />

            {selectedEvent && (
                <AddEventLead
                    open={leadModalOpen}
                    onClose={() => setLeadModalOpen(false)}
                    event={selectedEvent}
                    onSave={(data) => {
                        console.log("Assign leads:", data);
                        fetchEvents(pagination.current_page, searchTerm);
                    }}
                />
            )}
            {selectedEvent && (
                <EventCount
                    open={countModalOpen}
                    onClose={() => {
                        setCountModalOpen(false);
                        setSelectedEvent(null); // Clear selected event
                    }}
                    event={selectedEvent}
                    onSave={(data) => {
                        console.log("Updated event:", data);
                        // Refresh the events list
                        fetchEvents(pagination.current_page, searchTerm);
                        // Optionally update the selected event in state
                        setSelectedEvent(data);
                    }}
                />
            )}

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

export default ManageMarketing;
