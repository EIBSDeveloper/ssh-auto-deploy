import { useState, useEffect } from "react";
import Badge from "../components/Badge";
import IconFile from "../components/Icon/IconFile";
import IconTarget from "../components/Icon/IconTarget";
import IconUser from "../components/Icon/IconUser";
import Offcanvas from "../components/OffCanvas";
import Tabs from "../components/Tabs";
import Avatar from "../components/Avatar";
import IconCashBanknotes from "../components/Icon/IconCashBanknotes";
import IconMapPin from "../components/Icon/IconMapPin";
import IconBuilding from "../components/Icon/IconBuilding";
import Button from "../components/Buttons";
import IconSquareCheck from "../components/Icon/IconSquareCheck";
import IconPlus from "../components/Icon/IconPlus";
import AddKRA from "../modals/manage_staff/AddKRA";
import AddMonthlyKPI from "../modals/manage_staff/AddMonthlyKPI";
import IconPencil from "../components/Icon/IconPencil";
import IconTrashLines from "../components/Icon/IconTrashLines";
import EditKRA from "../modals/manage_staff/EditKRA";
import MonthPicker from "../components/MonthPicker";
import DeleteModal from "../modals/DeleteModal";
import AddSingleKPI from "../modals/manage_staff/AddSingleKPI";
import EditKPI from "../modals/manage_staff/EditKPI";
import UploadDocument from "../modals/manage_staff/UploadDocument";
import IconDownload from "../components/Icon/IconDownload";
import IconClock from "../components/Icon/IconClock";
import IconTag from "../components/Icon/IconTag";
import api from '../api/axios';
import { toast } from 'react-toastify';
import config from '../config';

interface Props {
    open: boolean;
    onClose: () => void;
    data: any;
    onSave?: (payload: any) => void;
}

const ViewStaff = ({ open, onClose, data }: Props) => {
    const [loading, setLoading] = useState(true);
    const [staffData, setStaffData] = useState<any>(null);
    const [documents, setDocuments] = useState<any[]>([]);
    const [staticKra, setStaticKra] = useState<any>(null);
    const [customKras, setCustomKras] = useState<any[]>([]);

    const [activeTab, setActiveTab] = useState("personal_info");
    const [selectedKRA, setSelectedKRA] = useState<any>(null);
    const [selectedKPI, setSelectedKPI] = useState<any>(null);
    const [editKRAOpen, setEditKRAOpen] = useState(false);
    const [editKPIOpen, setEditKPIOpen] = useState(false);

    const tabData = [
        { id: 'personal_info', label: 'Personal Info', icon: <IconUser /> },
        { id: 'kpi_meteric', label: 'KRA & Metrics', icon: <IconTarget /> },
    ];

    const [openKra, setOpenKra] = useState(false);
    const [openMonthlyKPI, setOpenMonthlyKPI] = useState(false);
    const [openSingleKpi, setOpenSingleKpi] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteItem, setDeleteItem] = useState<{ type: 'kra' | 'kpi', data: any } | null>(null);
    const [fileUpload, setFileUpload] = useState(false);
    const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
    const storageBaseUrl = config.storageUrl;

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const formatMonthForAPI = (date: Date): string => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    };

    useEffect(() => {
        if (open && data?.id) {
            fetchStaffData();
        }
    }, [open, data?.id, selectedMonth]);

    const fetchStaffData = async () => {
        setLoading(true);
        try {
            const monthParam = formatMonthForAPI(selectedMonth);
            const response = await api.get(`/staff/view/${data?.id}?month=${monthParam}`);
            if (response.data.status) {
                const staff = response.data.data;
                setStaffData(staff);
                setDocuments(staff.documents || []);

                // Separate static and custom KRAs
                const staticKraItem = staff.kras?.find((k: any) => k.is_static === true);
                const customKraItems = staff.kras?.filter((k: any) => k.is_static === false) || [];

                setStaticKra(staticKraItem || null);
                setCustomKras(customKraItems);
            }
        } catch (error) {
            console.error('Failed to fetch staff data:', error);
            toast.error('Failed to load staff details');
        } finally {
            setLoading(false);
        }
    };

    const handleMonthChange = (date: Date | null) => {
        if (date) {
            setSelectedMonth(date);
        }
    };

    const handleDownloadDocument = async (docId: number, fileName: string) => {
        try {
            const response = await api.get(`/staff/document/download/${docId}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success('Download started');
        } catch (error) {
            console.error('Download failed:', error);
            toast.error('Failed to download document');
        }
    };

    const handleDocumentSave = async (formData: any) => {
        try {
            const uploadData = new FormData();
            uploadData.append('name', formData.name);
            uploadData.append('document', formData.document);

            const response = await api.post(`/staff/document/${data?.id}`, uploadData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.status) {
                toast.success('Document uploaded successfully');
                fetchStaffData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to upload document');
            return false;
        }
    };

    const handleKRAUpdate = async (kraId: number, kraData: any) => {
        try {
            const response = await api.put(`/staff/kra_update/${kraId}`, kraData);
            if (response.data.status) {
                toast.success('KRA updated successfully');
                fetchStaffData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update KRA');
            return false;
        }
    };

    const handleKRADelete = async (kraId: number) => {
        try {
            const response = await api.delete(`/staff/kra/${kraId}`);
            if (response.data.status) {
                toast.success('KRA deleted successfully');
                fetchStaffData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete KRA');
            return false;
        }
    };

    const handleKRASave = async (kraData: any) => {
        toast.success('KRA created successfully');
        fetchStaffData();
        return true;
    };

    const handleMonthlyKPISave = async () => {
        fetchStaffData();
        return true;
    };

    const handleKPISave = async (kpiData: any) => {
        fetchStaffData();
        return true;
    };

    const handleKPIUpdate = async (kpiId: number, kpiData: any) => {
        try {
            const response = await api.put(`/staff/kpi/${kpiId}`, kpiData);
            if (response.data.status) {
                toast.success('KPI updated successfully');
                fetchStaffData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update KPI');
            return false;
        }
    };

    const handleKPIDelete = async (kpiId: number) => {
        try {
            const response = await api.delete(`/staff/kpi/${kpiId}`);
            if (response.data.status) {
                toast.success('KPI deleted successfully');
                fetchStaffData();
                return true;
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete KPI');
            return false;
        }
    };

    const handleDeleteConfirm = async () => {
        if (!deleteItem) return;
        let success = false;
        if (deleteItem.type === 'kra') {
            success = (await handleKRADelete(deleteItem.data.id)) ?? false;
        } else if (deleteItem.type === 'kpi') {
            success = (await handleKPIDelete(deleteItem.data.id)) ?? false;
        }
        if (success) {
            setDeleteOpen(false);
            setDeleteItem(null);
        }
    };

    if (loading && !staffData) {
        return (
            <Offcanvas open={open} title="View Staff" onClose={onClose} width="800px">
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            </Offcanvas>
        );
    }

    return (
        <>
            <Offcanvas open={open} title="View Staff" onClose={onClose} width="800px">
                <div className="flex flex-col h-full">
                    {/* Header Section */}
                    <div className="bg-gradient-to-r from-rose-700 to-red-900 text-white p-6 rounded-md mb-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                {staffData?.avatar ? (
                                    <Avatar src={staffData.avatar} size="lg" />
                                ) : (
                                    <div className="w-20 h-20 rounded-xl bg-gradient-to-tr from-pink-500 to-white flex items-center justify-center text-3xl text-black font-bold">
                                        {staffData?.name?.[0]?.toUpperCase() || data?.name?.[0]?.toUpperCase() || "A"}
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-xl font-semibold">
                                            {staffData?.name || data?.name || ""}
                                        </h2>
                                        <Badge color="dark" variant="filled" className="text-base text-white font-bold rounded-full">
                                            {staffData?.role || data?.role}
                                        </Badge>
                                    </div>
                                    <span className="text-sm text-slate-200">
                                        {staffData?.department || data?.department || ""} • ID: {staffData?.badge_id || data?.badge_id}
                                    </span>
                                    <div className="flex gap-3 mt-2 text-sm">
                                        <span className="bg-white/35 px-3 py-1 rounded-full">
                                            {staffData?.email || data?.email}
                                        </span>
                                        <span className="bg-white/35 px-3 py-1 rounded-full">
                                            {staffData?.phone || data?.phone}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-center gap-1">
                                <div className="bg-yellow-400 text-black px-3 py-1 rounded-lg font-semibold">
                                    ⭐
                                </div>
                                <div className="flex items-center justify-center gap-1">
                                    <span className="text-xs opacity-90">DOJ</span>
                                    <span className="text-xs opacity-90">:</span>
                                    <span className="text-sm font-medium">
                                        {formatDate(staffData?.doj || data?.doj)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <Tabs tabs={tabData} defaultTab="personal_info" onChange={(tabId) => setActiveTab(tabId)} />

                    {/* Month filter - Only show in KRA & Metrics tab */}
                    {activeTab === "kpi_meteric" && (
                        <div className="mt-4 mb-2 flex justify-end">
                            <MonthPicker value={selectedMonth} onChange={handleMonthChange} />
                        </div>
                    )}

                    {/* Personal Info Tab */}
                    {activeTab === "personal_info" && (
                        <div className="mt-4">
                            <h3 className="text-pink-600 font-bold mb-4">Basic Information</h3>
                            <div className="grid grid-cols-3 gap-4 text-sm mb-4">
                                <div className="flex flex-col gap-1">
                                    <div className="flex flex-row items-center gap-2">
                                        <IconBuilding />
                                        <span className="text-gray-600">Branch</span>
                                    </div>
                                    <span className="font-medium">{staffData?.branch_name || 'N/A'}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <div className="flex flex-row items-center gap-2">
                                        <IconCashBanknotes />
                                        <span className="text-gray-600">Salary</span>
                                    </div>
                                    <span className="font-medium">₹ {staffData?.salary?.toLocaleString() || 'N/A'}/-</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <div className="flex flex-row items-center gap-2">
                                        <IconClock />
                                        <span className="text-gray-600">Shift</span>
                                    </div>
                                    <span className="font-medium">{staffData?.shift_name || 'N/A'}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <div className="flex flex-row items-center gap-2">
                                        <IconTag />
                                        <span className="text-gray-600">Skill Tag</span>
                                    </div>
                                    <span className="font-medium">{staffData?.skills || 'N/A'}</span>
                                </div>
                                <div className="flex flex-col gap-1 col-span-2">
                                    <div className="flex flex-row items-center gap-2">
                                        <IconMapPin />
                                        <span className="text-gray-600">Address</span>
                                    </div>
                                    <span className="font-medium">{staffData?.address || 'N/A'}</span>
                                </div>
                            </div>

                            {/* Documents Section */}
                            <div className="flex flex-row justify-between items-center gap-3 mb-4">
                                <h3 className="text-pink-600 font-bold">Documents Upload</h3>
                                <Button variant="primary" icon={<IconPlus />} onClick={() => setFileUpload(true)}>
                                    Upload Document
                                </Button>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                {documents.length > 0 ? (
                                    documents.map((doc) => (
                                        <div key={doc.id} className="flex justify-between items-center gap-3 border p-2 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <span className="bg-gray-100 rounded-md p-2">
                                                    <IconFile />
                                                </span>
                                                <span className="text-black text-base truncate max-w-[150px]">{doc.name}</span>
                                            </div>
                                            <span className="cursor-pointer hover:text-blue-600" onClick={() => handleDownloadDocument(doc.id, doc.document_name)}>
                                                <IconDownload />
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="col-span-3 text-center text-gray-500 py-4">No documents uploaded</div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* KRA & Metrics Tab */}
                    {activeTab === "kpi_meteric" && (
                        <div className="mt-4 space-y-6 pb-6">
                            <div className="flex flex-row justify-between items-center gap-3">
                                <h3 className="text-pink-600 font-bold">KRA & KPI Metrics</h3>
                                <div className="flex flex-row justify-end items-center gap-3">
                                    {/* Button to update monthly KPI values */}
                                    <Button variant="primary" icon={<IconSquareCheck />} onClick={() => setOpenMonthlyKPI(true)}>
                                        Update Monthly KPIs
                                    </Button>

                                </div>
                            </div>

                            <div className="space-y-6">
                                {/* Static KRA Section (Branch Profitability) */}
                                {/* {staticKra && (
                                    <div className="bg-white rounded-2xl border shadow-sm border-rose-200">
                                        <div className="flex justify-between items-center p-4 border-b bg-rose-50 rounded-t-2xl">
                                            <div>
                                                <h4 className="font-semibold text-black">{staticKra.kra_title}</h4>
                                                <span className="text-sm text-dark">Component Weight: {staticKra.weightage}%</span>
                                                <span className="ml-2 text-xs text-rose-500">(Static - Auto-generated)</span>
                                            </div>
                                        </div>
                                        <div className="p-4 space-y-4">
                                            {staticKra.kpis?.map((kpi: any) => (
                                                <div key={kpi.metric_name} className="bg-gray-50 rounded-xl p-4">
                                                    <div className="flex justify-between items-center">
                                                        <div className="flex flex-col">
                                                            <span className="text-md text-rose-500 font-semibold">KPI INDICATOR</span>
                                                            <span className="text-sm font-medium">{kpi.metric_name}</span>
                                                        </div>
                                                        <div className="flex gap-6 text-sm bg-white px-4 py-2 rounded-xl border">
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-dark">Target</span>
                                                                <span className="font-semibold">{kpi.target}</span>
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-dark">Weightage</span>
                                                                <span className="font-semibold text-rose-600">{kpi.weightage}%</span>
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-dark">Benchmark</span>
                                                                <span className="font-semibold text-rose-600">{kpi.benchmark}%</span>
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-dark">Achieved</span>
                                                                <span className="font-semibold text-green-600">{kpi.achieved_value || '0'}</span>
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-xs text-dark">Score</span>
                                                                <span className="font-semibold text-rose-600">{Math.round(kpi.score || 0)}%</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {kpi.achieved_notes && (
                                                        <div className="mt-2 text-xs text-gray-500 bg-white p-2 rounded">
                                                            📝 {kpi.achieved_notes}
                                                        </div>
                                                    )}
                                                    <div className="mt-4">
                                                        <div className="w-full h-2 bg-gray-200 rounded-full">
                                                            <div className="h-2 bg-rose-500 rounded-full" style={{ width: `${kpi.score || 0}%` }} />
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )} */}

                                {/* {!staticKra && customKras.length === 0 && (
                                    <div className="text-center py-8 text-gray-500">
                                        No KRA records found. Static KPIs will appear based on department.
                                    </div>
                                )} */}
                            </div>
                        </div>
                    )}
                </div>
            </Offcanvas>

            <UploadDocument open={fileUpload} onClose={() => setFileUpload(false)} onSave={handleDocumentSave} staffId={staffData?.id || data?.id} />

            <AddMonthlyKPI
                open={openMonthlyKPI}
                onClose={() => setOpenMonthlyKPI(false)}
                onSave={handleMonthlyKPISave}
                staffId={staffData?.id || data?.id}
                staffName={staffData?.name}
            />

            <AddKRA open={openKra} onClose={() => setOpenKra(false)} onSave={handleKRASave} staffId={staffData?.id || data?.id} />

            <AddSingleKPI open={openSingleKpi} onClose={() => setOpenSingleKpi(false)} onSave={handleKPISave} staffId={staffData?.id || data?.id} kraList={[...(staticKra ? [staticKra] : []), ...customKras]} />

            <EditKRA open={editKRAOpen} onClose={() => { setEditKRAOpen(false); setSelectedKRA(null); }} kraData={selectedKRA} onSave={(data: any) => handleKRAUpdate(selectedKRA?.id, data)} />

            <EditKPI open={editKPIOpen} onClose={() => { setEditKPIOpen(false); setSelectedKPI(null); }} kpiData={selectedKPI} onSave={(data: any) => handleKPIUpdate(selectedKPI?.id, data)} />

            <DeleteModal open={deleteOpen} title={deleteItem?.type === 'kra' ? 'Delete KRA' : 'Delete KPI'} message={deleteItem?.type === 'kra' ? `Are you sure you want to delete "${deleteItem?.data?.kra_title}"?` : `Are you sure you want to delete "${deleteItem?.data?.metric_name}"?`} onClose={() => { setDeleteOpen(false); setDeleteItem(null); }} onConfirm={handleDeleteConfirm} />
        </>
    );
};

export default ViewStaff;
