import { useFormik } from 'formik';
import * as Yup from 'yup';
import Modal from '../../components/Modals';
import { useState, useEffect } from 'react';
import IconStar from '../../components/Icon/IconStar';
import IconPhone from '../../components/Icon/IconPhone';
import IconUser from '../../components/Icon/IconUser';
import IconTarget from '../../components/Icon/IconTarget';
import IconAward from '../../components/Icon/IconAward';
import Avatar from '../../components/Avatar';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import MonthPicker from '../../components/MonthPicker';
import Badge from '../../components/Badge';

interface Props {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => Promise<boolean | undefined>;
    data: any;
}

const StaffPerformance = ({ open, onClose, data }: Props) => {
    const [kpis, setKpis] = useState<any[]>([]);
    const [loadingKpis, setLoadingKpis] = useState(false);
    const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
    const [staffPerformance, setStaffPerformance] = useState<any>(null);
    const [totalIncentive, setTotalIncentive] = useState(0);
    const [overallScore, setOverallScore] = useState(0);

    // Fetch staff actual performance data
    const fetchStaffPerformance = async () => {
        if (!data?.id) return;

        setLoadingKpis(true);
        const year = selectedMonth.getFullYear();
        const month = String(selectedMonth.getMonth() + 1).padStart(2, '0');

        try {
            const response = await api.get(`/staff/performance-detail/${data.id}?month=${year}-${month}`);
            if (response.data.status) {
                const performanceData = response.data.data;
                setStaffPerformance(performanceData.performance);
                setTotalIncentive(performanceData.performance?.total_incentive || 0);
                setOverallScore(performanceData.performance?.overall_score || 0);

                // Set KPIs from the performance data
                if (performanceData.performance && performanceData.performance.kpis) {
                    setKpis(performanceData.performance.kpis.map((kpi: any) => ({
                        metric_name: kpi.metric_name,
                        target: kpi.target,
                        achieved: kpi.achieved,
                        incentive_earned: kpi.incentive_earned,
                        weightage: kpi.weightage,
                        benchmark: kpi.benchmark,
                        achievement_percent: kpi.achievement_percent,
                        score: kpi.score,
                        eligible_for_incentive: kpi.eligible_for_incentive
                    })));
                }
            }
        } catch (error) {
            console.error('Failed to fetch staff performance:', error);
            toast.error('Failed to load performance data');
        } finally {
            setLoadingKpis(false);
        }
    };

    useEffect(() => {
        if (open && data?.id) {
            fetchStaffPerformance();
        }
    }, [open, data?.id, selectedMonth]);

    // Get achievement color based on percentage
    const getAchievementColor = (percent: number) => {
        if (percent >= 90) return 'text-green-600';
        if (percent >= 75) return 'text-blue-600';
        if (percent >= 60) return 'text-yellow-600';
        return 'text-red-600';
    };

    // Get progress bar color based on percentage
    const getProgressColor = (percent: number) => {
        if (percent >= 90) return 'bg-green-500';
        if (percent >= 75) return 'bg-blue-500';
        if (percent >= 60) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    // Get eligibility badge
    const getEligibilityBadge = (eligible: boolean) => {
        if (eligible) {
            return <Badge color="success" >Eligible</Badge>;
        }
        return <Badge color="secondary" >Not Eligible</Badge>;
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Performance Details - ${data?.name || 'Staff'}`}
            maxWidth="max-w-3xl"
            footer={
                <button
                    onClick={onClose}
                    className="btn btn-primary"
                    type="button"
                >
                    Close
                </button>
            }
        >
            <div className="space-y-4">
                {/* Staff Information Display */}
                <div className="bg-gradient-to-r from-rose-50 to-pink-50 rounded-lg p-4 border border-rose-200">
                    <div className="flex justify-start items-center gap-3">
                        <Avatar
                            src={data?.avatar}
                            size="lg"
                            name={data?.name?.charAt(0)?.toUpperCase()}
                        />
                        <div>
                            <label className="text-black font-semibold text-lg">
                                {data?.name || 'Staff Name'}
                            </label>
                            <div className="text-sm text-gray-600">
                                {data?.role || 'Role'} • {data?.department || 'Department'}
                            </div>
                            <div className="flex items-center gap-3 mt-2">
                                <div className="flex items-center gap-1">
                                    <IconAward className="w-4 h-4 text-rose-600" />
                                    <span className="text-sm font-semibold text-rose-600">
                                        Overall Score: {Math.round(overallScore)}%
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <IconStar className="w-4 h-4 text-yellow-500" />
                                    <span className="text-sm font-semibold">
                                        Total Incentive: ₹{totalIncentive.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Month Selector */}
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-blue-700">
                            Performance Month
                        </label>
                        <MonthPicker
                            value={selectedMonth}
                            onChange={(date) => {
                                if (date) {
                                    setSelectedMonth(date);
                                }
                            }}
                        />
                    </div>
                </div>

                {/* KPI Performance Table */}
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <IconTarget className="w-5 h-5 text-rose-600" />
                        <h4 className="font-semibold text-md">KPI Performance (Target vs Actual)</h4>
                    </div>

                    {loadingKpis ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                            <p className="text-sm text-gray-500 mt-3">Loading KPIs...</p>
                        </div>
                    ) : kpis.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                            No KPIs configured for this staff member
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse">
                                <thead className="bg-gray-100">
                                    <tr>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">KPI Metric</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Target</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Weight %</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Benchmark %</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Achieved</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Achievement %</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Incentive</th>
                                        <th className="px-3 py-2 text-left text-xs font-semibold border">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {kpis.map((kpi, index) => {
                                        const achievementPercent = parseFloat(kpi.achievement_percent) || 0;
                                        return (
                                            <tr key={index} className="hover:bg-gray-50">
                                                <td className="px-3 py-2 text-xs text-gray-700 font-medium border">
                                                    {kpi.metric_name}
                                                </td>
                                                <td className="px-3 py-2 text-xs border">
                                                    {typeof kpi.target === 'string' && kpi.target.includes('₹')
                                                        ? kpi.target
                                                        : kpi.target}
                                                </td>
                                                <td className="px-3 py-2 text-xs border">
                                                    {kpi.weightage}%
                                                </td>
                                                <td className="px-3 py-2 text-xs border">
                                                    {kpi.benchmark}%
                                                </td>
                                                <td className="px-3 py-2 text-xs font-semibold border">
                                                    {typeof kpi.achieved === 'string' && kpi.achieved.includes('₹')
                                                        ? kpi.achieved
                                                        : kpi.achieved}
                                                </td>
                                                <td className="px-3 py-2 text-xs border">
                                                    <div className="flex items-center gap-1">
                                                        <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full ${getProgressColor(achievementPercent)} rounded-full`}
                                                                style={{ width: `${Math.min(100, achievementPercent)}%` }}
                                                            />
                                                        </div>
                                                        <span className={`text-xs font-medium ${getAchievementColor(achievementPercent)}`}>
                                                            {Math.round(achievementPercent)}%
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 text-xs border">
                                                    <span className="font-semibold text-green-600">
                                                        ₹{parseFloat(kpi.incentive_earned || 0).toLocaleString()}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2 text-xs border">
                                                    {getEligibilityBadge(kpi.eligible_for_incentive)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot className="bg-gray-50">
                                    <tr>
                                        <td colSpan={6} className="px-3 py-2 text-right font-semibold text-sm">
                                            Total Incentive:
                                        </td>
                                        <td className="px-3 py-2 font-bold text-green-600 text-lg">
                                            ₹{totalIncentive.toLocaleString()}
                                        </td>
                                        <td className="px-3 py-2">
                                            {totalIncentive > 0 ? (
                                                <Badge color="success" >Incentive Earned</Badge>
                                            ) : (
                                                <Badge color="secondary" >No Incentive</Badge>
                                            )}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>

                {/* Performance Summary */}
                {kpis.length > 0 && (
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2 mb-3">
                            <IconAward className="w-5 h-5 text-blue-600" />
                            <span className="text-md font-semibold text-blue-700">Performance Summary</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold text-blue-600">{kpis.length}</div>
                                <div className="text-xs text-gray-500">Total KPIs</div>
                            </div>
                            <div className="bg-white rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold text-blue-600">
                                    {kpis.reduce((sum, kpi) => sum + (parseFloat(kpi.weightage) || 0), 0)}%
                                </div>
                                <div className="text-xs text-gray-500">Total Weightage</div>
                            </div>
                            <div className="bg-white rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold text-green-600">{Math.round(overallScore)}%</div>
                                <div className="text-xs text-gray-500">Overall Score</div>
                            </div>
                            <div className="bg-white rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold text-rose-600">₹{totalIncentive.toLocaleString()}</div>
                                <div className="text-xs text-gray-500">Total Incentive</div>
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="flex justify-between text-xs text-gray-600 mb-1">
                                <span>Performance Score</span>
                                <span className="font-semibold text-blue-600">{Math.round(overallScore)}%</span>
                            </div>
                            <div className="w-full bg-blue-200 rounded-full h-2">
                                <div
                                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                                    style={{ width: `${overallScore}%` }}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default StaffPerformance;
