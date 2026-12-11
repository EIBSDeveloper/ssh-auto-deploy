import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useEffect, useState, useCallback } from 'react';
import { setPageTitle } from '../../../store/themeConfigSlice';
import Button from '../../../components/Buttons';
import user from '../../../assets/images/auth/user.png';
import Dropdown from '../../../components/Dropdown';
import Badge from '../../../components/Badge';
import Avatar from '../../../components/Avatar';
import IconPlus from '../../../components/Icon/IconPlus';
import DeleteModal from '../../../modals/DeleteModal';
import IconAcademicCap from '../../../components/Icon/IconAcademicCap';
import IconEye from '../../../components/Icon/IconEye';
import IconCaretDown from '../../../components/Icon/IconCaretDown';
import BulkUpload from '../../../modals/lead_marketing/BulkUpload';
import AddLead from '../../../modals/lead_marketing/AddLead';
import EditLead from '../../../modals/lead_marketing/EditLead';
import IconPencil from '../../../components/Icon/IconPencil';
import ConvertStudent from '../../../modals/lead_marketing/ConvertStudent';
import IconTrashLines from '../../../components/Icon/IconTrashLines';
import IconUserCheck from '../../../components/Icon/IconUserCheck';
import AssignStaff from '../../../modals/lead_marketing/AssignStaff';
import BulkAssignStaff from '../../../modals/lead_marketing/BulkAssignStaff';
import IconUpload from '../../../components/Icon/IconUpload';
import IconUser from '../../../components/Icon/IconUser';
import IconSearch from '../../../components/Icon/IconSearch';
import IconInfoCircle from '../../../components/Icon/IconInfoCircle';
import IconFilter from '../../../components/Icon/IconFilter';
import IconX from '../../../components/Icon/IconX';
import IconChevronLeft from '../../../components/Icon/IconChevronLeft';
import IconChevronRight from '../../../components/Icon/IconChevronRight';
import api from '../../../api/axios';
import { toast } from 'react-toastify';
import { ColorInput } from '@mantine/core';
import { encodeId } from '../../../utils/hashId';
import { useAuth } from '../../../hooks/useAuth';

interface Department {
    id: number;
    name: string;
}

interface AssignStaff {
    id: number;
    staff_name: string;
    departments?: Department | null;
}
interface Lead {
    id: number;
    lead_name: string;
    lead_email: string;
    lead_mobile: string;
    lead_value: number;
    lead_priority: 'low' | 'medium' | 'high';
    status: number;
    sub_status: string;
    assign_to: number | null;
    assign_staff?: AssignStaff | null;
    lead_source?: { id: number; name: string };
    created_at: string;
    course_ids: string[];
    course_names: string[];
    contact_type_id?: number; // Add this field
}

interface FilterOptions {
    status?: string;
    priority?: string;
    source_id?: string;
    staff_id?: string;
    course_id?: string;
    date_from?: string;
    date_to?: string;
}
type LeadFilter = {
    status?: string;
    priority?: string;
    source_id?: string;
    staff_id?: string;
    course_id?: string;
    date_from?: string;
    date_to?: string;
};
type Staff = {
  id: number;
  staff_name: string;
};
type Course = {
  id: number;
  course_name: string;
};
const statusMap: Record<number, { label: string; color: any }> = {
    0: { label: 'New', color: 'blue' },
    1: { label: 'Inactive', color: 'gray' },
    3: { label: 'Contacted', color: 'cyan' },
    4: { label: 'Interested', color: 'purple' },
    5: { label: 'Converted', color: 'emerald' },
    6: { label: 'Follow-up', color: 'amber' },
    8: { label: 'Lost', color: 'rose' },
    9: { label: 'Drop', color: 'red' },
};
// Check if status can be changed
const isStatusChangeable = (status: number) => {
    return status !== 5; // Converted status cannot be changed
};

// Sub status options
const subStatusOptions = [
    { value: 'Walkin', label: 'Walkin', color: 'success' },
    { value: 'Normal', label: 'Normal', color: 'info' },
];

// Get sub status badge color
const getSubStatusColor = (subStatus: string) => {
    switch(subStatus) {
        case 'Walkin': return 'success';
        case 'Normal': return 'info';
        case 'Online': return 'primary';
        case 'Reference': return 'warning';
        case 'Call': return 'secondary';
        default: return 'secondary';
    }
};



const priorityColors = {
    low: 'dark',
    medium: 'info',
    high: 'danger'
};

const priorityOptions = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' }
];

const statusOptions = [
    { value: '0', label: 'New' },
    { value: '3', label: 'Contacted' },
    { value: '4', label: 'Interested' },
    { value: '5', label: 'Converted' },
    { value: '6', label: 'Follow-up' },
    { value: '7', label: 'Lost' }
];

const ManageLead = () => {
    const dispatch = useDispatch();
    const [leads, setLeads] = useState<Lead[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [perPage, setPerPage] = useState(25);
    const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<FilterOptions>({});
    const [leadSources, setLeadSources] = useState<{ id: number; name: string }[]>([]);
    const [leadStaff, setLeadStaff] = useState<Staff[]>([]);
    const [leadCourseOptions, setLeadCourseOptions] = useState<Course[]>([]);
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        per_page: 25,
        total: 0
    });

    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [convertStud, setConvertStud] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [studData, setStudData] = useState<any>(null);
    const [bulkUpload, setBulkUpload] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);
    const [assignStaff, setAssignStaff] = useState(false);
    const [staffData, setStaffData] = useState<any>(null);
    const [bulkAssign, setBulkAssign] = useState(false);
    const [selectedRows, setSelectedRows] = useState<number[]>([]);
    const [selectAll, setSelectAll] = useState(false);


    useEffect(() => {
        dispatch(setPageTitle('Manage Lead'));
    }, [dispatch]);

    // Fetch lead sources
    useEffect(() => {
        const fetchLeadSources = async () => {
            try {
                const response = await api.get('/source/list');
                if (response.data.status === 200) {
                    setLeadSources(response.data.data);
                }
            } catch (error) {
                console.error('Error fetching lead sources:', error);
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

     useEffect(() => {
        const fetchCourse = async () => {
            try {
                const response = await api.get('/course/lists');
                if (response.data.status === true || response.data.status === 200) {
                    const courseData = response.data.data?.data || response.data.data || [];
                    setLeadCourseOptions(courseData);
                }
            } catch (error) {
                console.error('Error fetching source:', error);
                toast.error('Failed to load course Data');
            }
        };

        fetchCourse();

    }, []);
    // Add this state
    const [activeTab, setActiveTab] = useState<'lead' | 'others'>('lead');
    // Add this function to fetch leads with tab filter
    const fetchLeadsByTab = async (tab: 'lead' | 'others', page = 1, search = '', filtersParams: LeadFilter = {}, per_page = perPage) => {
        setLoading(true);
        try {
            const params: any = {
                page: page,
                per_page: per_page,
                search: search,
                custom_type: tab // Add custom_type parameter
            };

            // Add filters to params
            if (filtersParams.status) params.status = filtersParams.status;
            if (filtersParams.priority) params.priority = filtersParams.priority;
            if (filtersParams.source_id) params.source_id = filtersParams.source_id;
            if (filtersParams.staff_id) params.staff_id = filtersParams.staff_id;
            if (filtersParams.course_id) params.course_id = filtersParams.course_id;
            if (filtersParams.date_from) params.date_from = filtersParams.date_from;
            if (filtersParams.date_to) params.date_to = filtersParams.date_to;

            const response = await api.get('/lead/list', { params });
            if (response.data.status === true) {
                setLeads(response.data.data.data);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total
                });
                setSelectedRows([]);
                setSelectAll(false);
            }
        } catch (error) {
            console.error('Error fetching leads:', error);
            toast.error('Failed to fetch leads');
        } finally {
            setLoading(false);
        }
    };
    // Handle tab change
    const handleTabChange = (tab: 'lead' | 'others') => {
        setActiveTab(tab);
        setSearchTerm('');
        setFilters({});
        fetchLeadsByTab(tab, 1, '', {}, perPage);
    };

    // Fetch leads from API
    // Update your existing fetchLeads function
    const fetchLeads = async (page = 1, search = '', filtersParams: LeadFilter = {}, per_page = perPage) => {
        setLoading(true);
        try {
            const params: any = {
                page: page,
                per_page: per_page,
                search: search,
                custom_type: activeTab // Add active tab
            };

            // Add filters to params
            if (filtersParams.status) params.status = filtersParams.status;
            if (filtersParams.priority) params.priority = filtersParams.priority;
            if (filtersParams.source_id) params.source_id = filtersParams.source_id;
            if (filtersParams.staff_id) params.staff_id = filtersParams.staff_id;
            if (filtersParams.course_id) params.course_id = filtersParams.course_id;
            if (filtersParams.date_from) params.date_from = filtersParams.date_from;
            if (filtersParams.date_to) params.date_to = filtersParams.date_to;

            const response = await api.get('/lead/list', { params });
            if (response.data.status === true) {
                setLeads(response.data.data.data);
                setPagination({
                    current_page: response.data.data.current_page,
                    last_page: response.data.data.last_page,
                    per_page: response.data.data.per_page,
                    total: response.data.data.total
                });
                setSelectedRows([]);
                setSelectAll(false);
            }
        } catch (error) {
            console.error('Error fetching leads:', error);
            toast.error('Failed to fetch leads');
        } finally {
            setLoading(false);
        }
    };

    // In your table component
    const handleSubStatusChange = async (leadId: number, newSubStatus: string) => {
        try {
            const response = await api.put(`/lead/sub-status/${leadId}`, {
                sub_status: newSubStatus
            });

            if (response.data.status) {
                toast.success('Sub status updated successfully');
                // Refresh leads list
                fetchLeads();
            }
        } catch (error: any) {
            console.error('Failed to update sub status:', error);
            toast.error(error.response?.data?.message || 'Failed to update sub status');
        }
    };

    // Handle search with debounce
    const handleSearch = (value: string) => {
        setSearchTerm(value);
        if (searchTimeout) clearTimeout(searchTimeout);
        const timeout = setTimeout(() => {
            fetchLeads(1, value, filters);
        }, 500);
        setSearchTimeout(timeout);
    };

    // Handle filter change
    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    // Apply filters
    const applyFilters = () => {
        setShowFilters(false);
        fetchLeads(1, searchTerm, filters);
    };

    // Clear filters
    const clearFilters = () => {
        setFilters({});
        setSearchTerm('');
        fetchLeads(1, '', {});
    };

    // Handle page change
    const handlePageChange = (page: number) => {
        if (page < 1 || page > pagination.last_page) return;
        fetchLeads(page, searchTerm, filters);
    };
      // Handle per page change
    const handlePerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newPerPage = Number(e.target.value);
        setPerPage(newPerPage);
        // Update pagination state and fetch leads with new per_page
        setPagination(prev => ({ ...prev, per_page: newPerPage, current_page: 1 }));
        // Fetch leads with new per_page value
        fetchLeads(1, searchTerm, filters, newPerPage);
    };

    // Handle select all
    const handleSelectAll = () => {
        if (selectAll) {
            setSelectedRows([]);
        } else {
            setSelectedRows(leads.map(lead => lead.id));
        }
        setSelectAll(!selectAll);
    };

    // Handle single row selection
    const handleRowSelect = (id: number) => {
        if (selectedRows.includes(id)) {
            setSelectedRows(selectedRows.filter(rowId => rowId !== id));
            setSelectAll(false);
        } else {
            setSelectedRows([...selectedRows, id]);
            if (selectedRows.length + 1 === leads.length) {
                setSelectAll(true);
            }
        }
    };

    const handleSave = async (data: any) => {
        try {
            const response = await api.post('/lead/add', {
                lead_name: data.lead_name,
                lead_source_id: data.lead_source_id,
                lead_mobile: data.lead_mobile,
                lead_email: data.lead_email,
                lead_value: data.lead_value,
                lead_priority: data.lead_priority,
                assign_to: data.assign_to,
                course_ids: data.course_ids,
                insta_id: data.insta_id,
                address: data.address,
                qualification: data.qualification
            });

            if (response.data.status === true) {
                toast.success('Lead created successfully');
                fetchLeads(1, searchTerm, filters);
                return true;
            }
             return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to create lead';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleUpdate = async (id: number, data: any) => {
        try {
            const response = await api.put(`/lead/update/${id}`, {
                lead_name: data.lead_name,
                lead_source_id: data.lead_source_id,
                lead_mobile: data.lead_mobile,
                lead_email: data.lead_email,
                lead_value: data.lead_value,
                lead_priority: data.lead_priority,
                assign_to: data.assign_to,
                course_ids: data.course_ids,
                insta_id: data.insta_id,
                address: data.address,
                qualification: data.qualification
            });

            if (response.data.status === true) {
                toast.success('Lead updated successfully');
                fetchLeads(pagination.current_page, searchTerm, filters);
                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to update lead';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleDelete = async () => {
        if (!deleteRow) return;

        try {
            const response = await api.delete(`/lead/delete/${deleteRow.id}`);
            if (response.data.status === true) {
                toast.success('Lead deleted successfully');
                if (leads.length === 1 && pagination.current_page > 1) {
                    fetchLeads(pagination.current_page - 1, searchTerm, filters);
                } else {
                    fetchLeads(pagination.current_page, searchTerm, filters);
                }
                setDeleteOpen(false);
                setDeleteRow(null);
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to delete lead';
            toast.error(errorMsg);
        }
    };

    const handleStatusChange = async (id: number, status: number) => {
        try {
            const response = await api.put(`/lead/status/${id}`, { status });

            if (response.data.status === true) {
                toast.success(response.data.message);

                fetchLeads(pagination.current_page, searchTerm, filters);

                //  force dropdown close AFTER success
                document.body.click();
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to update status';
            toast.error(errorMsg);
        }
    };

    const handleAssignStaff = async (id: number, data: any) => {
        try {
            const response = await api.post(`/lead/assign-staff/${id}`, {
                assign_staff_id: data.assign_staff_id
            });

            if (response.data.status === true) {
                toast.success('Staff assigned successfully');
                fetchLeads(pagination.current_page, searchTerm, filters);
                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to assign staff';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleBulkAssign = async (leadIds: number[], data: any) => {
        try {
            const response = await api.post('/lead/bulk-assign', {
                lead_ids: leadIds,
                assign_staff_id: data.assign_staff_id
            });

            if (response.data.status === true) {
                toast.success(response.data.message || `Assigned staff to ${leadIds.length} leads`);
                fetchLeads(pagination.current_page, searchTerm, filters);
                setSelectedRows([]);
                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to assign staff';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleConvertToStudent = async (conversionData: any) => {
        try {
            const response = await api.post(`/lead/convert-student/${conversionData.lead_id}`, {
                course_category_id: conversionData.course_category_id,
                enrollment_date: conversionData.enrollment_date,
                fees_paid: conversionData.fees_paid,
                total_fees: conversionData.total_fees,
                user_name: conversionData.user_name,
                password: conversionData.password,
                dob: conversionData.dob,
                address: conversionData.address,
                emergency_name: conversionData.emergency_name,
                emergency_phone: conversionData.emergency_phone,
                notes: conversionData.notes,
            });

            if (response.data.status === true) {
                toast.success(response.data.message || 'Lead converted to student successfully');
                // Refresh the leads list
                fetchLeads(pagination.current_page, searchTerm, filters);

                // Optionally, show invoice/download link
                if (response.data.data.invoice_number) {
                    toast.info(`Invoice Number: ${response.data.data.invoice_number}`, {
                        autoClose: 5000,
                    });
                }

                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to convert lead';
            toast.error(errorMsg);
            return false;
        }
    };

    // Skeleton Loader Component
    const LeadSkeleton = () => (
        <tr className="animate-pulse border-b">
            <td className="px-4 py-3">
                <div className="w-4 h-4 bg-gray-200 rounded-md"></div>
            </td>

            <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                        <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 w-40 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </td>

            <td className="px-4 py-3">
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
            </td>

            <td className="px-4 py-3">
                <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </td>

            <td className="px-4 py-3">
                <div className="h-6 w-16 bg-gray-200 rounded"></div>
            </td>

            <td className="px-4 py-3">
                <div className="h-6 w-24 bg-gray-200 rounded"></div>
            </td>

            <td className="px-4 py-3">
                <div className="h-6 w-16 bg-gray-200 rounded"></div>
            </td>

            <td className="px-4 py-3">
                <div className="h-8 w-24 bg-gray-200 rounded"></div>
            </td>
        </tr>
    );

    useEffect(() => {
        fetchLeads();
    }, []);

    return (
        <>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/manage_leads" className="text-primary text-lg hover:underline">
                            Manage Lead
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Leads & Marketing</span>
                    </li>
                </ul>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                    {selectedRows.length > 0 && (
                        <Button
                            icon={<IconUserCheck />}
                            variant="secondary"
                            iconPosition="left"
                            onClick={() => setBulkAssign(true)}
                        >
                            Bulk Assign ({selectedRows.length})
                        </Button>
                    )}
                    <Button
                        icon={<IconUpload />}
                        variant='secondary'
                        iconPosition="left"
                        onClick={() => setBulkUpload(true)}
                    >
                        Bulk Upload
                    </Button>
                    {hasPermission('leads.create') && (
                        <Button
                            icon={<IconPlus />}
                            iconPosition="left"
                            onClick={() => setOpen(true)}
                        >
                            Add Lead
                        </Button>
                    )}
                </div>
            </div>

            <div className="pt-4">
                  {/* Tabs */}
                <div className="mb-4 border-b border-gray-200">
                    <div className="flex gap-4">
                        <button
                            onClick={() => handleTabChange('lead')}
                            className={`pb-3 px-4 font-medium text-sm transition-colors relative ${
                                activeTab === 'lead'
                                    ? 'text-primary border-b-2 border-primary'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <span className="flex items-center gap-2">
                                Lead
                            </span>
                        </button>
                        <button
                            onClick={() => handleTabChange('others')}
                            className={`pb-3 px-4 font-medium text-sm transition-colors relative ${
                                activeTab === 'others'
                                    ? 'text-primary border-b-2 border-primary'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <span className="flex items-center gap-2">
                                Others
                            </span>
                        </button>
                    </div>
                </div>
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    {/* Search and Filter Bar */}
                    <div className="flex flex-col sm:flex-row justify-end items-start sm:items-center gap-4 mb-4">
                        <div className="relative w-full sm:w-64">
                            {/* <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" /> */}
                            <input
                                type="text"
                                placeholder="Search by name, email or mobile..."
                                value={searchTerm}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="w-full pl-4 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                            />
                        </div>
                        <div className="flex gap-2">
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
                    </div>

                    {/* Filter Panel */}
                    {showFilters && (
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
                            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Status</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.status || ''}
                                        onChange={(e) => handleFilterChange('status', e.target.value)}
                                    >
                                        <option value="">All Status</option>
                                        {statusOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Priority</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.priority || ''}
                                        onChange={(e) => handleFilterChange('priority', e.target.value)}
                                    >
                                        <option value="">All Priority</option>
                                        {priorityOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Lead Source</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.source_id || ''}
                                        onChange={(e) => handleFilterChange('source_id', e.target.value)}
                                    >
                                        <option value="">All Sources</option>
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
                                 <div>
                                    <label className="block text-sm font-medium mb-1">Course</label>
                                    <select
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.course_id || ''}
                                        onChange={(e) => handleFilterChange('course_id', e.target.value)}
                                    >
                                        <option value="">All Course</option>
                                        {leadCourseOptions.map(course => (
                                            <option key={course.id} value={course.id}>
                                                {course.course_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                 <div>
                                    <label className="block text-sm font-medium mb-1">From Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_from}
                                        onChange={(e) => handleFilterChange('date_from', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">To Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                                        value={filters.date_to}
                                        onChange={(e) => handleFilterChange('date_to', e.target.value)}
                                    />
                                </div>

                            </div>
                            <div className="mt-4 flex justify-end">
                                <Button onClick={applyFilters}>
                                    Apply Filters
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Leads Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px]">
                            <thead className="bg-gray-50 border-b">
                                <tr>
                                    <th className="w-12 px-4 py-3">
                                        <input
                                            type="checkbox"
                                            checked={selectAll}
                                            onChange={handleSelectAll}
                                            className="w-5 h-5 rounded-xl border-gray-300 accent-primary cursor-pointer focus:ring-primary"
                                        />
                                    </th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Lead Information</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Assigned To</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Potential Value</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Priority</th>
                                    <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Lead Source</th>
                                    {/* Only show Status and Sub Status for Lead tab */}
                                    {activeTab === 'lead' && (
                                        <>
                                            <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Status</th>
                                            <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Sub Status</th>
                                            <th className="text-left px-4 py-3 font-black text-md text-[#495057]">Actions</th>
                                        </>
                                    )}

                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 8 }).map((_, index) => (
                                        <LeadSkeleton key={index} />
                                    ))
                                ) : leads.length > 0 ? (
                                    leads.map((lead) => (
                                        <tr key={lead.id} className="border-b hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedRows.includes(lead.id)}
                                                    onChange={() => handleRowSelect(lead.id)}
                                                    className="w-5 h-5 rounded-xl border-gray-300 accent-primary cursor-pointer focus:ring-primary"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <Avatar size="md" name={lead.lead_name}>
                                                    </Avatar>
                                                    <div>
                                                        <div className="font-bold text-sm">{lead.lead_name}</div>
                                                        <div className="text-xs text-gray-500">{lead.lead_email || lead.lead_mobile}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-semibold text-gray-900">
                                                        {lead.assign_staff?.staff_name || "Unassigned"}
                                                    </span>
                                                    <span className="text-xs text-gray-500">
                                                        {lead.assign_staff?.departments?.name || "No Department"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 relative group">
                                                <span className="font-bold text-gray-900">
                                                    ₹ {Number(lead.lead_value || 0).toLocaleString('en-IN')}
                                                </span>
                                                <span className="ml-2 text-gray-400 cursor-pointer">
                                                    <IconInfoCircle className="w-5 h-5" />
                                                </span>
                                                {/* Tooltip */}
                                                <div className="absolute left-0 top-full mt-2 hidden group-hover:block z-50">
                                                    <div className="bg-black text-white text-xs rounded-lg p-3 w-64 shadow-lg">
                                                        <div className="font-semibold mb-2 text-yellow-300">
                                                            Course Details
                                                        </div>
                                                        {lead.course_names?.length > 0 ? (
                                                            <ul className="space-y-1 list-disc pl-4">
                                                                {lead.course_names.map((course, index) => (
                                                                    <li key={index}>{course}</li>
                                                                ))}
                                                            </ul>
                                                        ) : (
                                                            <span className="text-gray-300">No Courses</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    color={priorityColors[lead.lead_priority] as any}
                                                    variant="outline"
                                                    rounded
                                                >
                                                    {lead.lead_priority?.toUpperCase() || '-'}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="px-2 py-1 text-xs font-semibold inline-flex items-center bg-yellow-300 text-slate-900 rounded-full">
                                                    {lead.lead_source?.name || '-'}
                                                </span>
                                            </td>
                                            {/* Only show Status and Sub Status for Lead tab */}
                                            {activeTab === 'lead' && (
                                                <>
                                                    <td className="px-4 py-3">
                                                        <div className="relative">
                                                            {lead.status === 5 ? (
                                                                // Show only badge without dropdown for Converted
                                                                <Badge
                                                                    color={statusMap[lead.status]?.color}
                                                                    variant="outline"
                                                                    className="text-xs flex items-center gap-1 cursor-default"
                                                                    rounded
                                                                >
                                                                    {statusMap[lead.status]?.label || 'New'}
                                                                </Badge>
                                                            ) : (
                                                                // Show dropdown with status options
                                                                <Dropdown
                                                                    btnClassName="cursor-pointer"
                                                                    placement="bottom-end"
                                                                    closeOnItemClick={false}
                                                                    button={
                                                                        <Badge
                                                                            color={statusMap[lead.status]?.color}
                                                                            variant="outline"
                                                                            className="text-xs flex items-center gap-1 cursor-pointer"
                                                                            rounded
                                                                        >
                                                                            {statusMap[lead.status]?.label || 'New'}
                                                                            <IconCaretDown />
                                                                        </Badge>
                                                                    }
                                                                >
                                                                    <ul className="text-dark !py-0 font-semibold text-xs">
                                                                        {Object.entries(statusMap).map(([key, value]) => {
                                                                            const statusKey = parseInt(key);
                                                                            // Disable "Converted" option if lead is already converted
                                                                            const isDisabled = statusKey === 5 && lead.status !== 5;

                                                                            return (
                                                                                <li
                                                                                    key={key}
                                                                                    className={`cursor-pointer px-2 py-1 hover:bg-gray-100 ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        if (!isDisabled) {
                                                                                            handleStatusChange(lead.id, statusKey);
                                                                                        }
                                                                                    }}
                                                                                >
                                                                                    <Badge
                                                                                        color={value.color}
                                                                                        variant="outline"
                                                                                        className="text-xs w-full justify-start"
                                                                                        rounded
                                                                                    >
                                                                                        {value.label}
                                                                                        {isDisabled}
                                                                                    </Badge>
                                                                                </li>
                                                                            );
                                                                        })}
                                                                    </ul>
                                                                </Dropdown>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="relative">
                                                            <Dropdown
                                                                btnClassName="cursor-pointer"
                                                                placement="bottom-end"
                                                                button={
                                                                    <Badge
                                                                        color={getSubStatusColor(lead.sub_status)}
                                                                        variant="outline"
                                                                        className="text-xs flex items-center gap-1 cursor-pointer"
                                                                        rounded
                                                                    >
                                                                        {lead.sub_status || 'Not Set'}
                                                                        <IconCaretDown className="w-3 h-3" />
                                                                    </Badge>
                                                                }
                                                            >
                                                                <ul className="text-dark !py-0 font-semibold text-xs min-w-[140px]">
                                                                    {subStatusOptions.map((option) => (
                                                                        <li
                                                                            key={option.value}
                                                                            className={`cursor-pointer px-2 py-1.5 hover:bg-gray-100 ${
                                                                                lead.sub_status === option.value ? 'bg-gray-50' : ''
                                                                            }`}
                                                                            onMouseDown={(e) => {
                                                                                e.preventDefault();
                                                                                handleSubStatusChange(lead.id, option.value);
                                                                            }}
                                                                        >
                                                                            <Badge
                                                                                color={option.color as any}
                                                                                variant="outline"
                                                                                className="text-xs w-full justify-start"
                                                                                rounded
                                                                            >
                                                                                {option.label}
                                                                            </Badge>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </Dropdown>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex gap-2 group">
                                                            {hasPermission('leads.edit') && (
                                                                <button
                                                                    className="text-dark hover:text-primary transition-colors"
                                                                    onClick={() => {
                                                                        setEditData(lead);
                                                                        setEditOpen(true);
                                                                    }}
                                                                >
                                                                    <IconPencil />
                                                                </button>
                                                            )}
                                                            {hasPermission('leads.view') && (
                                                                <Link to={`/lead_view/${encodeId(lead.id)}`} className="text-dark hover:text-primary transition-colors">
                                                                    <IconEye />
                                                                </Link>
                                                            )}
                                                            {/* Only show Convert button for Lead tab */}
                                                            {activeTab === 'lead' && hasPermission('leads.convert') && lead.status !== 5 && (
                                                                <button
                                                                    className="text-dark hover:text-primary transition-colors"
                                                                    onClick={() => {
                                                                        setStudData(lead);
                                                                        setConvertStud(true);
                                                                    }}
                                                                >
                                                                    <IconAcademicCap />
                                                                </button>
                                                            )}
                                                            {hasPermission('leads.assign') && lead.status !== 5 && (
                                                            <button
                                                                className="text-dark hover:text-primary transition-colors"
                                                                onClick={() => {
                                                                    setStaffData(lead);
                                                                    setAssignStaff(true);
                                                                }}
                                                            >
                                                                <IconUserCheck />
                                                            </button>
                                                            )}
                                                            {hasPermission('leads.delete') && lead.status !== 5 && (
                                                            <button
                                                                className="text-danger opacity-0 group-hover:opacity-100 transition-all duration-200"
                                                                onClick={() => {
                                                                    setDeleteRow(lead);
                                                                    setDeleteOpen(true);
                                                                }}
                                                            >
                                                                <IconTrashLines />
                                                            </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </>
                                            )}

                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={activeTab === 'lead' ? 9 : 7} className="text-center py-12">
                                            <div className="text-gray-400">
                                                <IconUser className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                                <p className="text-lg">No {activeTab === 'lead' ? 'leads' : 'records'} found</p>
                                                <p className="text-sm mt-1">Try adjusting your search or filters</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {!loading && leads.length > 0 && (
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
            <AssignStaff
                open={assignStaff}
                onClose={() => {
                    setAssignStaff(false);
                    setStaffData(null);
                }}
                onSave={(data) => handleAssignStaff(staffData?.id, data)}
                data={staffData}
            />

            <BulkAssignStaff
                open={bulkAssign}
                onClose={() => setBulkAssign(false)}
                onSave={(data) => handleBulkAssign(selectedRows, data)}
                selectedCount={selectedRows.length}
            />

            <BulkUpload
                open={bulkUpload}
                onClose={() => setBulkUpload(false)}
                onSave={async () => {
                    await fetchLeads(1, searchTerm, filters);
                    return true;
                }}
            />

            <AddLead
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />

            <EditLead
                open={editOpen}
                onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={handleUpdate}
                data={editData}
            />

            <ConvertStudent
                open={convertStud}
                onClose={() => {
                    setConvertStud(false);
                    setStudData(null);
                }}
                onSave={handleConvertToStudent}
                data={studData}
            />

            <DeleteModal
                open={deleteOpen}
                title="Delete Lead"
                message={`Are you sure you want to delete ${deleteRow?.lead_name}?`}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                onConfirm={handleDelete}
            />
        </>
    );
};

export default ManageLead;
