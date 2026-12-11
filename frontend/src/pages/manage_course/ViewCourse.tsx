import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Tabs from '../../components/Tabs';
import IconUser from '../../components/Icon/IconUser';
import { useState as useStateHook } from 'react';
import IconBook from '../../components/Icon/IconBook';
import IconMenuDocumentation from '../../components/Icon/Menu/IconMenuDocumentation';
import Tooltip from '../../components/Tooltip';
import IconDownload from '../../components/Icon/IconDownload';
import IconClock from '../../components/Icon/IconClock';
import IconTxtFile from '../../components/Icon/IconTxtFile';
import IconBox from '../../components/Icon/IconBox';
import IconCaretLeft from '../../components/Icon/IconCaretLeft';
import IconPencil from '../../components/Icon/IconPencil';
import Button from '../../components/Buttons';
import EditCourse from '../../modals/manage_course/EditCourse';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { decodeId } from '../../utils/hashId';
import { useAuth } from '../../hooks/useAuth';

interface ModuleFile {
    id: number;
    file_path: string;
    file_name?: string;
}

interface Subtopic {
    id: number;
    subtopic_title: string;
    order: number;
}

interface Topic {
    id: number;
    topic_title: string;
    order: number;
    subtopics: Subtopic[];
}

interface Module {
    id: number;
    module_title: string;
    duration: string;
    description: string;
    file_path: string | null;
    order: number;
    topics: Topic[];
}

interface CourseDetail {
    id: number;
    course_name: string;
    course_category_id: number;
    category_name?: string;
    fees: number;
    leave_limit: number;
    active_students_count?: number;
    duration: string;
    course_code: string;
    skills: string[];
    description: string;
    status: number;
    modules_count?: number;
    modules?: Module[];
}

interface Student {
    id: number;
    student_name: string;
    student_mobile: string;
    student_email: string;
    status: number;
    enrollment_date: string;
}

function ViewCourse() {

    const { id: encryptedId } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [course, setCourse] = useState<CourseDetail | null>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [studentsLoading, setStudentsLoading] = useState(false);
    const [openEditModal, setOpenEditModal] = useState(false);
    const [editData, setEditData] = useState<any>(null);
    const [activeTab, setActiveTab] = useState("syllabus_preview");
    const { hasPermission, hasAnyPermission, getMenuActions } = useAuth();
    // Decode the ID
    const courseId = decodeId(encryptedId || '');
    const tabData = [
        { id: 'syllabus_preview', label: 'Syllabus Preview' },
        { id: 'curriculum', label: 'Curriculum' },
        { id: 'student_list', label: 'Student List' },
    ];

    // Fetch course details
    const fetchCourseDetails = async () => {
        setLoading(true);
        try {
            // Fetch course with modules
            const response = await api.get(`/course/${courseId}`);
            console.log('Course Details:', response.data);

            if (response.data.status === true) {
                const courseData = response.data.data;
                setCourse({
                    id: courseData.id,
                    course_name: courseData.course_name,
                    course_category_id: courseData.course_category_id,
                    category_name: courseData.course_categeory?.name,
                    fees: courseData.fees,
                    course_code: courseData.course_code || '', // Add this line
                    skills: courseData.skills || [], // Add this line
                    leave_limit: courseData.leave_limit,
                    active_students_count: courseData.active_students_count,
                    duration: courseData.duration,
                    description: courseData.description || 'No description available',
                    status: courseData.status,
                    modules_count: courseData.modules?.length || 0,
                    modules: courseData.modules || []
                });
            } else {
                toast.error('Course not found');
                navigate('/course_list');
            }
        } catch (error: any) {
            console.error('Error fetching course:', error);
            toast.error(error.response?.data?.message || 'Failed to fetch course details');
            navigate('/course_list');
        } finally {
            setLoading(false);
        }
    };

    // Fetch enrolled students for this course
    const fetchStudents = async () => {
        setStudentsLoading(true);
        try {
            const response = await api.get(`/course/${courseId}/students`);
            console.log('Students Data:', response.data);

            if (response.data.status === true) {
                setStudents(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching students:', error);
            // Don't show toast for students error, just set empty array
            setStudents([]);
        } finally {
            setStudentsLoading(false);
        }
    };

    useEffect(() => {
        if (courseId) {
            fetchCourseDetails();
        }
    }, [courseId]);

    // Fetch students when tab changes to student_list
    useEffect(() => {
        if (activeTab === 'student_list' && students.length === 0 && !studentsLoading) {
            fetchStudents();
        }
    }, [activeTab]);

    const handleEdit = () => {
        if (course) {
            setEditData(course);
            setOpenEditModal(true);
        }
    };

    const handleUpdate = async (id: number, data: any) => {
        try {
            const response = await api.put(`/course/update/${id}`, {
                course_name: data.course_name,
                course_category_id: data.course_category_id,
                fees: data.fees,
                course_code: data.course_code,
                skills: JSON.stringify(data.skills),
                leave_limit: data.leave_limit,
                duration: data.duration,
                description: data.description
            });

            if (response.data.status === true) {
                toast.success('Course updated successfully');
                fetchCourseDetails(); // Refresh data
                setOpenEditModal(false);
                return true;
            }
            return false;
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to update course';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleDownloadFile = (filePath: string, moduleName: string) => {
        if (filePath) {
            // Extract filename from path
            const fileName = filePath.split('/').pop() || `${moduleName}_document.pdf`;
            const link = document.createElement('a');
            link.href = filePath;
            link.download = fileName;
            link.click();
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading course details...</p>
                </div>
            </div>
        );
    }

    if (!course) {
        return (
            <div className="text-center py-12">
                <p className="text-red-500">Course not found</p>
                <Button onClick={() => navigate('/course_list')} className="mt-4">
                    Back to Courses
                </Button>
            </div>
        );
    }

    return (
        <>
            <div className='flex items-center justify-between'>
                <div className='flex gap-2 items-center'>
                    <div className='p-1 rounded-xl cursor-pointer' onClick={() => navigate(-1)}>
                        <IconCaretLeft className='w-4 h-4 text-black' />
                    </div>
                    <div className='flex flex-col'>
                        <label className="text-semibold text-lg mb-0">{course.course_name}</label>
                        <label className="text-sm text-gray-500">{course.duration} Month Course</label>
                    </div>
                </div>
                {hasPermission('courses.edit') && (
                    <Button icon={<IconPencil />} iconPosition="left" onClick={handleEdit}>
                        Update Course
                    </Button>
                )}
            </div>

            <div className="pt-4">
                <div className="gap-5 p-4 rounded-xl shadow-md bg-white overflow-hidden">
                    <div className='grid grid-cols-12'>
                        <div className='col-span-12 mb-4'>
                            <div className='grid grid-cols-12 gap-3'>
                                <div className='col-span-4 flex items-center gap-3'>
                                    <div className='p-2 flex items-center justify-center rounded-xl bg-pink-50'>
                                        <IconClock className='w-[25px] h-[25px] text-primary'/>
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-gray-500 text-sm">Duration</label>
                                        <label className="font-semibold text-sm">{course.duration} Month Course</label>
                                    </div>
                                </div>
                                <div className='col-span-4 flex items-center gap-3'>
                                    <div className='p-2 flex items-center justify-center rounded-xl bg-pink-50'>
                                        <IconBox className='w-[25px] h-[25px] text-primary'/>
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-gray-500 text-sm">Category</label>
                                        <label className="font-semibold text-sm">{course.category_name || 'Uncategorized'}</label>
                                    </div>
                                </div>
                                <div className='col-span-4 flex items-center gap-3'>
                                    <div className='p-2 flex items-center justify-center rounded-xl bg-pink-50'>
                                        <IconUser className='w-[25px] h-[25px] text-primary'/>
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-gray-500 text-sm">Active Students</label>
                                        <label className="font-semibold text-sm"> {course.active_students_count || 0}</label>
                                    </div>
                                </div>
                                <div className='col-span-4 flex items-center gap-3'>
                                    <div className='p-2 flex items-center justify-center rounded-xl bg-pink-50'>
                                        <IconBook className='w-[25px] h-[25px] text-primary'/>
                                    </div>
                                    <div className="flex flex-col">
                                        <label className="text-gray-500 text-sm">Total Modules</label>
                                        <label className="font-semibold text-sm">{course.modules_count || 0} Modules</label>
                                    </div>
                                </div>
                                <div className='col-span-6 flex items-center gap-3'>
                                    <div className='p-2 flex items-center justify-center rounded-xl bg-pink-50'>
                                        <IconTxtFile className='w-[25px] h-[25px] text-primary'/>
                                    </div>
                                    <div className="flex flex-col flex-1">
                                        <label className="text-gray-500 text-sm">Description</label>
                                        <label className="font-semibold text-sm">{course.description}</label>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className='col-span-12 mb-4'>
                            <Tabs
                                tabs={tabData}
                                defaultTab="syllabus_preview"
                                onChange={(tabId) => setActiveTab(tabId)}
                            />
                        </div>

                        <div className='col-span-12'>
                            {/* Syllabus Preview Tab */}
                            {activeTab === "syllabus_preview" && (
                                <div className='grid grid-cols-12 gap-5'>
                                    {course.modules && course.modules.length > 0 ? (
                                        course.modules.map((module, index) => (
                                            <div key={module.id || index} className='col-span-4'>
                                                <div className="flex gap-4 border rounded-xl text-gray-800 p-3 items-center hover:shadow-md transition-shadow">
                                                    <div className='bg-pink-50 p-3 flex items-center justify-center rounded-xl'>
                                                        <IconBook className='w-[25px] h-[25px] text-primary'/>
                                                    </div>
                                                    <div className="flex flex-col justify-start items-start flex-1">
                                                        <label className='font-semibold mb-1'>{module.module_title}</label>
                                                        <label className="text-xs text-gray-800">{module.duration} hrs</label>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className='col-span-12 text-center py-8 text-gray-500'>
                                            No modules added yet. Click "Manage Curriculum" to add syllabus.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Curriculum Tab */}
                            {activeTab === "curriculum" && (
                                <div className='grid grid-cols-12 gap-5'>
                                    {course.modules && course.modules.length > 0 ? (
                                        course.modules.map((module, mi) => (
                                            <div key={mi} className="col-span-6">
                                                <div className="border border-gray-200 rounded-xl bg-white flex flex-col overflow-hidden" style={{ height: "450px" }}>
                                                    {/* Module Header */}
                                                    <div className="px-4 pt-4 pb-0">
                                                        <div className='flex items-center justify-between mb-2'>
                                                            <label className="text-md font-semibold text-gray-900">{module.module_title}</label>
                                                            <span className="inline-flex items-center gap-1 bg-pink-50 text-pink-800 text-xs px-3 py-1 rounded">
                                                                <IconClock className="w-3 h-3"/>
                                                                {module.duration} hrs
                                                            </span>
                                                        </div>
                                                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">{module.description}</p>
                                                        <div className="border-t border-gray-100 mt-3" />
                                                    </div>

                                                    {/* Topics Area */}
                                                    <div className="px-4 py-3 overflow-y-auto flex-1 scrollbar-thin">
                                                        {module.topics && module.topics.length > 0 ? (
                                                            module.topics.map((topic, ti) => (
                                                                <div key={ti} className="mb-4">
                                                                    <div className="flex items-center gap-2 mb-2">
                                                                        <div className="w-2 h-2 rounded-full bg-pink-500 flex-shrink-0" />
                                                                        <span className="font-medium text-gray-800">{topic.topic_title}</span>
                                                                    </div>
                                                                    <div className="pl-5 border-l-2 border-pink-200 flex flex-col gap-1">
                                                                        {topic.subtopics && topic.subtopics.map((sub, si) => (
                                                                            <div key={si} className="flex items-center gap-2">
                                                                                <div className="w-1 h-1 rounded-full bg-pink-300 flex-shrink-0" />
                                                                                <span className="text-sm text-gray-600">{sub.subtopic_title}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <div className="text-center py-4 text-gray-500 text-sm">
                                                                No topics added for this module
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Documents Section */}
                                                    {module.file_path && (
                                                        <div className="px-4 pb-4 pt-2 border-t border-gray-100">
                                                            <div
                                                                className="border p-2 rounded cursor-pointer group w-[44px] h-[44px] flex items-center justify-center hover:bg-gray-50 transition-colors"
                                                                onClick={() => handleDownloadFile(module.file_path!, module.module_title)}
                                                            >
                                                                <IconMenuDocumentation className="w-[30px] h-[30px]" />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className='col-span-12 text-center py-8 text-gray-500'>
                                            No curriculum available. Please add modules and topics.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Student List Tab */}
                            {activeTab === "student_list" && (
                                <div className='grid grid-cols-12 gap-5'>
                                    {studentsLoading ? (
                                        <div className='col-span-12 text-center py-8'>
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                                            <p className="mt-2 text-gray-500">Loading students...</p>
                                        </div>
                                    ) : students.length > 0 ? (
                                        students.map((student, i) => (
                                            <div key={student.id || i} className='col-span-12 sm:col-span-6 lg:col-span-3'>
                                                <div className='border rounded-xl p-4 flex flex-col gap-3 hover:shadow-md transition-shadow bg-white'>
                                                    {/* Student Info Header */}
                                                    <div className='flex items-center gap-3'>
                                                        <div className='bg-pink-50 p-3 flex items-center justify-center rounded-xl'>
                                                            <IconUser className='w-[20px] h-[20px] text-primary'/>
                                                        </div>
                                                        <div className='flex flex-col flex-1'>
                                                            <label className='font-semibold text-sm'>{student.student_name}</label>
                                                            <label className='text-xs text-gray-500'>{student.student_mobile}</label>
                                                        </div>
                                                        {student.status === 0 ? (
                                                            <span className='text-green-500 text-xs px-2 py-1 bg-green-50 rounded-full'>Active</span>
                                                        ) : (
                                                            <span className='text-red-500 text-xs px-2 py-1 bg-red-50 rounded-full'>Inactive</span>
                                                        )}
                                                    </div>

                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className='col-span-12 text-center py-8 text-gray-500'>
                                            <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                            </svg>
                                            <p>No students enrolled in this course yet.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <EditCourse
                open={openEditModal}
                onClose={() => {
                    setOpenEditModal(false);
                    setEditData(null);
                }}
                onSave={handleUpdate}
                data={editData}
            />
        </>
    );
}

export default ViewCourse;
