// PunchCard.tsx
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { useLocation } from '../hooks/useLocation';

interface PunchStatus {
    is_checked_in: boolean;
    check_in_time: string | null;
    check_out_time: string | null;
    date: string;
    working_hours: number | null;
    attendance_id?: number;
    check_in_id?: number;
}

const PunchCard: React.FC = () => {
    const [status, setStatus] = useState<PunchStatus | null>(null);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const { getCurrentLocation } = useLocation();

    const fetchStatus = async () => {
        try {
            setLoading(true);
            const response = await api.get('/staff/attendance-status');
            if (response.data.status === 200) {
                setStatus(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching attendance status:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCheckIn = async () => {
        try {
            setActionLoading(true);

            // 1. Get current location
            const location = await getCurrentLocation();
            console.log('📍 Check-in Location:', location);

            // 2. Send check-in with location
            const response = await api.post('/staff/check-in', {
                latitude: location.latitude,
                longitude: location.longitude,
                accuracy: location.accuracy,
            });

            if (response.data.status === 200) {
                toast.success('Check-in successful!');
                await fetchStatus();
            }
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Failed to check in';
            toast.error(message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleCheckOut = async () => {
        try {
            setActionLoading(true);

            // 1. Get current location
            const location = await getCurrentLocation();
            console.log('📍 Check-out Location:', location);

            // 2. Send check-out with location
            const response = await api.post('/staff/check-out', {
                latitude: location.latitude,
                longitude: location.longitude,
                accuracy: location.accuracy,
            });

            if (response.data.status === 200) {
                toast.success('Check-out successful!');
                await fetchStatus();
            }
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Failed to check out';
            toast.error(message);
        } finally {
            setActionLoading(false);
        }
    };

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 60000);
        return () => clearInterval(interval);
    }, []);

    // Check if attendance is completed for today
    const isAttendanceCompleted = status?.attendance_id && status?.check_out_time !== null;
    const isCheckedIn = status?.is_checked_in === true;

    if (isAttendanceCompleted) {
        return null;
    }

    return (
        <div className="relative">
            {/* Punch Button */}
            <button
                onClick={isCheckedIn ? handleCheckOut : handleCheckIn}
                disabled={actionLoading || loading}
                className={`
                    relative flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-300
                    ${isCheckedIn
                        ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/30'
                        : 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/30'
                    }
                    ${(actionLoading || loading) ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}
                    min-w-[120px] justify-center
                `}
            >
                {actionLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : isCheckedIn ? (
                    <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Punch Out</span>
                    </>
                ) : (
                    <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                        <span>Punch In</span>
                    </>
                )}
            </button>

            {/* Status Dropdown Card */}
            {!isAttendanceCompleted && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 opacity-0 invisible hover:opacity-100 hover:visible focus-within:opacity-100 focus-within:visible transition-all duration-300 z-50">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Today's Attendance
                        </h3>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            {status?.date || '--'}
                        </span>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600 dark:text-gray-400">Status</span>
                            <span className={`
                                text-sm font-medium px-2 py-1 rounded-full flex items-center gap-1
                                ${isCheckedIn
                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                    : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                                }
                            `}>
                                {isCheckedIn ? (
                                    <>
                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                        </svg>
                                        Checked In
                                    </>
                                ) : (
                                    'Not Checked In'
                                )}
                            </span>
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600 dark:text-gray-400">Check In</span>
                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center gap-1">
                                <svg className="w-3 h-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                                </svg>
                                {status?.check_in_time ? new Date(status.check_in_time).toLocaleTimeString('en-US', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true
                                }) : '--:--'}
                            </span>
                        </div>

                        {isCheckedIn && (
                            <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                                <span className="text-sm text-gray-600 dark:text-gray-400">Working Hours</span>
                                <span className="text-sm font-semibold text-primary">
                                    {status?.working_hours ? `${status.working_hours}h` : '0h 0m'}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PunchCard;
