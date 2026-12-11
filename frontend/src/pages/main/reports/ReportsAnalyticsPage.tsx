import { useEffect, useMemo, useState } from "react";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Download,
  RefreshCw,
  ShieldCheck,
  Shirt,
  TrendingUp,
} from "lucide-react";

import CommonPageHeader from "@/components/common/ui/page-header/CommonPageHeader";
import CommonButton from "@/components/common/ui/button/CommonButton";
import CommonInput from "@/components/common/ui/input/CommonInput";
import CommonSelect from "@/components/common/ui/select/CommonSelect";
import {
  CommonDataTable,
  type TableColumn,
} from "@/components/common/data-table";

import { api } from "@/lib/api";
import type { GarmentReportRecord, GarmentStatus, InspectionEntry, StationInfo } from "./types/reportTypes";

import "./ReportsAnalyticsPage.scss";

type ReportTab = "overview" | "aging" | "defects" | "stations" | "accuracy";
type DateRange = "today" | "7" | "30" | "90" | "custom";

type Garment = GarmentReportRecord;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const numberFormat = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getDateValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getAgeLabel = (registeredAt: string) => {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(registeredAt)) / 60000),
  );

  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} hrs`;

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;

  return `${days} day${days > 1 ? "s" : ""} ${remainingHours} hrs`;
};

const getAgeBucket = (registeredAt: string) => {
  const age = Date.now() - Date.parse(registeredAt);

  if (age < 30 * 60000) return "Below 30 min";
  if (age < 2 * HOUR) return "30 min - 2 hrs";
  if (age < 4 * HOUR) return "2 - 4 hrs";
  if (age < 8 * HOUR) return "4 - 8 hrs";
  if (age < DAY) return "8 - 24 hrs";
  if (age < 2 * DAY) return "1 - 2 days";
  if (age <= 3 * DAY) return "2 - 3 days";

  return null;
};

const ageBucketLabels = [
  "Below 30 min",
  "30 min - 2 hrs",
  "2 - 4 hrs",
  "4 - 8 hrs",
  "8 - 24 hrs",
  "1 - 2 days",
  "2 - 3 days",
];

const activeStatuses = [
  "Registered",
  "In Repair",
  "Awaiting QA",
  "Awaiting Rework",
  "Awaiting Packing",
];

const tabs: { id: ReportTab; label: string; icon: React.ReactNode }[] = [
  { id: "overview", label: "Overview", icon: <BarChart3 size={18} /> },
  { id: "aging", label: "Aging Report", icon: <Clock3 size={18} /> },
  {
    id: "defects",
    label: "Defect Analytics",
    icon: <AlertCircle size={18} />,
  },
  {
    id: "stations",
    label: "Station Performance",
    icon: <Activity size={18} />,
  },
  {
    id: "accuracy",
    label: "Station Accuracy",
    icon: <ShieldCheck size={18} />,
  },
];

const chartBaseOptions: ApexOptions = {
  chart: {
    toolbar: { show: false },
    fontFamily: "inherit",
    foreColor: "#8490a3",
  },
  dataLabels: { enabled: false },
  grid: {
    borderColor: "#edf0f4",
    strokeDashArray: 4,
  },
  legend: {
    fontSize: "13px",
    labels: { colors: "#68758a" },
  },
  tooltip: {
    theme: "light",
  },
};

const statusColor = (status: string) => {
  if (status === "Packed") return "success";
  if (status === "Scrapped") return "danger";
  if (status === "Awaiting Rework") return "purple";
  if (status === "Awaiting QA") return "info";
  if (status === "Awaiting Packing") return "teal";
  if (status === "In Repair") return "warning";

  return "default";
};

interface AgingRow {
  id: string;
  qrId: string;
  station: string;
  operator: string;
  status: string;
  registeredAt: string;
  age: string;
}

interface StationRow {
  id: string;
  name: string;
  code: string;
  received: number;
  completed: number;
  inProgress: number;
  passed: number;
  rejected: number;
}

interface AccuracyRow {
  id: string;
  name: string;
  firstPass: number;
  reworkResolved: number;
  finalResolved: number;
}

function mapWorkOrderStatus(status: string): GarmentStatus {
  switch (status) {
    case "Assigned":
    case "In Progress":
      return "In Repair";
    case "Sent to QA":
      return "Awaiting QA";
    case "QA Rejected":
      return "Awaiting Rework";
    case "QA Passed":
      return "Awaiting Packing";
    case "Packed":
      return "Packed";
    case "Scrap":
      return "Scrapped";
    default:
      return "Registered";
  }
}

function mapInspection(item: Record<string, any>): InspectionEntry {
  return {
    outcome: item.decision === "Pass" || item.decision === "Reject" || item.decision === "Scrap" ? item.decision : "Reject",
    reason: item.reason || undefined,
    failedChecks: Array.isArray(item.failedChecks) ? item.failedChecks : [],
    at: item.inspectedAt || new Date().toISOString(),
    inspector: item.inspectorName || item.operatorName || "",
  };
}

function mapStation(item: Record<string, any>): StationInfo {
  return {
    id: String(item.id || item._id || ""),
    code: String(item.code || item.generated_code || ""),
    name: String(item.name || ""),
    defectPool: [],
    baseMinutes: 0,
    operators: [],
  };
}

export default function ReportsAnalyticsPage() {
  const today = new Date();

  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [dateRange, setDateRange] = useState<DateRange>("30");
  const [selectedStation, setSelectedStation] = useState("all");
  const [fromDate, setFromDate] = useState(getDateValue(today));
  const [toDate, setToDate] = useState(getDateValue(today));
  const [garments, setGarments] = useState<Garment[]>([]);
  const [reportStations, setReportStations] = useState<StationInfo[]>([]);
  const [reportLoading, setReportLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setReportLoading(true);

    const now = new Date();
    let from: Date;
    let to: Date;
    if (dateRange === "today") {
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else if (dateRange === "7" || dateRange === "30" || dateRange === "90") {
      const days = Number(dateRange);
      from = new Date(now);
      from.setDate(from.getDate() - (days - 1));
      from.setHours(0, 0, 0, 0);
      to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else {
      from = new Date(`${fromDate}T00:00:00`);
      to = new Date(`${toDate}T23:59:59.999`);
    }

    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      setReportLoading(false);
      return () => { cancelled = true; };
    }

    void api.get<{ workOrders?: Array<Record<string, any>>; inspections?: Array<Record<string, any>>; stations?: Array<Record<string, any>> }>(
      `/reports/dataset?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`
    ).then((data) => {
      if (cancelled) return;
      const inspectionsByWorkOrder = new Map<string, InspectionEntry[]>();
      (data.inspections || []).forEach((item) => {
        const key = String(item.workOrderId || "");
        if (!key) return;
        const current = inspectionsByWorkOrder.get(key) || [];
        current.push(mapInspection(item));
        inspectionsByWorkOrder.set(key, current);
      });

      const nextGarments: Garment[] = (data.workOrders || []).map((item) => {
        const id = String(item.id || item._id || "");
        const workOrderInspections = inspectionsByWorkOrder.get(id) || [];
        const passed = workOrderInspections.find((entry) => entry.outcome === "Pass");
        const station = String(item.stationId || "");
        return {
          id,
          qrId: String(item.qrId || ""),
          poNumber: String(item.poNumber || ""),
          factoryId: String(item.factory || "Factory A"),
          registeredAt: String(item.registeredAt || ""),
          stationId: station,
          operator: String(item.operator || ""),
          status: mapWorkOrderStatus(String(item.status || "")),
          defectCategory: String(item.defectCategory || ""),
          processMinutes: Number(item.duration || 0),
          repairedAt: item.completedAt || (passed?.at ?? undefined),
          turnaroundHours: passed ? Math.round(((Date.parse(passed.at) - Date.parse(String(item.registeredAt || passed.at))) / HOUR) * 10) / 10 : undefined,
          reworkCycles: 1,
          inspections: workOrderInspections,
        };
      });

      setGarments(nextGarments);
      setReportStations((data.stations || []).map(mapStation).filter((item) => item.id));
    }).catch(() => {
      if (!cancelled) {
        setGarments([]);
        setReportStations([]);
      }
    }).finally(() => {
      if (!cancelled) setReportLoading(false);
    });

    return () => { cancelled = true; };
  }, [dateRange, fromDate, toDate]);

  /* ---------------- FILTERS ---------------- */

  const filteredGarments = useMemo(() => {
    const now = new Date();

    let startDate: Date;
    let endDate: Date;

    if (dateRange === "today") {
      startDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );

      endDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
      );
    } else if (dateRange === "7") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
      );
    } else if (dateRange === "30") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
      );
    } else if (dateRange === "90") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 89);
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
      );
    } else {
      startDate = new Date(`${fromDate}T00:00:00`);
      endDate = new Date(`${toDate}T23:59:59.999`);
    }

    return garments.filter((garment) => {
      const registered = new Date(garment.registeredAt);

      const matchesDate = registered >= startDate && registered <= endDate;

      const matchesStation =
        selectedStation === "all" || garment.stationId === selectedStation;

      return matchesDate && matchesStation;
    });
  }, [dateRange, fromDate, toDate, selectedStation]);

  /* ---------------- OVERVIEW METRICS ---------------- */

  const metrics = useMemo(() => {
    const total = filteredGarments.length;

    const packed = filteredGarments.filter(
      (item) => item.status === "Packed",
    ).length;

    const processing = filteredGarments.filter((item) =>
      activeStatuses.includes(item.status),
    ).length;

    const rejected = filteredGarments.reduce(
      (sum, item) =>
        sum +
        item.inspections.filter((inspection) => inspection.outcome === "Reject")
          .length,
      0,
    );

    const repaired = filteredGarments.filter((item) => item.repairedAt).length;

    return {
      total,
      packed,
      processing,
      rejected,
      repaired,
    };
  }, [filteredGarments]);

  /* ---------------- STATUS DISTRIBUTION ---------------- */

  const statusSummary = useMemo(() => {
    const statuses = [
      "Registered",
      "In Repair",
      "Awaiting QA",
      "Awaiting Rework",
      "Awaiting Packing",
      "Packed",
      "Scrapped",
    ];

    return statuses.map((status) => ({
      name: status,
      count: filteredGarments.filter((item) => item.status === status).length,
    }));
  }, [filteredGarments]);

  /* ---------------- AGING REPORT ---------------- */

  const agingGarments = useMemo(() => {
    return filteredGarments
      .filter((item) => activeStatuses.includes(item.status))
      .map((item) => ({
        garment: item,
        bucket: getAgeBucket(item.registeredAt),
        ageMs: Date.now() - Date.parse(item.registeredAt),
      }))
      .filter((item) => item.bucket !== null)
      .sort((a, b) => b.ageMs - a.ageMs);
  }, [filteredGarments]);

  const agingSummary = useMemo(() => {
    return ageBucketLabels.map((label) => ({
      name: label,
      count: agingGarments.filter((item) => item.bucket === label).length,
    }));
  }, [agingGarments]);

  const agingRows: AgingRow[] = useMemo(() => {
    return agingGarments.slice(0, 30).map(({ garment }) => {
      const station = reportStations.find((item) => item.id === garment.stationId);

      return {
        id: garment.id,
        qrId: garment.qrId,
        station: station?.name ?? garment.stationId,
        operator: garment.operator,
        status: garment.status,
        registeredAt: garment.registeredAt,
        age: getAgeLabel(garment.registeredAt),
      };
    });
  }, [agingGarments]);

  /* ---------------- DEFECT ANALYTICS ---------------- */

  const defectSummary = useMemo(() => {
    const summary: Record<string, number> = {};

    filteredGarments.forEach((garment) => {
      summary[garment.defectCategory] =
        (summary[garment.defectCategory] ?? 0) + 1;
    });

    return Object.entries(summary)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredGarments]);

  const inspectionSummary = useMemo(() => {
    return [
      {
        name: "Passed",
        count: filteredGarments.reduce(
          (sum, garment) =>
            sum +
            garment.inspections.filter((item) => item.outcome === "Pass")
              .length,
          0,
        ),
      },
      {
        name: "Rejected",
        count: filteredGarments.reduce(
          (sum, garment) =>
            sum +
            garment.inspections.filter((item) => item.outcome === "Reject")
              .length,
          0,
        ),
      },
      {
        name: "Scrapped",
        count: filteredGarments.reduce(
          (sum, garment) =>
            sum +
            garment.inspections.filter((item) => item.outcome === "Scrap")
              .length,
          0,
        ),
      },
    ];
  }, [filteredGarments]);

  /* ---------------- STATION PERFORMANCE ---------------- */

  const stationRows: StationRow[] = useMemo(() => {
    return reportStations.map((station) => {
      const garments = filteredGarments.filter(
        (item) => item.stationId === station.id,
      );

      const inspections = garments.flatMap((item) => item.inspections);

      return {
        id: station.id,
        name: station.name,
        code: station.code,
        received: garments.length,
        completed: garments.filter((item) => item.repairedAt).length,
        inProgress: garments.filter((item) => item.status === "In Repair")
          .length,
        passed: inspections.filter((item) => item.outcome === "Pass").length,
        rejected: inspections.filter((item) => item.outcome === "Reject")
          .length,
      };
    });
  }, [filteredGarments]);

  /* ---------------- STATION ACCURACY ---------------- */

  const accuracyRows: AccuracyRow[] = useMemo(() => {
    return reportStations.map((station) => {
      const garments = filteredGarments.filter(
        (item) => item.stationId === station.id,
      );

      const inspectedGarments = garments.filter(
        (item) => item.inspections.length > 0,
      );

      const firstPass = inspectedGarments.filter((item) => {
        const first = [...item.inspections].sort(
          (a, b) => Date.parse(a.at) - Date.parse(b.at),
        )[0];

        return first?.outcome === "Pass";
      }).length;

      const firstRejected = inspectedGarments.filter((item) => {
        const first = [...item.inspections].sort(
          (a, b) => Date.parse(a.at) - Date.parse(b.at),
        )[0];

        return first?.outcome === "Reject";
      });

      const reworkResolved = firstRejected.filter((item) =>
        item.inspections.some((inspection) => inspection.outcome === "Pass"),
      ).length;

      const finalResolved = inspectedGarments.filter((item) =>
        item.inspections.some((inspection) => inspection.outcome === "Pass"),
      ).length;

      const denominator = inspectedGarments.length;

      return {
        id: station.id,
        name: station.name,
        firstPass: denominator
          ? Math.round((firstPass / denominator) * 100)
          : 0,
        reworkResolved: firstRejected.length
          ? Math.round((reworkResolved / firstRejected.length) * 100)
          : 0,
        finalResolved: denominator
          ? Math.round((finalResolved / denominator) * 100)
          : 0,
      };
    });
  }, [filteredGarments]);

  /* ---------------- CHART OPTIONS ---------------- */

  const statusChartOptions: ApexOptions = {
    ...chartBaseOptions,
    chart: {
      ...chartBaseOptions.chart,
      type: "bar",
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 5,
        barHeight: "58%",
        distributed: true,
      },
    },
    xaxis: {
      categories: statusSummary.map((item) => item.name),
      labels: { style: { fontSize: "12px" } },
    },
    yaxis: {
      labels: { style: { fontSize: "12px" } },
    },
    colors: [
      "#4778d8",
      "#e6a34b",
      "#39a7c8",
      "#9069d5",
      "#29a69a",
      "#38a66a",
      "#d66a6a",
    ],
    legend: { show: false },
  };

  const agingChartOptions: ApexOptions = {
    ...chartBaseOptions,
    chart: {
      ...chartBaseOptions.chart,
      type: "bar",
    },
    plotOptions: {
      bar: {
        borderRadius: 5,
        columnWidth: "48%",
        distributed: true,
      },
    },
    xaxis: {
      categories: agingSummary.map((item) => item.name),
      labels: {
        rotate: -25,
        style: { fontSize: "11px" },
      },
    },
    colors: [
      "#54b78a",
      "#65b4a1",
      "#72a9d5",
      "#e2b45c",
      "#e49a55",
      "#db805d",
      "#d46d70",
    ],
    legend: { show: false },
  };

  const defectChartOptions: ApexOptions = {
    ...chartBaseOptions,
    chart: {
      ...chartBaseOptions.chart,
      type: "donut",
    },
    labels: defectSummary.map((item) => item.name),
    colors: [
      "#4778d8",
      "#38a68c",
      "#e4a34e",
      "#916bd2",
      "#d66f70",
      "#58a9c6",
      "#7c91aa",
    ],
    stroke: { width: 3, colors: ["#fff"] },
    plotOptions: {
      pie: {
        donut: {
          size: "68%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Total Defects",
              formatter: () =>
                String(
                  defectSummary.reduce((sum, item) => sum + item.count, 0),
                ),
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
  };

  const inspectionChartOptions: ApexOptions = {
    ...chartBaseOptions,
    chart: {
      ...chartBaseOptions.chart,
      type: "donut",
    },
    labels: inspectionSummary.map((item) => item.name),
    colors: ["#36a66f", "#df7772", "#a1a9b6"],
    stroke: { width: 3, colors: ["#fff"] },
    plotOptions: {
      pie: {
        donut: {
          size: "68%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Inspections",
              formatter: () =>
                String(
                  inspectionSummary.reduce((sum, item) => sum + item.count, 0),
                ),
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
  };

  const stationChartOptions: ApexOptions = {
    ...chartBaseOptions,
    chart: {
      ...chartBaseOptions.chart,
      type: "bar",
    },
    plotOptions: {
      bar: {
        horizontal: false,
        borderRadius: 4,
        columnWidth: "48%",
      },
    },
    xaxis: {
      categories: stationRows.map((item) => item.code),
      labels: { style: { fontSize: "11px" } },
    },
    colors: ["#4778d8", "#39a675", "#e5a34e"],
    legend: { position: "top" },
  };

  const accuracyChartOptions: ApexOptions = {
    ...chartBaseOptions,
    chart: {
      ...chartBaseOptions.chart,
      type: "bar",
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
        barHeight: "48%",
      },
    },
    xaxis: {
      categories: accuracyRows.map((item) => item.name),
      max: 100,
      labels: {
        formatter: (value) => `${value}%`,
        style: { fontSize: "11px" },
      },
    },
    yaxis: {
      labels: { style: { fontSize: "12px" } },
    },
    colors: ["#4778d8", "#e4a34e", "#39a675"],
    legend: { position: "top" },
  };

  /* ---------------- TABLE COLUMNS ---------------- */

  const agingColumns: TableColumn<AgingRow>[] = [
    {
      field: "qrId",
      header: "QR ID",
      sortable: true,
      minWidth: "115px",
      body: (row) => <strong className="rpt-table-primary">{row.qrId}</strong>,
    },
    {
      field: "station",
      header: "Station",
      sortable: true,
      minWidth: "180px",
    },
    {
      field: "operator",
      header: "Operator",
      sortable: true,
      minWidth: "150px",
    },
    {
      field: "status",
      header: "Current Status",
      body: (row) => (
        <span className={`rpt-status ${statusColor(row.status)}`}>
          {row.status}
        </span>
      ),
      minWidth: "145px",
    },
    {
      field: "registeredAt",
      header: "Registered Date",
      body: (row) => formatDate(row.registeredAt),
      minWidth: "130px",
    },
    {
      field: "age",
      header: "Pending Age",
      body: (row) => <strong className="rpt-age-value">{row.age}</strong>,
      minWidth: "110px",
    },
  ];

  const stationColumns: TableColumn<StationRow>[] = [
    {
      field: "name",
      header: "Station",
      sortable: true,
      minWidth: "200px",
      body: (row) => (
        <div className="rpt-station-cell">
          <strong>{row.name}</strong>
          <span>{row.code}</span>
        </div>
      ),
    },
    { field: "received", header: "Received", sortable: true },
    { field: "completed", header: "Completed", sortable: true },
    { field: "inProgress", header: "In Progress", sortable: true },
    {
      field: "passed",
      header: "QA Passed",
      sortable: true,
      body: (row) => <span className="rpt-number-success">{row.passed}</span>,
    },
    {
      field: "rejected",
      header: "QA Rejected",
      sortable: true,
      body: (row) => <span className="rpt-number-danger">{row.rejected}</span>,
    },
  ];

  const accuracyColumns: TableColumn<AccuracyRow>[] = [
    {
      field: "name",
      header: "Station",
      sortable: true,
      minWidth: "210px",
    },
    {
      field: "firstPass",
      header: "First-Time Resolution",
      sortable: true,
      body: (row) => (
        <strong className="rpt-rate blue">{row.firstPass}%</strong>
      ),
    },
    {
      field: "reworkResolved",
      header: "Rework Resolution",
      sortable: true,
      body: (row) => (
        <strong className="rpt-rate orange">{row.reworkResolved}%</strong>
      ),
    },
    {
      field: "finalResolved",
      header: "Final Resolution",
      sortable: true,
      body: (row) => (
        <strong className="rpt-rate green">{row.finalResolved}%</strong>
      ),
    },
  ];

  /* ---------------- EXPORT ---------------- */

  const handleExport = () => {
    const rows = filteredGarments.map((item) => ({
      garmentId: item.id,
      qrId: item.qrId,
      station:
        reportStations.find((station) => station.id === item.stationId)?.name ??
        item.stationId,
      operator: item.operator,
      defect: item.defectCategory,
      status: item.status,
      registeredAt: item.registeredAt,
      repairedAt: item.repairedAt ?? "",
      reworkCycles: item.reworkCycles,
    }));

    const headers = [
      "Garment ID",
      "QR ID",
      "Station",
      "Operator",
      "Defect",
      "Status",
      "Registered At",
      "Repaired At",
      "Rework Cycles",
    ];

    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        [
          row.garmentId,
          row.qrId,
          `"${row.station}"`,
          `"${row.operator}"`,
          `"${row.defect}"`,
          `"${row.status}"`,
          row.registeredAt,
          row.repairedAt,
          row.reworkCycles,
        ].join(","),
      ),
    ].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "penguin-reports-analytics.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    const currentDate = getDateValue(new Date());

    setDateRange("30");
    setSelectedStation("all");
    setFromDate(currentDate);
    setToDate(currentDate);
  };

  /* ---------------- REUSABLE PAGE CONTENT ---------------- */

  const renderOverview = () => (
    <>
      <div className="rpt-kpi-grid">
        <div className="rpt-kpi-card">
          <div className="rpt-kpi-top">
            <div className="rpt-kpi-icon blue">
              <Shirt size={21} />
            </div>
            <span className="rpt-kpi-caption">Registered</span>
          </div>
          <strong>{numberFormat(metrics.total)}</strong>
          <span className="rpt-kpi-label">Total Garments</span>
        </div>

        <div className="rpt-kpi-card">
          <div className="rpt-kpi-top">
            <div className="rpt-kpi-icon orange">
              <Activity size={21} />
            </div>
            <span className="rpt-kpi-caption">Processing</span>
          </div>
          <strong>{numberFormat(metrics.processing)}</strong>
          <span className="rpt-kpi-label">Currently Processing</span>
        </div>

        <div className="rpt-kpi-card">
          <div className="rpt-kpi-top">
            <div className="rpt-kpi-icon green">
              <CheckCircle2 size={21} />
            </div>
            <span className="rpt-kpi-caption">Completed</span>
          </div>
          <strong>{numberFormat(metrics.packed)}</strong>
          <span className="rpt-kpi-label">Packed Garments</span>
        </div>

        <div className="rpt-kpi-card">
          <div className="rpt-kpi-top">
            <div className="rpt-kpi-icon red">
              <AlertCircle size={21} />
            </div>
            <span className="rpt-kpi-caption">Quality</span>
          </div>
          <strong>{numberFormat(metrics.rejected)}</strong>
          <span className="rpt-kpi-label">QA Rejections</span>
        </div>
      </div>

      <div className="rpt-chart-grid">
        <div className="rpt-panel rpt-chart-panel">
          <div className="rpt-panel-heading">
            <span className="rpt-panel-icon blue">
              <BarChart3 size={20} />
            </span>
            <div>
              <h3>Garment Status Overview</h3>
              <p>Distribution of garments across processing stages</p>
            </div>
          </div>

          <Chart
            options={statusChartOptions}
            series={[
              {
                name: "Garments",
                data: statusSummary.map((item) => item.count),
              },
            ]}
            type="bar"
            height={310}
          />
        </div>

        <div className="rpt-panel rpt-chart-panel">
          <div className="rpt-panel-heading">
            <span className="rpt-panel-icon orange">
              <Clock3 size={20} />
            </span>
            <div>
              <h3>Processing Aging</h3>
              <p>Active garments pending up to 3 days</p>
            </div>
          </div>

          <Chart
            options={agingChartOptions}
            series={[
              {
                name: "Garments",
                data: agingSummary.map((item) => item.count),
              },
            ]}
            type="bar"
            height={310}
          />
        </div>
      </div>

      <div className="rpt-panel rpt-table-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon blue">
            <Activity size={20} />
          </span>
          <div>
            <h3>Station Performance Summary</h3>
            <p>Quick view of garment activity across stations</p>
          </div>
          <button
            className="rpt-text-link"
            onClick={() => setActiveTab("stations")}
          >
            View Details
          </button>
        </div>

        <CommonDataTable
          data={stationRows}
          columns={stationColumns}
          dataKey="id"
          paginator
          rows={5}
          rowsPerPageOptions={[5, 8, 10]}
          stripedRows={false}
          showGridlines={false}
          size="small"
          emptyMessage="No station records found"
          className="rpt-common-table"
        />
      </div>
    </>
  );

  const renderAging = () => (
    <>
      <div className="rpt-section-intro">
        <div className="rpt-section-title">
          <span className="rpt-panel-icon orange">
            <Clock3 size={20} />
          </span>
          <div>
            <h3>Garment Processing Aging</h3>
            <p>
              Monitor how long active garments have remained in the processing
              workflow.
            </p>
          </div>
        </div>

        <div className="rpt-working-day-note">
          <Clock3 size={16} />
          <span>1 working day = 8 hours</span>
        </div>
      </div>

      <div className="rpt-aging-kpis">
        {agingSummary.map((item, index) => (
          <div className="rpt-aging-card" key={item.name}>
            <span className={`rpt-aging-dot age-${index}`} />
            <div>
              <span>{item.name}</span>
              <strong>{numberFormat(item.count)}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="rpt-panel rpt-chart-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon orange">
            <Clock3 size={20} />
          </span>
          <div>
            <h3>Pending Garments by Age</h3>
            <p>Age calculated from garment registration time</p>
          </div>
        </div>

        <Chart
          options={agingChartOptions}
          series={[
            {
              name: "Pending Garments",
              data: agingSummary.map((item) => item.count),
            },
          ]}
          type="bar"
          height={330}
        />
      </div>

      <div className="rpt-panel rpt-table-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon blue">
            <Shirt size={20} />
          </span>
          <div>
            <h3>Longest Pending Garments</h3>
            <p>
              Active garments within the displayed aging range, ordered by
              oldest registration first
            </p>
          </div>
          <span className="rpt-result-count">{agingRows.length} records</span>
        </div>

        <CommonDataTable
          data={agingRows}
          columns={agingColumns}
          dataKey="id"
          paginator
          rows={8}
          rowsPerPageOptions={[5, 8, 10, 25]}
          stripedRows={false}
          showGridlines={false}
          size="small"
          emptyMessage="No pending garments found in the selected aging range"
          className="rpt-common-table"
        />
      </div>
    </>
  );

  const renderDefects = () => (
    <>
      <div className="rpt-section-intro">
        <div className="rpt-section-title">
          <span className="rpt-panel-icon red">
            <AlertCircle size={20} />
          </span>
          <div>
            <h3>Defect & Quality Analytics</h3>
            <p>
              Understand defect categories and inspection outcomes for the
              selected reporting period.
            </p>
          </div>
        </div>
      </div>

      <div className="rpt-mini-kpi-grid">
        <div className="rpt-mini-kpi">
          <span className="rpt-mini-icon blue">
            <AlertCircle size={19} />
          </span>
          <div>
            <strong>
              {numberFormat(
                defectSummary.reduce((sum, item) => sum + item.count, 0),
              )}
            </strong>
            <span>Defect Records</span>
          </div>
        </div>

        <div className="rpt-mini-kpi">
          <span className="rpt-mini-icon red">
            <RefreshCw size={19} />
          </span>
          <div>
            <strong>{numberFormat(inspectionSummary[1].count)}</strong>
            <span>QA Rejections</span>
          </div>
        </div>

        <div className="rpt-mini-kpi">
          <span className="rpt-mini-icon green">
            <CheckCircle2 size={19} />
          </span>
          <div>
            <strong>{numberFormat(inspectionSummary[0].count)}</strong>
            <span>QA Passes</span>
          </div>
        </div>
      </div>

      <div className="rpt-chart-grid">
        <div className="rpt-panel rpt-chart-panel">
          <div className="rpt-panel-heading">
            <span className="rpt-panel-icon red">
              <AlertCircle size={20} />
            </span>
            <div>
              <h3>Defect Category Distribution</h3>
              <p>Garments grouped by their recorded defect category</p>
            </div>
          </div>

          {defectSummary.length > 0 ? (
            <Chart
              options={defectChartOptions}
              series={defectSummary.map((item) => item.count)}
              type="donut"
              height={320}
            />
          ) : (
            <div className="rpt-empty-chart">No defect records found</div>
          )}
        </div>

        <div className="rpt-panel rpt-chart-panel">
          <div className="rpt-panel-heading">
            <span className="rpt-panel-icon green">
              <ShieldCheck size={20} />
            </span>
            <div>
              <h3>Inspection Outcomes</h3>
              <p>Pass, reject and scrap inspection counts</p>
            </div>
          </div>

          <Chart
            options={inspectionChartOptions}
            series={inspectionSummary.map((item) => item.count)}
            type="donut"
            height={320}
          />
        </div>
      </div>

      <div className="rpt-panel rpt-table-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon blue">
            <BarChart3 size={20} />
          </span>
          <div>
            <h3>Defect Category Summary</h3>
            <p>Recorded garment count by defect category</p>
          </div>
        </div>

        <div className="rpt-defect-list">
          {defectSummary.map((item, index) => {
            const total = defectSummary.reduce(
              (sum, defect) => sum + defect.count,
              0,
            );

            const percentage = total
              ? Math.round((item.count / total) * 100)
              : 0;

            return (
              <div className="rpt-defect-row" key={item.name}>
                <span className="rpt-defect-rank">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="rpt-defect-info">
                  <div className="rpt-defect-title">
                    <strong>{item.name}</strong>
                    <span>{item.count} garments</span>
                  </div>
                  <div className="rpt-defect-progress">
                    <span style={{ width: `${percentage}%` }} />
                  </div>
                </div>

                <strong className="rpt-defect-percentage">{percentage}%</strong>
              </div>
            );
          })}

          {defectSummary.length === 0 && (
            <div className="rpt-empty-chart">No defect records found</div>
          )}
        </div>
      </div>
    </>
  );

  const renderStations = () => (
    <>
      <div className="rpt-section-intro">
        <div className="rpt-section-title">
          <span className="rpt-panel-icon blue">
            <Activity size={20} />
          </span>
          <div>
            <h3>Station Performance</h3>
            <p>
              Compare garment workload, repair completion and QA outcomes
              station-wise.
            </p>
          </div>
        </div>
      </div>

      <div className="rpt-mini-kpi-grid">
        <div className="rpt-mini-kpi">
          <span className="rpt-mini-icon blue">
            <Shirt size={19} />
          </span>
          <div>
            <strong>
              {numberFormat(
                stationRows.reduce((sum, item) => sum + item.received, 0),
              )}
            </strong>
            <span>Garments Received</span>
          </div>
        </div>

        <div className="rpt-mini-kpi">
          <span className="rpt-mini-icon green">
            <CheckCircle2 size={19} />
          </span>
          <div>
            <strong>
              {numberFormat(
                stationRows.reduce((sum, item) => sum + item.completed, 0),
              )}
            </strong>
            <span>Repair Completed</span>
          </div>
        </div>

        <div className="rpt-mini-kpi">
          <span className="rpt-mini-icon orange">
            <Clock3 size={19} />
          </span>
          <div>
            <strong>
              {numberFormat(
                stationRows.reduce((sum, item) => sum + item.inProgress, 0),
              )}
            </strong>
            <span>Currently In Progress</span>
          </div>
        </div>
      </div>

      <div className="rpt-panel rpt-chart-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon blue">
            <BarChart3 size={20} />
          </span>
          <div>
            <h3>Station-wise Workload</h3>
            <p>Received, completed and in-progress garment counts</p>
          </div>
        </div>

        <Chart
          options={stationChartOptions}
          series={[
            {
              name: "Received",
              data: stationRows.map((item) => item.received),
            },
            {
              name: "Completed",
              data: stationRows.map((item) => item.completed),
            },
            {
              name: "In Progress",
              data: stationRows.map((item) => item.inProgress),
            },
          ]}
          type="bar"
          height={340}
        />
      </div>

      <div className="rpt-panel rpt-table-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon green">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <h3>Station Performance Details</h3>
            <p>Garment and quality performance by station</p>
          </div>
          <span className="rpt-result-count">
            {stationRows.length} stations
          </span>
        </div>

        <CommonDataTable
          data={stationRows}
          columns={stationColumns}
          dataKey="id"
          paginator
          rows={8}
          rowsPerPageOptions={[5, 8, 10]}
          stripedRows={false}
          showGridlines={false}
          size="small"
          emptyMessage="No station performance records found"
          className="rpt-common-table"
        />
      </div>
    </>
  );

  const renderAccuracy = () => (
    <>
      <div className="rpt-section-intro">
        <div className="rpt-section-title">
          <span className="rpt-panel-icon green">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h3>Station Resolution Accuracy</h3>
            <p>
              Measure first-time QA success, rework recovery and final
              resolution performance.
            </p>
          </div>
        </div>
      </div>

      <div className="rpt-accuracy-info">
        <div>
          <span className="rpt-accuracy-info-dot blue" />
          <span>
            <strong>First-Time Resolution</strong>
            Garments passing their first recorded inspection.
          </span>
        </div>

        <div>
          <span className="rpt-accuracy-info-dot orange" />
          <span>
            <strong>Rework Resolution</strong>
            Initially rejected garments that later passed inspection.
          </span>
        </div>

        <div>
          <span className="rpt-accuracy-info-dot green" />
          <span>
            <strong>Final Resolution</strong>
            Inspected garments with at least one successful pass.
          </span>
        </div>
      </div>

      <div className="rpt-panel rpt-chart-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon green">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h3>Station Accuracy Comparison</h3>
            <p>Resolution percentage across all stations</p>
          </div>
        </div>

        <Chart
          options={accuracyChartOptions}
          series={[
            {
              name: "First-Time Resolution",
              data: accuracyRows.map((item) => item.firstPass),
            },
            {
              name: "Rework Resolution",
              data: accuracyRows.map((item) => item.reworkResolved),
            },
            {
              name: "Final Resolution",
              data: accuracyRows.map((item) => item.finalResolved),
            },
          ]}
          type="bar"
          height={370}
        />
      </div>

      <div className="rpt-panel rpt-table-panel">
        <div className="rpt-panel-heading">
          <span className="rpt-panel-icon blue">
            <BarChart3 size={20} />
          </span>
          <div>
            <h3>Station Accuracy Details</h3>
            <p>Compare the three resolution measurements</p>
          </div>
        </div>

        <CommonDataTable
          data={accuracyRows}
          columns={accuracyColumns}
          dataKey="id"
          paginator
          rows={8}
          rowsPerPageOptions={[5, 8, 10]}
          stripedRows={false}
          showGridlines={false}
          size="small"
          emptyMessage="No accuracy records found"
          className="rpt-common-table"
        />
      </div>
    </>
  );

  return (
    <div className="rpt-page">
      <CommonPageHeader
        className="rpt-page-header"
        icon={<BarChart3 size={22} />}
        title="Reports & Analytics"
        subtitle={reportLoading ? "Loading live production data…" : "Production aging, defect analysis, station performance and quality resolution reports."}
        rightContent={
          <div className="rpt-header-actions">
            <CommonButton
              variant="primary"
              size="sm"
              leftIcon={<Download size={16} />}
              onClick={handleExport}
            >
              Export CSV
            </CommonButton>
          </div>
        }
      />

      {/* FILTERS */}
      <section className="rpt-filter-panel">
        <div className="rpt-filter-heading">
          <div className="rpt-filter-title">
            <TrendingUp size={20} />
            <div>
              <strong>Report Filters</strong>
              <span>Filter report data by date and station</span>
            </div>
          </div>

          <CommonButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw size={15} />}
            onClick={handleReset}
          >
            Reset
          </CommonButton>
        </div>

        <div className="rpt-filter-controls">
          <div className="rpt-filter-field">
            <CommonSelect
              label="Date Range"
              options={[
                { label: "Today", value: "today" },
                { label: "Last 7 Days", value: "7" },
                { label: "Last 30 Days", value: "30" },
                { label: "Last 90 Days", value: "90" },
                { label: "Custom Range", value: "custom" },
              ]}
              value={dateRange}
              onChange={(value) => setDateRange(value as DateRange)}
              placeholder="Select date range"
            />
          </div>

          <div className="rpt-filter-field">
            <CommonSelect
              label="Station"
              options={[
                { label: "All Stations", value: "all" },
                ...reportStations.map((station) => ({
                  label: station.name,
                  value: station.id,
                })),
              ]}
              value={selectedStation}
              onChange={(value: any) => setSelectedStation(value)}
              placeholder="Select station"
            />
          </div>

          {dateRange === "custom" && (
            <>
              <div className="rpt-filter-field">
                <CommonInput
                  label="From Date"
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                />
              </div>

              <div className="rpt-filter-field">
                <CommonInput
                  label="To Date"
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                />
              </div>
            </>
          )}
        </div>

        <div className="rpt-filter-footer">
          <span>
            Showing <strong>{numberFormat(filteredGarments.length)}</strong>{" "}
            garments
          </span>
          <span>
            Updated{" "}
            {new Date().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </section>

      {/* REPORT TABS */}
      <div className="rpt-tabs-wrap">
        <div className="rpt-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* REPORT CONTENT */}
      <main className="rpt-content">
        {activeTab === "overview" && renderOverview()}
        {activeTab === "aging" && renderAging()}
        {activeTab === "defects" && renderDefects()}
        {activeTab === "stations" && renderStations()}
        {activeTab === "accuracy" && renderAccuracy()}
      </main>
    </div>
  );
}