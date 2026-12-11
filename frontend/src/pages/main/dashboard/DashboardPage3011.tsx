import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Image as ImageIcon,
  Layers3,
  LayoutDashboard,
  RefreshCw,
  RotateCcw,
  Scissors,
  ShieldAlert,
  Shirt,
} from "lucide-react";

import CommonPageHeader from "@/components/common/ui/page-header/CommonPageHeader";
import CommonButton from "@/components/common/ui/button/CommonButton";
import CommonModal from "@/components/common/ui/modal/CommonModal";

import {
  initialStations,
  garmentImageByStyle,
} from "@/pages/main/station-management/data/stationData";

import { initialRecords } from "@/pages/main/qr-rework/type/reworkData";
import { GARMENTS, STATIONS } from "@/pages/main/reports/data/reportData";

import "./DashboardPage.scss";
import CommonTooltip from "@/components/common/ui/tooltip/CommonTooltip";

type DateFilter = "today" | "week" | "custom";
type DashboardPanel =
  | "rework"
  | "not-completed"
  | "completed"
  | "stations"
  | "damaged"
  | null;

const isCompleted = (status: string) =>
  ["QA Passed", "Packed"].includes(status);

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

const getDateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function DashboardPage() {
  const today = new Date();

  const [dateFilter, setDateFilter] = useState<DateFilter>("today");
  const [fromDate, setFromDate] = useState(getDateInputValue(today));
  const [toDate, setToDate] = useState(getDateInputValue(today));

  const [activePanel, setActivePanel] = useState<DashboardPanel>(null);

  const [selectedStation, setSelectedStation] = useState<string | null>(null);

  const [selectedDefect, setSelectedDefect] = useState<string | null>(null);
  const [selectedDamagedRecord, setSelectedDamagedRecord] = useState<
    (typeof initialRecords)[number] | null
  >(null);

  const [stationStatus, setStationStatus] = useState<
    "all" | "Active" | "Inactive"
  >("all");

  const startDate = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);

    if (dateFilter === "week") {
      date.setDate(date.getDate() - 6);
    }

    if (dateFilter === "custom") {
      return new Date(`${fromDate}T00:00:00`);
    }

    return date;
  }, [dateFilter, fromDate]);

  const endDate = useMemo(() => {
    if (dateFilter === "custom") {
      const date = new Date(`${toDate}T23:59:59`);
      return date;
    }

    const date = new Date();
    date.setHours(23, 59, 59, 999);
    return date;
  }, [dateFilter, toDate]);

  const filteredGarments = useMemo(() => {
    return GARMENTS.filter((garment) => {
      const registeredDate = new Date(garment.registeredAt);

      return registeredDate >= startDate && registeredDate <= endDate;
    });
  }, [startDate, endDate]);

  const dashboardMetrics = useMemo(() => {
    const registered = filteredGarments.length;

    const repaired = filteredGarments.filter((item) =>
      Boolean(item.repairedAt),
    ).length;

    const awaitingQA = filteredGarments.filter(
      (item) => item.status === "Awaiting QA",
    ).length;

    const awaitingRework = filteredGarments.filter(
      (item) => item.status === "Awaiting Rework",
    ).length;

    const awaitingPacking = filteredGarments.filter(
      (item) => item.status === "Awaiting Packing",
    ).length;

    const packed = filteredGarments.filter(
      (item) => item.status === "Packed",
    ).length;

    const rejected = filteredGarments.reduce(
      (total, garment) =>
        total +
        garment.inspections.filter(
          (inspection) => inspection.outcome === "Reject",
        ).length,
      0,
    );

    const scrapped = filteredGarments.filter(
      (item) => item.status === "Scrapped",
    ).length;

    const reworkCycles = filteredGarments.reduce(
      (total, garment) => total + garment.reworkCycles,
      0,
    );

    return {
      registered,
      repaired,
      awaitingQA,
      awaitingRework,
      awaitingPacking,
      packed,
      rejected,
      scrapped,
      reworkCycles,
    };
  }, [filteredGarments]);

  const reworkSummary = useMemo(() => {
    const completed = initialRecords.filter((record) =>
      isCompleted(record.status),
    );

    const incomplete = initialRecords.filter(
      (record) => !isCompleted(record.status),
    );

    return {
      total: initialRecords.length,
      completed,
      incomplete,
    };
  }, []);

  const stationSummary = useMemo(() => {
    return initialStations.map((station) => {
      const reportStation = STATIONS.find((item) => item.id === station.id);

      const garments = filteredGarments.filter(
        (item) => item.stationId === station.id,
      );

      const rejectedPieces = garments.reduce(
        (total, garment) =>
          total +
          garment.inspections.filter(
            (inspection) => inspection.outcome === "Reject",
          ).length,
        0,
      );

      return {
        ...station,
        reportName: reportStation?.name ?? station.name,
        garmentCount: garments.length,
        rejectedPieces,
      };
    });
  }, [filteredGarments]);

  const rejectedByStation = useMemo(() => {
    return stationSummary
      .map((station) => ({
        ...station,
        count: station.rejectedPieces,
      }))
      .sort((a, b) => b.count - a.count);
  }, [stationSummary]);

  const defectSummary = useMemo(() => {
    const defectCounts = new Map<string, number>();

    filteredGarments.forEach((garment) => {
      defectCounts.set(
        garment.defectCategory,
        (defectCounts.get(garment.defectCategory) ?? 0) + 1,
      );
    });

    return Array.from(defectCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredGarments]);

  const damagedGarments = useMemo(() => {
    return initialRecords.filter((record) =>
      ["Fabric Damage", "Tear or Hole"].includes(record.defectCategory),
    );
  }, []);

  const activeStations = initialStations.filter(
    (station) => station.status === "Active",
  ).length;

  const inactiveStations = initialStations.length - activeStations;

  const visibleStations = stationSummary.filter((station) => {
    if (stationStatus === "all") return true;
    return station.status === stationStatus;
  });

  const closePanel = () => {
    setActivePanel(null);
    setSelectedStation(null);
    setSelectedDefect(null);
    setSelectedDamagedRecord(null);
  };

  const togglePanel = (panel: DashboardPanel) => {
    setActivePanel((current) => (current === panel ? null : panel));

    setSelectedStation(null);
    setSelectedDefect(null);
    setSelectedDamagedRecord(null);
  };

  const dateLabel =
    dateFilter === "today"
      ? "Today"
      : dateFilter === "week"
        ? "Last 7 Days"
        : "Custom Range";

  return (
    <div className="dashboard-page">
      <CommonPageHeader
        icon={<LayoutDashboard size={21} />}
        title="Dashboard"
        subtitle="Monitor garment processing, station performance and quality operations."
        rightContent={
          <div className="dashboard-header-actions">
            <span className="dashboard-live-indicator">
              <span />
              Operations Overview
            </span>
          </div>
        }
      />

      {/* DATE FILTER */}
      <section className="dashboard-filter-bar">
        <div className="dashboard-filter-info">
          <div className="dashboard-filter-icon">
            <Clock3 size={17} />
          </div>

          <div>
            <strong>Dashboard Overview</strong>
            <span>Showing data for {dateLabel}</span>
          </div>
        </div>

        <div className="dashboard-date-controls">
          <div className="dashboard-date-tabs">
            <button
              className={dateFilter === "today" ? "active" : ""}
              onClick={() => setDateFilter("today")}
            >
              Today
            </button>

            <button
              className={dateFilter === "week" ? "active" : ""}
              onClick={() => setDateFilter("week")}
            >
              This Week
            </button>

            <button
              className={dateFilter === "custom" ? "active" : ""}
              onClick={() => setDateFilter("custom")}
            >
              Custom
            </button>
          </div>

          {dateFilter === "custom" && (
            <div className="dashboard-custom-dates">
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(event) => setFromDate(event.target.value)}
              />

              <span>to</span>

              <input
                type="date"
                value={toDate}
                min={fromDate}
                onChange={(event) => setToDate(event.target.value)}
              />
            </div>
          )}
        </div>
      </section>

      {/* PRODUCTION OVERVIEW */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h3>Production Overview</h3>
            <p>Garment processing status and production progress</p>
          </div>

          <span className="dashboard-section-caption">
            {formatNumber(dashboardMetrics.registered)} garments
          </span>
        </div>

        <div className="dashboard-kpi-grid">
          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-top">
              <div className="dashboard-kpi-icon blue">
                <Shirt size={19} />
              </div>
              <span className="dashboard-kpi-trend positive">
                <ArrowUpRight size={14} />
                Registered
              </span>
            </div>

            <strong>{formatNumber(dashboardMetrics.registered)}</strong>
            <span>Total Registered</span>

            <div className="dashboard-kpi-footer">
              <div className="dashboard-progress">
                <span style={{ width: "100%" }} />
              </div>
              <small>Garments</small>
            </div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-top">
              <div className="dashboard-kpi-icon green">
                <CheckCircle2 size={19} />
              </div>
              <span className="dashboard-kpi-trend positive">
                <ArrowUpRight size={14} />
                Completed
              </span>
            </div>

            <strong>{formatNumber(dashboardMetrics.repaired)}</strong>
            <span>Repaired Garments</span>

            <div className="dashboard-kpi-footer">
              <div className="dashboard-progress">
                <span
                  style={{
                    width: `${
                      dashboardMetrics.registered
                        ? (dashboardMetrics.repaired /
                            dashboardMetrics.registered) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <small>Repaired</small>
            </div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-top">
              <div className="dashboard-kpi-icon orange">
                <Clock3 size={19} />
              </div>
              <span className="dashboard-kpi-trend warning">Pending</span>
            </div>

            <strong>{formatNumber(dashboardMetrics.awaitingQA)}</strong>
            <span>Awaiting QA</span>

            <div className="dashboard-kpi-footer">
              <small>Quality inspection queue</small>
            </div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-top">
              <div className="dashboard-kpi-icon purple">
                <RotateCcw size={19} />
              </div>
              <span className="dashboard-kpi-trend warning">Rework</span>
            </div>

            <strong>{formatNumber(dashboardMetrics.awaitingRework)}</strong>
            <span>Awaiting Rework</span>

            <div className="dashboard-kpi-footer">
              <small>Garments requiring correction</small>
            </div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-top">
              <div className="dashboard-kpi-icon teal">
                <Layers3 size={19} />
              </div>
              <span className="dashboard-kpi-trend positive">Packing</span>
            </div>

            <strong>{formatNumber(dashboardMetrics.awaitingPacking)}</strong>
            <span>Awaiting Packing</span>

            <div className="dashboard-kpi-footer">
              <small>Ready for dispatch process</small>
            </div>
          </div>

          <div className="dashboard-kpi-card">
            <div className="dashboard-kpi-top">
              <div className="dashboard-kpi-icon green">
                <CheckCircle2 size={19} />
              </div>
              <span className="dashboard-kpi-trend positive">Passed</span>
            </div>

            <strong>{formatNumber(dashboardMetrics.packed)}</strong>
            <span>Packed Garments</span>

            <div className="dashboard-kpi-footer">
              <small>Completed packing</small>
            </div>
          </div>
        </div>
      </section>

      {/* REWORK + STATIONS */}
      <section className="dashboard-middle-grid">
        <div className="dashboard-panel-card dashboard-rework-card">
          <div className="dashboard-card-heading">
            <div>
              <div className="dashboard-card-title-icon purple">
                <RefreshCw size={18} />
              </div>
              <div className="d-flex flex-column gap-1">
                <h3 className="">Rework Management</h3>
                <p className="">Track garment rework and completion</p>
              </div>
            </div>

            <button
              className="dashboard-icon-button"
              onClick={() => togglePanel("rework")}
              aria-label="View rework details"
            >
              <ArrowRight size={18} />
            </button>
          </div>

          <button
            className="dashboard-rework-total"
            onClick={() => togglePanel("rework")}
          >
            <span>Total Rework Orders</span>
            <strong>{reworkSummary.total}</strong>
            <small>
              <span>View all rework orders</span>
              <ArrowRight size={14} />
            </small>
          </button>

          <div className="dashboard-rework-stats">
            <button
              className="dashboard-rework-stat incomplete"
              onClick={() => togglePanel("not-completed")}
            >
              <div className="dashboard-stat-icon">
                <AlertTriangle size={17} />
              </div>

              <div>
                <strong>{reworkSummary.incomplete.length}</strong>
                <span>Not Completed</span>
              </div>

              <ArrowRight size={15} />
            </button>

            <button
              className="dashboard-rework-stat completed"
              onClick={() => togglePanel("completed")}
            >
              <div className="dashboard-stat-icon">
                <CheckCircle2 size={17} />
              </div>

              <div>
                <strong>{reworkSummary.completed.length}</strong>
                <span>Completed</span>
              </div>

              <ArrowRight size={15} />
            </button>
          </div>

          <div className="dashboard-rework-footer">
            <span>
              <span className="status-dot warning" />
              In progress / pending QA
            </span>
            <span>
              <span className="status-dot success" />
              QA passed / packed
            </span>
          </div>
        </div>

        <div className="dashboard-panel-card dashboard-station-card">
          <div className="dashboard-card-heading">
            <div>
              <div className="dashboard-card-title-icon blue">
                <Scissors size={18} />
              </div>
              <div className="d-flex flex-column gap-1">
                <h3>Order Stations</h3>
                <p>Current station availability</p>
              </div>
            </div>

            <button
              className="dashboard-icon-button"
              onClick={() => togglePanel("stations")}
              aria-label="View station details"
            >
              <ArrowRight size={18} />
            </button>
          </div>

          <div className="dashboard-station-summary">
            <button
              className={`dashboard-station-status active ${
                stationStatus === "Active" ? "selected" : ""
              }`}
              onClick={() =>
                setStationStatus((current) =>
                  current === "Active" ? "all" : "Active",
                )
              }
            >
              <span className="status-dot success" />
              <strong>{activeStations}</strong>
              <span>Active</span>
            </button>

            <button
              className={`dashboard-station-status inactive ${
                stationStatus === "Inactive" ? "selected" : ""
              }`}
              onClick={() =>
                setStationStatus((current) =>
                  current === "Inactive" ? "all" : "Inactive",
                )
              }
            >
              <span className="status-dot muted" />
              <strong>{inactiveStations}</strong>
              <span>Inactive</span>
            </button>
          </div>

          <div className="dashboard-station-list">
            {visibleStations.slice(0, 4).map((station) => (
              <button
                className={`dashboard-station-item ${
                  selectedStation === station.id ? "selected" : ""
                }`}
                key={station.id}
                onClick={() =>
                  setSelectedStation((current) =>
                    current === station.id ? null : station.id,
                  )
                }
              >
                <div className="dashboard-station-item-icon">
                  <Scissors size={16} />
                </div>

                <div className="dashboard-station-item-info">
                  <strong>{station.name}</strong>
                  <span>{station.code}</span>
                </div>

                <span
                  className={`dashboard-status-badge ${
                    station.status === "Active" ? "success" : "muted"
                  }`}
                >
                  {station.status}
                </span>

                <ChevronDown size={15} />
              </button>
            ))}
          </div>

          {selectedStation && (
            <div className="dashboard-station-expanded">
              {(() => {
                const station = stationSummary.find(
                  (item) => item.id === selectedStation,
                );

                if (!station) return null;

                return (
                  <>
                    <strong>{station.name}</strong>
                    <div>
                      <span>
                        Garments processed: <b>{station.garmentCount}</b>
                      </span>
                      <span>
                        Rejected pieces: <b>{station.rejectedPieces}</b>
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          <button
            className="dashboard-view-all"
            onClick={() => togglePanel("stations")}
          >
            View all stations
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      {/* DEFECT ANALYSIS */}
      <section className="dashboard-section dashboard-defect-section">
        <div className="dashboard-section-heading">
          <div>
            <h3>Defect & Quality Analysis</h3>
            <p>Understand garment defects and quality rejection trends</p>
          </div>

          <span className="dashboard-section-caption">
            {formatNumber(dashboardMetrics.rejected)} rejected inspections
          </span>
        </div>

        <div className="dashboard-defect-grid">
          <div className="dashboard-panel-card dashboard-defect-card">
            <div className="dashboard-card-heading">
              <div>
                <div className="dashboard-card-title-icon orange">
                  <ShieldAlert size={18} />
                </div>
                <div className="d-flex flex-column gap-1">
                  <h3>Top Defect Categories</h3>
                  <p>Defects identified during garment processing</p>
                </div>
              </div>
            </div>

            <div className="dashboard-defect-list">
              {defectSummary.slice(0, 5).map((defect, index) => {
                const maxCount = Math.max(
                  ...defectSummary.map((item) => item.count),
                  1,
                );

                return (
                  <button
                    key={defect.name}
                    className={`dashboard-defect-row ${
                      selectedDefect === defect.name ? "selected" : ""
                    }`}
                    onClick={() =>
                      setSelectedDefect((current) =>
                        current === defect.name ? null : defect.name,
                      )
                    }
                  >
                    <span className="dashboard-defect-rank">0{index + 1}</span>

                    <span className="dashboard-defect-name">{defect.name}</span>

                    <span className="dashboard-defect-bar">
                      <span
                        style={{
                          width: `${(defect.count / maxCount) * 100}%`,
                        }}
                      />
                    </span>

                    <strong>{defect.count}</strong>
                  </button>
                );
              })}

              {defectSummary.length === 0 && (
                <div className="dashboard-empty-state">
                  No defect records found for this period.
                </div>
              )}
            </div>
          </div>

          <div className="dashboard-panel-card dashboard-damaged-card">
            <div className="dashboard-card-heading">
              <div>
                <div className="dashboard-card-title-icon red">
                  <AlertCircle size={18} />
                </div>
                <div className="d-flex flex-column gap-1">
                  <h3>Damaged Garments</h3>
                  <p>Fabric damage and tear-related rework records</p>
                </div>
              </div>
            </div>

            <div className="dashboard-damaged-number">
              <strong>{damagedGarments.length}</strong>
              <span>Recorded damaged garments</span>
            </div>

            <div className="dashboard-damaged-preview">
              {damagedGarments.slice(0, 3).map((item) => (
                <CommonTooltip
                  key={item.id}
                  placement="top"
                  content={
                    <div className="dashboard-damaged-tooltip">
                      {/*    <strong>{item.reworkId}</strong>
                      <span>Style: {item.styleNumber}</span>
                      <span>Defect: {item.defectCategory}</span>
                      <span>Status: {item.status}</span> */}
                      <small>Click here to view details</small>
                    </div>
                  }
                >
                  <button
                    type="button"
                    className="dashboard-damaged-thumb"
                    aria-label={`View details for ${item.reworkId}`}
                    onClick={() => {
                      setSelectedDamagedRecord(item);
                      setActivePanel("damaged");
                    }}
                  >
                    <img
                      src={
                        garmentImageByStyle[item.styleNumber] ??
                        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300"
                      }
                      alt={item.styleNumber}
                    />
                  </button>
                </CommonTooltip>
              ))}
            </div>

            <div className="dashboard-damaged-footer">
              <span>
                <span className="status-dot danger" />
                Fabric damage / tear
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* QUALITY SUMMARY */}
      <section className="dashboard-bottom-summary">
        <div className="dashboard-bottom-summary-item">
          <div className="dashboard-bottom-icon red">
            <AlertTriangle size={18} />
          </div>
          <div>
            <strong>{formatNumber(dashboardMetrics.rejected)}</strong>
            <span>QA Rejected Inspections</span>
          </div>
        </div>

        <div className="dashboard-bottom-summary-item">
          <div className="dashboard-bottom-icon green">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <strong>{formatNumber(dashboardMetrics.packed)}</strong>
            <span>QA Passed & Packed</span>
          </div>
        </div>

        <div className="dashboard-bottom-summary-item">
          <div className="dashboard-bottom-icon orange">
            <AlertCircle size={18} />
          </div>
          <div>
            <strong>{formatNumber(dashboardMetrics.scrapped)}</strong>
            <span>Irreparable / Scrapped</span>
          </div>
        </div>

        <div className="dashboard-bottom-summary-item">
          <div className="dashboard-bottom-icon purple">
            <RefreshCw size={18} />
          </div>
          <div>
            <strong>{formatNumber(dashboardMetrics.reworkCycles)}</strong>
            <span>Total Rework Cycles</span>
          </div>
        </div>
      </section>

      <CommonModal
        show={Boolean(activePanel)}
        onClose={closePanel}
        variant="drawer"
        size="xl"
        title={
          activePanel === "rework"
            ? "All Rework Orders"
            : activePanel === "not-completed"
              ? "Incomplete Rework Orders"
              : activePanel === "completed"
                ? "Completed Rework Orders"
                : activePanel === "stations"
                  ? "Station Overview"
                  : "Damaged Garment Details"
        }
        subtitle={
          activePanel === "damaged"
            ? "Details for the selected damaged garment"
            : "Dashboard operational details"
        }
        headerIcon={<Activity size={19} />}
        className="dashboard-common-modal"
        bodyClassName="dashboard-common-modal-body"
        footer={
          <CommonButton variant="outline" size="sm" onClick={closePanel}>
            Close
          </CommonButton>
        }
      >
        {(activePanel === "rework" ||
          activePanel === "not-completed" ||
          activePanel === "completed") && (
          <div className="dashboard-detail-content">
            <div className="dashboard-detail-summary">
              <div>
                <span>Total Orders</span>
                <strong>{reworkSummary.total}</strong>
              </div>
              <div>
                <span>Incomplete</span>
                <strong className="text-warning">
                  {reworkSummary.incomplete.length}
                </strong>
              </div>
              <div>
                <span>Completed</span>
                <strong className="text-success">
                  {reworkSummary.completed.length}
                </strong>
              </div>
            </div>

            <div className="dashboard-detail-table-wrap">
              <table className="dashboard-detail-table">
                <thead>
                  <tr>
                    <th>Rework ID</th>
                    <th>Defect</th>
                    <th>Station</th>
                    <th>Operator</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {initialRecords
                    .filter((record) => {
                      if (activePanel === "not-completed") {
                        return !isCompleted(record.status);
                      }

                      if (activePanel === "completed") {
                        return isCompleted(record.status);
                      }

                      return true;
                    })
                    .map((record) => (
                      <tr key={record.id}>
                        <td>
                          <strong>{record.reworkId}</strong>
                        </td>
                        <td>{record.defectCategory}</td>
                        <td>{record.assignedStation}</td>
                        <td>{record.operator}</td>
                        <td>
                          <span
                            className={`dashboard-status-badge ${
                              isCompleted(record.status) ? "success" : "warning"
                            }`}
                          >
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activePanel === "not-completed" && (
          <div className="dashboard-detail-content">
            <h4 className="dashboard-detail-subtitle">
              Rejected Garments by Station
            </h4>

            <div className="dashboard-rejected-stations">
              {rejectedByStation.slice(0, 4).map((station) => (
                <div className="dashboard-rejected-station" key={station.id}>
                  <div>
                    <strong>{station.name}</strong>
                    <span>{station.code}</span>
                  </div>
                  <strong>{station.count} pieces</strong>
                </div>
              ))}
            </div>

            <div className="dashboard-irreparable">
              <AlertTriangle size={18} />
              <span>Irreparable garments</span>
              <strong>{dashboardMetrics.scrapped}</strong>
            </div>
          </div>
        )}

        {activePanel === "stations" && (
          <div className="dashboard-detail-content">
            <div className="dashboard-detail-summary">
              <div>
                <span>Total Stations</span>
                <strong>{stationSummary.length}</strong>
              </div>
              <div>
                <span>Active</span>
                <strong className="text-success">{activeStations}</strong>
              </div>
              <div>
                <span>Inactive</span>
                <strong>{inactiveStations}</strong>
              </div>
            </div>

            <div className="dashboard-detail-station-list">
              {stationSummary.map((station) => (
                <div className="dashboard-detail-station" key={station.id}>
                  <div className="dashboard-station-item-icon">
                    <Scissors size={17} />
                  </div>

                  <div>
                    <strong>{station.name}</strong>
                    <span>
                      {station.code} · {station.location}
                    </span>
                  </div>

                  <div className="dashboard-detail-station-count">
                    <strong>{station.garmentCount}</strong>
                    <span>Garments</span>
                  </div>

                  <span
                    className={`dashboard-status-badge ${
                      station.status === "Active" ? "success" : "muted"
                    }`}
                  >
                    {station.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePanel === "damaged" && selectedDamagedRecord && (
          <div className="dashboard-detail-content dashboard-damaged-detail">
            <div className="dashboard-damaged-detail-image">
              <img
                src={
                  garmentImageByStyle[selectedDamagedRecord.styleNumber] ??
                  "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700"
                }
                alt={selectedDamagedRecord.styleNumber}
              />
            </div>
            <div className="dashboard-damaged-detail-info">
              <span className="dashboard-damaged-detail-eyebrow">
                Rework reference
              </span>
              <h4>{selectedDamagedRecord.reworkId}</h4>
              <div className="dashboard-damaged-detail-grid">
                <div>
                  <span>Style Number</span>
                  <strong>{selectedDamagedRecord.styleNumber}</strong>
                </div>
                <div>
                  <span>Garment ID</span>
                  <strong>{selectedDamagedRecord.garmentId}</strong>
                </div>
                <div>
                  <span>QR ID</span>
                  <strong>{selectedDamagedRecord.qrId}</strong>
                </div>
                <div>
                  <span>PO Number</span>
                  <strong>{selectedDamagedRecord.poNumber}</strong>
                </div>
                <div>
                  <span>Defect Category</span>
                  <strong>{selectedDamagedRecord.defectCategory}</strong>
                </div>
                <div>
                  <span>Severity</span>
                  <strong>{selectedDamagedRecord.severity}</strong>
                </div>
                <div>
                  <span>Assigned Station</span>
                  <strong>{selectedDamagedRecord.assignedStation}</strong>
                </div>
                <div>
                  <span>Operator</span>
                  <strong>{selectedDamagedRecord.operator}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{selectedDamagedRecord.status}</strong>
                </div>
                <div>
                  <span>Registered Date</span>
                  <strong>{selectedDamagedRecord.registeredDate}</strong>
                </div>
              </div>
              <div className="dashboard-damaged-description">
                <span>Description</span>
                <p>
                  {selectedDamagedRecord.description ||
                    "No additional description available."}
                </p>
              </div>
            </div>
          </div>
        )}
      </CommonModal>
    </div>
  );
}
