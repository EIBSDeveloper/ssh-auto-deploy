"use client";

import React, { useState, useEffect } from "react";
import IconStar from "../../components/Icon/IconStar";
import IconCalendar from "../../components/Icon/IconCalendar";
import IconUsers from "../../components/Icon/IconUsers";
import IconSearch from "../../components/Icon/IconSearch";
import IconUser from "../../components/Icon/IconUser";
import api from "../../api/axios";
import config from '../../config';
import {
  SkeletonCard,
  SkeletonList,
  SkeletonTable,
} from "../../components/Skeleton/Skeleton";
import StudentStatusModal, {
  StudentStatus,
  StudentRecord,
} from "../../modals/StudentStatusModal";

interface AcademicProps {
  selectedMonth: Date;
}

// Updated interface for Course-based summary
interface CourseSummary {
  course_id: number;
  course_name: string;
  category_name: string;
  course_category_id: number;
  not_assigned: StudentRecord[];
  pending: StudentRecord[];
  completed: StudentRecord[];
  not_assigned_count: number;
  pending_count: number;
  completed_count: number;
  total: number;
}

// ==========================================
// Category Color Mapping
// ==========================================
const CATEGORY_COLORS: Record<string, {
  bg: string;
  text: string;
  border: string;
  hover: string;
  light: string;
  pill: string;
  rowBg: string;
}> = {
  // Design & Creative
  'Design': {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    hover: 'hover:bg-purple-50',
    light: 'bg-purple-100',
    pill: 'bg-purple-100 text-purple-700',
    rowBg: 'hover:bg-purple-50/50'
  },
  'UI/UX': {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    hover: 'hover:bg-indigo-50',
    light: 'bg-indigo-100',
    pill: 'bg-indigo-100 text-indigo-700',
    rowBg: 'hover:bg-indigo-50/50'
  },
  'Graphic Design': {
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-200',
    hover: 'hover:bg-pink-50',
    light: 'bg-pink-100',
    pill: 'bg-pink-100 text-pink-700',
    rowBg: 'hover:bg-pink-50/50'
  },
  'Multimedia': {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    hover: 'hover:bg-rose-50',
    light: 'bg-rose-100',
    pill: 'bg-rose-100 text-rose-700',
    rowBg: 'hover:bg-rose-50/50'
  },

  // Technology & Development
  'Web Development': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    hover: 'hover:bg-blue-50',
    light: 'bg-blue-100',
    pill: 'bg-blue-100 text-blue-700',
    rowBg: 'hover:bg-blue-50/50'
  },
  'Programming': {
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-200',
    hover: 'hover:bg-cyan-50',
    light: 'bg-cyan-100',
    pill: 'bg-cyan-100 text-cyan-700',
    rowBg: 'hover:bg-cyan-50/50'
  },
  'Data Science': {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    hover: 'hover:bg-teal-50',
    light: 'bg-teal-100',
    pill: 'bg-teal-100 text-teal-700',
    rowBg: 'hover:bg-teal-50/50'
  },
  'AI/ML': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    hover: 'hover:bg-emerald-50',
    light: 'bg-emerald-100',
    pill: 'bg-emerald-100 text-emerald-700',
    rowBg: 'hover:bg-emerald-50/50'
  },
  'Software Engineering': {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    hover: 'hover:bg-sky-50',
    light: 'bg-sky-100',
    pill: 'bg-sky-100 text-sky-700',
    rowBg: 'hover:bg-sky-50/50'
  },

  // Business & Management
  'Business': {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    hover: 'hover:bg-amber-50',
    light: 'bg-amber-100',
    pill: 'bg-amber-100 text-amber-700',
    rowBg: 'hover:bg-amber-50/50'
  },
  'Management': {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    hover: 'hover:bg-orange-50',
    light: 'bg-orange-100',
    pill: 'bg-orange-100 text-orange-700',
    rowBg: 'hover:bg-orange-50/50'
  },
  'Finance': {
    bg: 'bg-lime-50',
    text: 'text-lime-700',
    border: 'border-lime-200',
    hover: 'hover:bg-lime-50',
    light: 'bg-lime-100',
    pill: 'bg-lime-100 text-lime-700',
    rowBg: 'hover:bg-lime-50/50'
  },
  'Marketing': {
    bg: 'bg-yellow-50',
    text: 'text-yellow-700',
    border: 'border-yellow-200',
    hover: 'hover:bg-yellow-50',
    light: 'bg-yellow-100',
    pill: 'bg-yellow-100 text-yellow-700',
    rowBg: 'hover:bg-yellow-50/50'
  },
  'Entrepreneurship': {
    bg: 'bg-fuchsia-50',
    text: 'text-fuchsia-700',
    border: 'border-fuchsia-200',
    hover: 'hover:bg-fuchsia-50',
    light: 'bg-fuchsia-100',
    pill: 'bg-fuchsia-100 text-fuchsia-700',
    rowBg: 'hover:bg-fuchsia-50/50'
  },

  // Language & Communication
  'Language': {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    hover: 'hover:bg-rose-50',
    light: 'bg-rose-100',
    pill: 'bg-rose-100 text-rose-700',
    rowBg: 'hover:bg-rose-50/50'
  },
  'Communication': {
    bg: 'bg-red-50',
    text: 'text-red-700',
    border: 'border-red-200',
    hover: 'hover:bg-red-50',
    light: 'bg-red-100',
    pill: 'bg-red-100 text-red-700',
    rowBg: 'hover:bg-red-50/50'
  },
  'English': {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    hover: 'hover:bg-rose-50',
    light: 'bg-rose-100',
    pill: 'bg-rose-100 text-rose-700',
    rowBg: 'hover:bg-rose-50/50'
  },

  // Health & Wellness
  'Health': {
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-200',
    hover: 'hover:bg-green-50',
    light: 'bg-green-100',
    pill: 'bg-green-100 text-green-700',
    rowBg: 'hover:bg-green-50/50'
  },
  'Fitness': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    hover: 'hover:bg-emerald-50',
    light: 'bg-emerald-100',
    pill: 'bg-emerald-100 text-emerald-700',
    rowBg: 'hover:bg-emerald-50/50'
  },
  'Nutrition': {
    bg: 'bg-lime-50',
    text: 'text-lime-700',
    border: 'border-lime-200',
    hover: 'hover:bg-lime-50',
    light: 'bg-lime-100',
    pill: 'bg-lime-100 text-lime-700',
    rowBg: 'hover:bg-lime-50/50'
  },

  // Science & Engineering
  'Science': {
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-200',
    hover: 'hover:bg-cyan-50',
    light: 'bg-cyan-100',
    pill: 'bg-cyan-100 text-cyan-700',
    rowBg: 'hover:bg-cyan-50/50'
  },
  'Engineering': {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    hover: 'hover:bg-indigo-50',
    light: 'bg-indigo-100',
    pill: 'bg-indigo-100 text-indigo-700',
    rowBg: 'hover:bg-indigo-50/50'
  },
  'Mathematics': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    hover: 'hover:bg-blue-50',
    light: 'bg-blue-100',
    pill: 'bg-blue-100 text-blue-700',
    rowBg: 'hover:bg-blue-50/50'
  },

  // Arts & Humanities
  'Arts': {
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-200',
    hover: 'hover:bg-pink-50',
    light: 'bg-pink-100',
    pill: 'bg-pink-100 text-pink-700',
    rowBg: 'hover:bg-pink-50/50'
  },
  'Humanities': {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    hover: 'hover:bg-amber-50',
    light: 'bg-amber-100',
    pill: 'bg-amber-100 text-amber-700',
    rowBg: 'hover:bg-amber-50/50'
  },
  'History': {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    hover: 'hover:bg-orange-50',
    light: 'bg-orange-100',
    pill: 'bg-orange-100 text-orange-700',
    rowBg: 'hover:bg-orange-50/50'
  },

  // Default fallback
  'default': {
    bg: 'bg-gray-50',
    text: 'text-gray-700',
    border: 'border-gray-200',
    hover: 'hover:bg-gray-50',
    light: 'bg-gray-100',
    pill: 'bg-gray-100 text-gray-700',
    rowBg: 'hover:bg-gray-50/50'
  }
};

// ==========================================
// Get category color based on category name
// ==========================================
const getCategoryColor = (categoryName: string) => {
  if (!categoryName) return CATEGORY_COLORS['default'];

  // Try exact match first
  if (CATEGORY_COLORS[categoryName]) {
    return CATEGORY_COLORS[categoryName];
  }

  // Try partial match
  const lowerName = categoryName.toLowerCase();
  for (const [key, value] of Object.entries(CATEGORY_COLORS)) {
    if (key !== 'default' && lowerName.includes(key.toLowerCase())) {
      return value;
    }
  }

  return CATEGORY_COLORS['default'];
};

export default function Academic({ selectedMonth }: AcademicProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState<{
    courseName: string;
    status: StudentStatus;
    students: StudentRecord[];
  } | null>(null);

  // Calculate course summary from API data
  const courseSummary = React.useMemo(() => {
    if (!data?.course_summary) return [];

    return data.course_summary.map((item: CourseSummary) => ({
      course_id: item.course_id,
      course_name: item.course_name,
      category_name: item.category_name,
      course_category_id: item.course_category_id,
      not_assigned: item.not_assigned_count,
      pending: item.pending_count,
      completed: item.completed_count,
      total: item.total,
      // Store full data for modal
      _not_assigned_students: item.not_assigned,
      _pending_students: item.pending,
      _completed_students: item.completed,
    }));
  }, [data]);

  useEffect(() => {
    fetchDashboardData();
  }, [selectedMonth, searchTerm]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const year = selectedMonth.getFullYear();
      const month = selectedMonth.getMonth() + 1;

      const response = await api.get("/dashboard/academic", {
        params: {
          year,
          month,
          search: searchTerm
        },
      });

      if (response.data.success) {
        setData(response.data.data);
      } else {
        setError("Failed to fetch dashboard data");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Error loading dashboard");
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status?.toLowerCase()) {
      case "scheduled":
        return "bg-yellow-100 text-yellow-700";
      case "ongoing":
        return "bg-blue-100 text-blue-700";
      case "completed":
        return "bg-emerald-100 text-emerald-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getImageUrl = (imagePath: string | null | undefined): string | null => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    const storageBaseUrl = config.storageUrl || '';
    return `${storageBaseUrl}/${imagePath.replace(/^\//, '')}`;
  };

  const handleOpenStudentModal = (courseName: string, status: StudentStatus) => {
    // Find the full course data
    const courseData = data?.course_summary?.find(
      (item: CourseSummary) => item.course_name === courseName
    );

    if (!courseData) return;

    let students: StudentRecord[] = [];
    if (status === "notAssigned") {
      students = courseData.not_assigned || [];
    } else if (status === "pending") {
      students = courseData.pending || [];
    } else if (status === "completed") {
      students = courseData.completed || [];
    }

    setModalData({
      courseName,
      status,
      students,
    });
    setModalOpen(true);
  };

  const renderStars = (rating: number) => {
    return [1, 2, 3, 4, 5].map((star) => (
      <IconStar
        key={star}
        className={`text-sm ${
          star <= rating
            ? "text-yellow-400 fill-yellow-400"
            : "text-gray-300 fill-gray-300"
        }`}
      />
    ));
  };

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-red-500 mb-2">⚠️ {error}</p>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">

      {/* Course-wise Summary */}
      <div className="grid grid-cols-12 gap-3">

        <div className="col-span-12 bg-white rounded-lg p-6 shadow-sm border border-gray-100">
          <div className="flex flex-col mb-4">
            <h3 className="text-lg font-semibold">Course-wise Student Summary</h3>
            <span className="text-xs text-gray-400 font-medium">
              Student status breakdown per course
            </span>
          </div>

          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="max-h-[260px] overflow-y-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="sticky top-0 z-10 bg-gray-50 shadow-sm">
                  <tr>
                    <th className="text-left font-semibold text-gray-600 px-4 py-3 border-b">
                      Course Title
                    </th>
                    <th className="text-left font-semibold text-gray-600 px-4 py-3 border-b">
                      Category
                    </th>
                    <th className="text-center font-semibold text-gray-600 px-4 py-3 border-b">
                      Not Assigned
                    </th>
                    <th className="text-center font-semibold text-gray-600 px-4 py-3 border-b">
                      In Progress
                    </th>
                    <th className="text-center font-semibold text-gray-600 px-4 py-3 border-b">
                      Completed
                    </th>
                    <th className="text-center font-semibold text-gray-600 px-4 py-3 border-b">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    // Loading skeleton
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="px-4 py-3 border-b">
                          <div className="h-4 bg-gray-200 rounded w-32"></div>
                        </td>
                        <td className="px-4 py-3 border-b">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </td>
                        <td className="px-4 py-3 border-b text-center">
                          <div className="h-6 bg-gray-200 rounded-full w-12 mx-auto"></div>
                        </td>
                        <td className="px-4 py-3 border-b text-center">
                          <div className="h-6 bg-gray-200 rounded-full w-12 mx-auto"></div>
                        </td>
                        <td className="px-4 py-3 border-b text-center">
                          <div className="h-6 bg-gray-200 rounded-full w-12 mx-auto"></div>
                        </td>
                        <td className="px-4 py-3 border-b text-center">
                          <div className="h-4 bg-gray-200 rounded w-8 mx-auto"></div>
                        </td>
                      </tr>
                    ))
                  ) : courseSummary.length > 0 ? (
                    courseSummary.map((row: any, i: any) => {
                      // Get category colors for this row
                      const categoryColor = getCategoryColor(row.category_name);

                      return (
                        <tr
                          key={i}
                          className={`${categoryColor.rowBg} transition border-b border-gray-100`}
                        >
                          <td className={`px-4 py-3 font-medium ${categoryColor.text}`}>
                            {row.course_name}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${categoryColor.pill}`}>
                              {row.category_name || 'N/A'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentModal(row.course_name, "notAssigned")}
                              disabled={row.not_assigned === 0}
                              className={`bg-yellow-100 text-yellow-700 font-semibold px-2 py-1 rounded-full text-xs transition ${
                                row.not_assigned > 0
                                  ? "hover:bg-yellow-200 cursor-pointer"
                                  : "opacity-50 cursor-not-allowed"
                              }`}
                            >
                              {row.not_assigned}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentModal(row.course_name, "pending")}
                              disabled={row.pending === 0}
                              className={`bg-blue-100 text-blue-700 font-semibold px-2 py-1 rounded-full text-xs transition ${
                                row.pending > 0
                                  ? "hover:bg-blue-200 cursor-pointer"
                                  : "opacity-50 cursor-not-allowed"
                              }`}
                            >
                              {row.pending}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentModal(row.course_name, "completed")}
                              disabled={row.completed === 0}
                              className={`bg-emerald-100 text-emerald-700 font-semibold px-2 py-1 rounded-full text-xs transition ${
                                row.completed > 0
                                  ? "hover:bg-emerald-200 cursor-pointer"
                                  : "opacity-50 cursor-not-allowed"
                              }`}
                            >
                              {row.completed}
                            </button>
                          </td>
                          <td className={`px-4 py-3 text-center font-bold ${categoryColor.text}`}>
                            {row.total}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-gray-500">
                        No courses found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Classroom Capacity */}
        <div className="col-span-6 bg-white rounded-lg p-6 shadow-sm border border-gray-100">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          ) : (
            <>
              <div className="flex flex-col mb-4">
                <h3 className="text-lg font-semibold">Classroom Capacity Logs</h3>
                <span className="text-xs text-gray-400 font-medium">
                  Batch availability sizes & active enrollment averages
                </span>
              </div>
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">ACTIVE BATCH CAPACITY</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">
                        {data?.batch_capacity?.total_students || 0} / {data?.batch_capacity?.total_capacity || 0} SEATS
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-pink-100 overflow-hidden">
                    <div
                      className="h-full bg-pink-500 rounded-full transition-all duration-500"
                      style={{ width: `${data?.batch_capacity?.percentage || 0}%` }}
                    />
                  </div>
                </div>
                <div className="bg-white border rounded-lg p-4 h-[220px] overflow-y-auto">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-semibold text-gray-700">
                      BATCH STUDENT COUNT
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {data?.batch_capacity?.batch_student_counts?.length > 0 ? (
                      data.batch_capacity.batch_student_counts.map((item: any, i: number) => (
                        <div
                          key={i}
                          className="flex justify-between items-center border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 hover:bg-gray-100 transition"
                        >
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-700">
                              {item.batch_name}
                            </span>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                              <div
                                className="bg-blue-500 h-1.5 rounded-full"
                                style={{ width: `${item.percentage}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-sm font-bold text-primary ml-3">
                            {item.students}/{item.capacity}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-500 py-4">No active batches</p>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Cohort Satisfaction & Reviews */}
        <div className="col-span-6 bg-white rounded-lg p-6 shadow-sm border border-gray-100">
          {loading ? (
            <SkeletonList count={5} />
          ) : (
            <>
              <div className="flex justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold">
                    Cohort Satisfaction & Reviews
                  </h3>
                  <span className="text-xs text-gray-400 font-medium">
                    Scrollable ledger representing fresh customer-student reviews
                  </span>
                </div>
                <div>
                  <span className="text-xs text-yellow-500 bg-amber-100 px-2 py-1 font-bold rounded-full">
                    Verified Ratings Index
                  </span>
                </div>
              </div>
              <div className="space-y-4 overflow-y-auto max-h-[260px]">
                {data?.batch_reviews?.length > 0 ? (
                  data.batch_reviews.map((item: any, i: number) => (
                    <div
                      key={i}
                      className="rounded-lg bg-gray-50 p-4 border hover:shadow-sm transition"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold">{item.batch_name}</h4>
                          <p className="text-xs text-gray-400 uppercase tracking-wide">
                            {item.course} • {item.total_reviews} reviews
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {renderStars(Math.floor(item.rating))}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-4">No reviews available</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Trainer & Instructor Registry */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100">
        <div className="flex justify-between mb-2">
          <div>
            <h3 className="text-lg font-semibold">
              Trainer & Instructor Registry
            </h3>
            <span className="text-xs text-gray-400 font-medium">
              Monitors employee score, active student guidance load
            </span>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="text-xs border border-gray-300 rounded-full px-3 py-1.5 pl-8 focus:outline-none focus:border-primary"
              />
              <IconSearch className="absolute left-2.5 top-1/3 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
            </div>
            <span className="text-xs bg-pink-100 text-pink-600 px-4 py-2 rounded-full font-semibold">
              {data?.total_staff || 0} ACTIVE INSTRUCTORS
            </span>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="max-h-[500px] overflow-y-auto p-2">
            <div className="grid grid-cols-3 gap-4">
              {data?.staff_list?.length > 0 ? (
                data.staff_list.map((staff: any, i: number) => {
                  const initials = staff.name
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")
                    .toUpperCase();

                  const imageUrl = getImageUrl(staff.image);

                  return (
                    <div
                      key={i}
                      className="border border-gray-100 rounded-xl p-2 bg-white shadow-sm hover:shadow-md transition"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-4">
                          {/* Staff Image or Initials */}
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={staff.name}
                              className="w-12 h-12 rounded-lg object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                target.parentElement?.querySelector('.fallback-initials')?.classList.remove('hidden');
                              }}
                            />
                          ) : null}
                          <div className={`w-12 h-12 rounded-lg bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center font-bold ${imageUrl ? 'hidden fallback-initials' : ''}`}>
                            {initials}
                          </div>
                          <div>
                            <h4 className="font-bold text-lg">{staff.name}</h4>
                            <span className="text-xs text-gray-400 uppercase">
                              {staff.role}
                            </span>
                          </div>
                        </div>
                        <div className="bg-gray-100 rounded-full px-3 py-1 text-sm font-medium flex justify-center gap-1">
                          <IconStar className="text-xs text-yellow-400 fill-yellow-400" />
                          {staff.rating}
                        </div>
                      </div>
                      <span className="mt-2 text-lg font-semibold">Batches & Students</span>
                      <div className="mt-3 px-2 py-1 grid grid-cols-2 gap-2">
                        <div className="flex flex-col items-center bg-gray-100 p-2 rounded-lg">
                          <span className="text-red-500 font-bold text-xl">
                            {staff.active_batches}
                          </span>
                          <span className="text-gray-400 font-semibold text-xs">
                            Active Batch
                          </span>
                        </div>
                        <div className="flex flex-col items-center bg-gray-100 p-2 rounded-lg">
                          <span className="text-emerald-500 font-bold text-xl">
                            {staff.completed_batches}
                          </span>
                          <span className="text-gray-400 font-semibold text-xs">
                            Completed Batch
                          </span>
                        </div>
                        <div className="flex flex-col items-center bg-gray-100 p-2 rounded-lg">
                          <span className="text-indigo-500 font-bold text-xl">
                            {staff.active_students}
                          </span>
                          <span className="text-gray-400 font-semibold text-xs">
                            Active Students
                          </span>
                        </div>
                        <div className="flex flex-col items-center bg-gray-100 p-2 rounded-lg">
                          <span className="text-emerald-500 font-bold text-xl">
                            {staff.completed_students}
                          </span>
                          <span className="text-gray-400 font-semibold text-xs">
                            Completed Students
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-3 text-center py-8 text-gray-500">
                  No staff members found
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Academic Batches Index */}
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-100">
        <div className="flex justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">Academic Batches Index</h3>
            <span className="text-xs text-gray-400 font-medium">
              Directory of courses currently active and scheduled
            </span>
          </div>
          <span className="text-xs text-gray-400 font-semibold">
            SHOWING {data?.total_batches || 0} TOTAL BATCHES
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="max-h-[250px] overflow-y-auto pr-2">
            <div className="grid grid-cols-3 gap-5">
              {data?.batches?.length > 0 ? (
                data.batches.map((batch: any, index: number) => (
                  <div
                    key={index}
                    className="rounded-lg border border-gray-200 bg-gray-100 p-5 shadow-sm hover:shadow-md transition"
                  >
                    <div className="flex justify-between mb-4">
                      <span className="text-xs font-bold bg-gray-100 px-3 py-1 rounded-full">
                        {batch.batch_code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase ${getStatusStyle(
                          batch.status
                        )}`}
                      >
                        {batch.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-lg mb-1">{batch.name}</h4>
                    <span className="text-sm text-gray-400 mb-4">
                      {batch.course} • {batch.room}
                    </span>
                    <hr className="my-2" />
                    <div className="flex flex-col gap-2 text-xs text-gray-500">
                      <span className="flex items-center justify-start gap-2">
                        <IconCalendar /> {batch.start_date} - {batch.end_date}
                      </span>
                      <span className="flex items-center justify-start gap-2">
                        <IconUsers /> Capacity: {batch.students_count}/{batch.capacity} students
                        <span className="text-xs text-gray-400">
                          ({batch.occupancy_rate}%)
                        </span>
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-3 text-center py-8 text-gray-500">
                  No batches found
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Updated Modal */}
      <StudentStatusModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        course={modalData?.courseName || ""}
        status={modalData?.status || null}
        students={modalData?.students || []}
      />
    </div>
  );
}
