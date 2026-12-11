import { useFormik } from "formik";
import * as Yup from "yup";
import { useMemo, useState, useEffect } from "react";
import Modal from "../../components/Modals";
import IconBuilding from "../../components/Icon/IconBuilding";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconClock from "../../components/Icon/IconClock";
import IconMapPin from "../../components/Icon/IconMapPin";
import IconPackage from "../../components/Icon/IconPackage";
import IconUpload from "../../components/Icon/IconUpload";
import IconEye from "../../components/Icon/IconEye";
import IconX from "../../components/Icon/IconX";
import Avatar from "../../components/Avatar";
import Datepicker from "../../components/Datepicker";
import IconSearch from "../../components/Icon/IconSearch";
import user from "../../assets/images/auth/user.png";
import api from '../../api/axios';
import { toast } from 'react-toastify';
import config from '../../config';

interface StudentType {
    id: number;
    name: string;
    email: string;
    phone: string;
    avatar: string;
    date: Date | null;
    package: string;
    document: File | null;
    documentPreview: string | null;
    existingDocument: string | null;
    checked: boolean;
}

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
    viewdata: any;
}

const StudentInterview = ({ open, onClose, onSave, viewdata }: Props) => {
    const [search, setSearch] = useState("");
    const [students, setStudents] = useState<StudentType[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [validationErrors, setValidationErrors] = useState<{ [key: number]: { package?: string; date?: string; document?: string } }>({});

    // Fetch students when modal opens
    useEffect(() => {
        if (open && viewdata?.id) {
            fetchStudents();
        }
    }, [open, viewdata]);

    const fetchStudents = async () => {
        setLoading(true);
        try {
            const response = await api.get('/placement/students', {
                params: { interview_id: viewdata.id }
            });
            if (response.data.status) {
                const studentsWithData = response.data.data.map((student: any) => ({
                    id: student.id,
                    name: student.name,
                    email: student.email,
                    phone: student.phone,
                    avatar: student.avatar,
                    checked: student.checked || false,
                    date: student.date ? new Date(student.date) : null,
                    package: student.package || '',
                    document: null,
                    documentPreview: null,
                    existingDocument: student.documents || null
                }));
                setStudents(studentsWithData);
                setValidationErrors({});
            }
        } catch (error) {
            console.error('Failed to fetch students:', error);
            toast.error('Failed to load students');
        } finally {
            setLoading(false);
        }
    };

    // Filtered candidates
    const filteredData = useMemo(() => {
        return students.filter((item) =>
            item.name.toLowerCase().includes(search.toLowerCase()) ||
            item.email.toLowerCase().includes(search.toLowerCase())
        );
    }, [students, search]);

    // Validate selected students
    const validateSelectedStudents = (): boolean => {
        const selectedStudents = students.filter(s => s.checked);
        const errors: { [key: number]: { package?: string; date?: string; document?: string } } = {};
        let hasError = false;

        selectedStudents.forEach(student => {
            const studentErrors: { package?: string; date?: string; document?: string } = {};

            if (!student.package || student.package.trim() === '') {
                studentErrors.package = 'Package is required';
                hasError = true;
            }

            if (!student.date) {
                studentErrors.date = 'Date of joining is required';
                hasError = true;
            }

            if (Object.keys(studentErrors).length > 0) {
                errors[student.id] = studentErrors;
            }
        });

        setValidationErrors(errors);

        if (hasError) {
            toast.error('Please fill in package and date of joining for all selected students');
            return false;
        }

        return true;
    };

    // Handle form submission
    const handleSubmit = async () => {
        const selectedStudents = students.filter(s => s.checked);

        if (selectedStudents.length === 0) {
            toast.warning('Please select at least one student');
            return;
        }

        if (!validateSelectedStudents()) {
            return;
        }

        setSaving(true);

        try {
            // Create FormData for each student and send individually
            const promises = selectedStudents.map(async (student) => {
                const formData = new FormData();
                formData.append('interview_id', viewdata.id.toString());
                formData.append('students[0][id]', student.id.toString());
                formData.append('students[0][package]', student.package);
                formData.append('students[0][selected_date]', student.date ? student.date.toISOString().split('T')[0] : '');

                if (student.document) {
                    formData.append('students[0][document]', student.document);
                }

                return api.post('/placement/shortlist-students', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            });

            const responses = await Promise.all(promises);
            const allSuccess = responses.every(res => res.data.status);

            if (allSuccess) {
                toast.success(`${selectedStudents.length} student(s) shortlisted successfully`);
                onSave(responses[0].data);
                onClose();
            }
        } catch (error: any) {
            console.error('Failed to shortlist students:', error);
            toast.error(error.response?.data?.message || 'Failed to shortlist students');
        } finally {
            setSaving(false);
        }
    };

    // Alternative: Single API call with multiple files
    const handleSubmitSingleAPI = async () => {
        const selectedStudents = students.filter(s => s.checked);

        if (selectedStudents.length === 0) {
            toast.warning('Please select at least one student');
            return;
        }

        if (!validateSelectedStudents()) {
            return;
        }

        setSaving(true);

        const formData = new FormData();
        formData.append('interview_id', viewdata.id.toString());

        selectedStudents.forEach((student, index) => {
            formData.append(`students[${index}][id]`, student.id.toString());
            formData.append(`students[${index}][package]`, student.package);
            formData.append(`students[${index}][selected_date]`, student.date ? student.date.toISOString().split('T')[0] : '');

            if (student.document) {
                formData.append(`students[${index}][document]`, student.document);
            }
        });

        try {
            const response = await api.post('/placement/shortlist-students', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.status) {
                toast.success('Students shortlisted successfully');
                onSave(response.data);
                onClose();
            }
        } catch (error: any) {
            console.error('Failed to shortlist students:', error);
            toast.error(error.response?.data?.message || 'Failed to shortlist students');
        } finally {
            setSaving(false);
        }
    };

    const handleSelectAll = (checked: boolean) => {
        setStudents(prev =>
            prev.map(item =>
                filteredData.some(f => f.id === item.id)
                    ? { ...item, checked }
                    : item
            )
        );

        // Clear errors for unselected students
        if (!checked) {
            const updatedErrors = { ...validationErrors };
            filteredData.forEach(student => {
                delete updatedErrors[student.id];
            });
            setValidationErrors(updatedErrors);
        }
    };

    const handleCheckboxChange = (studentId: number, checked: boolean) => {
        setStudents(prev =>
            prev.map(item =>
                item.id === studentId
                    ? { ...item, checked }
                    : item
            )
        );

        // Clear errors for this student if unchecked
        if (!checked) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[studentId];
                return newErrors;
            });
        }
    };

    const handlePackageChange = (studentId: number, packageValue: string) => {
        setStudents(prev =>
            prev.map(item =>
                item.id === studentId
                    ? { ...item, package: packageValue }
                    : item
            )
        );

        // Clear package error for this student
        if (validationErrors[studentId]?.package) {
            setValidationErrors(prev => ({
                ...prev,
                [studentId]: { ...prev[studentId], package: undefined }
            }));
        }
    };

    const handleDateChange = (studentId: number, date: Date | null) => {
        setStudents(prev =>
            prev.map(item =>
                item.id === studentId
                    ? { ...item, date }
                    : item
            )
        );

        // Clear date error for this student
        if (validationErrors[studentId]?.date) {
            setValidationErrors(prev => ({
                ...prev,
                [studentId]: { ...prev[studentId], date: undefined }
            }));
        }
    };

    const handleDocumentChange = (studentId: number, file: File | null) => {
        if (file) {
            // Create preview URL
            const previewUrl = URL.createObjectURL(file);
            setStudents(prev =>
                prev.map(item =>
                    item.id === studentId
                        ? { ...item, document: file, documentPreview: previewUrl }
                        : item
                )
            );
        } else {
            setStudents(prev =>
                prev.map(item =>
                    item.id === studentId
                        ? { ...item, document: null, documentPreview: null }
                        : item
                )
            );
        }

        // Clear document error if any
        if (validationErrors[studentId]?.document) {
            setValidationErrors(prev => ({
                ...prev,
                [studentId]: { ...prev[studentId], document: undefined }
            }));
        }
    };

    const removeDocument = (studentId: number) => {
        setStudents(prev =>
            prev.map(item =>
                item.id === studentId
                    ? { ...item, document: null, documentPreview: null }
                    : item
            )
        );
    };

    const storageBaseUrl = config.storageUrl;

    const getImageUrl = (imagePath: string | null): string => {
        if (!imagePath) return user;
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        return `${storageBaseUrl}/${imagePath}`;
    };

    const getDocumentUrl = (documentPath: string | null): string => {
        if (!documentPath) return '';
        if (documentPath.startsWith('http://') || documentPath.startsWith('https://')) {
            return documentPath;
        }
        return `${storageBaseUrl}/${documentPath}`;
    };

    if (!open) return null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Shortlist Students"
            maxWidth="max-w-5xl"
            footer={
                <div className="flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn btn-outline-danger"
                        disabled={saving}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmitSingleAPI}
                        className="btn btn-primary"
                        disabled={saving}
                    >
                        {saving ? 'Shortlisting...' : 'Shortlist Students'}
                    </button>
                </div>
            }
        >
            <div className="space-y-4">
                {/* TOP CARD */}
                <div className="rounded bg-gray-100 p-3 text-sm">
                    <div className="rounded-xl border bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-pink-50 p-2 text-pink-500">
                                    <IconBuilding />
                                </div>
                                <div>
                                    <h2 className="text-base font-semibold">
                                        {viewdata?.company_name}
                                    </h2>
                                    <p className="text-sm text-pink-500">
                                        {viewdata?.job_role}
                                    </p>
                                </div>
                            </div>
                            <span className={`rounded px-3 py-1 text-xs font-medium ${viewdata?.status_color || 'bg-blue-50 text-blue-500'}`}>
                                {viewdata?.status_text || 'Upcoming'}
                            </span>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 text-sm text-gray-600 md:grid-cols-3">
                            <div className="flex items-center gap-2">
                                <IconCalendar className="w-4 h-4" />
                                <span>{viewdata?.date}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <IconClock className="w-4 h-4" />
                                <span>{viewdata?.time}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <IconPackage className="w-4 h-4" />
                                <span>{viewdata?.package}</span>
                            </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                            <IconMapPin className="w-4 h-4 flex-shrink-0" />
                            <span className="truncate">{viewdata?.address}</span>
                        </div>

                        <div className="mt-4 rounded border bg-gray-50 p-3 text-sm">
                            {viewdata?.description || "No description provided"}
                        </div>
                    </div>
                </div>

                {/* SEARCH */}
                <div className="flex items-center justify-between gap-3 mt-6 pt-6 border-t">
                    <h3 className="text-md font-semibold">Select Students</h3>
                    <div className="relative w-64">
                        <input
                            type="text"
                            placeholder="Search candidate..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border px-3 py-2 pl-9 text-sm outline-none focus:border-primary"
                        />
                        <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        <p className="mt-2 text-gray-500">Loading students...</p>
                    </div>
                ) : (
                    <>
                        {/* HEADER */}
                        <div className="grid grid-cols-12 items-center rounded-lg border bg-gray-50 px-3 py-2 text-sm font-medium text-gray-600">
                            <div className="col-span-1 flex justify-center">
                                <input
                                    type="checkbox"
                                    checked={
                                        filteredData.length > 0 &&
                                        filteredData.every((item) => item.checked)
                                    }
                                    onChange={(e) => handleSelectAll(e.target.checked)}
                                    className="h-4 w-4 cursor-pointer accent-primary rounded"
                                />
                            </div>
                            <div className="col-span-4">Student Details</div>
                            <div className="col-span-2">Package <span className="text-red-500">*</span></div>
                            <div className="col-span-2">Date of Joining <span className="text-red-500">*</span></div>
                            <div className="col-span-3">Confirmation Letter</div>
                        </div>

                        {/* LIST */}
                        <div className="max-h-96 space-y-2 overflow-y-auto">
                            {filteredData.length > 0 ? (
                                filteredData.map((student) => (
                                    <div
                                        key={student.id}
                                        className={`rounded-lg border p-2 transition-colors ${
                                            (validationErrors[student.id]?.package || validationErrors[student.id]?.date)
                                                ? 'border-red-300 bg-red-50'
                                                : 'hover:bg-gray-50'
                                        }`}
                                    >
                                        <div className="grid grid-cols-12 items-center gap-2">
                                            <div className="col-span-1 flex justify-center">
                                                <input
                                                    type="checkbox"
                                                    checked={student.checked}
                                                    onChange={(e) => handleCheckboxChange(student.id, e.target.checked)}
                                                    className="h-4 w-4 cursor-pointer accent-primary rounded"
                                                />
                                            </div>

                                            <div className="col-span-4 flex items-center gap-3">
                                                <Avatar src={getImageUrl(student.avatar)} size="md" />
                                                <div>
                                                    <div className="text-sm font-semibold">
                                                        {student.name}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        {student.email} | {student.phone}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="col-span-2">
                                                <input
                                                    type="text"
                                                    value={student.package}
                                                    onChange={(e) => handlePackageChange(student.id, e.target.value)}
                                                    disabled={!student.checked}
                                                    placeholder="Enter package amount"
                                                    className={`form-input w-full text-sm ${
                                                        validationErrors[student.id]?.package && student.checked
                                                            ? 'border-red-500 focus:border-red-500'
                                                            : ''
                                                    }`}
                                                />
                                                {validationErrors[student.id]?.package && student.checked && (
                                                    <p className="text-red-500 text-xs mt-1">
                                                        {validationErrors[student.id]?.package}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="col-span-2">
                                                <Datepicker
                                                    value={student.date ?? undefined}
                                                    onChange={(date: Date | Date[] | null) => {
                                                        const selectedDate = Array.isArray(date)
                                                            ? date[0]
                                                            : date;
                                                        handleDateChange(student.id, selectedDate ?? null);
                                                    }}
                                                    placeholder="Select date"
                                                    disabled={!student.checked}
                                                    className={`w-full ${
                                                        validationErrors[student.id]?.date && student.checked
                                                            ? 'border-red-500'
                                                            : ''
                                                    }`}
                                                />
                                                {validationErrors[student.id]?.date && student.checked && (
                                                    <p className="text-red-500 text-xs mt-1">
                                                        {validationErrors[student.id]?.date}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="col-span-3">
                                                <div className="flex items-center gap-2">
                                                    <label className={`cursor-pointer ${!student.checked ? 'opacity-50' : ''}`}>
                                                        <input
                                                            type="file"
                                                            accept=".pdf,.jpg,.jpeg,.png"
                                                            onChange={(e) => {
                                                                if (e.target.files && e.target.files[0]) {
                                                                    handleDocumentChange(student.id, e.target.files[0]);
                                                                }
                                                            }}
                                                            disabled={!student.checked}
                                                            className="hidden"
                                                        />
                                                        <div className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-md text-sm hover:bg-blue-100 transition-colors">
                                                            <IconUpload className="w-4 h-4" />
                                                            <span>Upload</span>
                                                        </div>
                                                    </label>

                                                    {/* Preview uploaded document */}
                                                    {student.documentPreview && (
                                                        <div className="flex items-center gap-2 bg-green-50 rounded-md px-2 py-1">
                                                            <a
                                                                href={student.documentPreview}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex items-center gap-1 text-green-600 hover:text-green-700"
                                                            >
                                                                <IconEye className="w-4 h-4" />
                                                                <span className="text-xs">Preview</span>
                                                            </a>
                                                            <button
                                                                onClick={() => removeDocument(student.id)}
                                                                className="text-red-500 hover:text-red-700"
                                                            >
                                                                <IconX className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    )}

                                                    {/* Show existing document if no new upload */}
                                                    {!student.documentPreview && student.existingDocument && (
                                                        <a
                                                            href={getDocumentUrl(student.existingDocument)}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-600 rounded-md text-xs hover:bg-green-100 transition-colors"
                                                        >
                                                            <IconEye className="w-3 h-3" />
                                                            <span>View Existing</span>
                                                        </a>
                                                    )}
                                                </div>
                                                {student.document && (
                                                    <p className="text-xs text-gray-500 mt-1 truncate max-w-[150px]">
                                                        {student.document.name}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="py-8 text-center text-sm text-gray-500">
                                    No candidates found
                                </div>
                            )}
                        </div>

                        {/* Summary Section */}
                        {students.filter(s => s.checked).length > 0 && (
                            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-medium text-blue-700">
                                        Selected Students: {students.filter(s => s.checked).length}
                                    </span>
                                    <span className="text-sm text-blue-600">
                                        Missing Info: {Object.keys(validationErrors).length}
                                    </span>
                                </div>
                                {Object.keys(validationErrors).length > 0 && (
                                    <p className="text-xs text-red-600 mt-1">
                                        ⚠️ Please fill in package and date of joining for all selected students before submitting
                                    </p>
                                )}

                            </div>
                        )}
                    </>
                )}
            </div>
        </Modal>
    );
};

export default StudentInterview;
