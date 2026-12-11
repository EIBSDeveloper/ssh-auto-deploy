<?php
// app/Constants/DepartmentKPIConfig.php

namespace App\Constants;

class DepartmentKPIConfig
{
    // Department IDs
    const DEPARTMENT_MARKETING = 2;
    const DEPARTMENT_SALES = 3;
    const DEPARTMENT_CRE = 4;
    const DEPARTMENT_TRAINER = 5;
    const DEPARTMENT_HR = 6;
    const DEPARTMENT_PLACEMENT = 7;

    // Get KPI metric names for each department
    public static function getKPIsByDepartment($departmentId)
    {
        $kpis = [
            self::DEPARTMENT_MARKETING => [
                ['metric_name' => 'No. of Events', 'is_dynamic' => false],
                ['metric_name' => 'No. of Leads', 'is_dynamic' => false],
                ['metric_name' => 'No. of Walk-ins', 'is_dynamic' => false],
                ['metric_name' => 'Batch List', 'is_dynamic' => true, 'type' => 'batch_list', 'table' => 'batches'],
            ],
            self::DEPARTMENT_SALES => [
                ['metric_name' => 'No. of Leads', 'is_dynamic' => false],
                ['metric_name' => 'No. of Walk-ins', 'is_dynamic' => false],
                ['metric_name' => 'No. of Conversions', 'is_dynamic' => false],
                ['metric_name' => 'Batch List', 'is_dynamic' => true, 'type' => 'batch_list', 'table' => 'batches'], // Dynamic batch list
            ],
            self::DEPARTMENT_CRE => [
                ['metric_name' => 'Overall Attendance Percentage', 'is_dynamic' => false],
                ['metric_name' => 'Collection Value (INR)', 'is_dynamic' => false],
            ],
            self::DEPARTMENT_TRAINER => [
                ['metric_name' => 'Student Rating', 'is_dynamic' => false],
                ['metric_name' => 'Active Student Count', 'is_dynamic' => false],
                ['metric_name' => 'No. of Batches', 'is_dynamic' => false],
                ['metric_name' => 'Overall Attendance', 'is_dynamic' => false],
                ['metric_name' => 'Extended Batches', 'is_dynamic' => false],
            ],
            self::DEPARTMENT_HR => [
                ['metric_name' => 'Overall Staff Score', 'is_dynamic' => false],
            ],
            self::DEPARTMENT_PLACEMENT => [
                ['metric_name' => 'No. of Interviews', 'is_dynamic' => false],
                ['metric_name' => 'No. of Placed Students', 'is_dynamic' => false],
            ],
        ];

        return $kpis[$departmentId] ?? [];
    }

    public static function getKraTitle($departmentId)
    {
        $titles = [
            self::DEPARTMENT_MARKETING => 'Marketing Performance',
            self::DEPARTMENT_SALES => 'Sales Performance',
            self::DEPARTMENT_CRE => 'Student Performance',
            self::DEPARTMENT_TRAINER => 'Training Performance',
            self::DEPARTMENT_HR => 'HR Performance',
            self::DEPARTMENT_PLACEMENT => 'Placement Performance',
        ];

        return $titles[$departmentId] ?? 'Branch Profitability';
    }

    // Check if KPI is dynamic (like batch list)
    public static function isDynamicKPI($departmentId, $metricName)
    {
        $kpis = self::getKPIsByDepartment($departmentId);
        foreach ($kpis as $kpi) {
            if ($kpi['metric_name'] === $metricName) {
                return $kpi['is_dynamic'] ?? false;
            }
        }
        return false;
    }

    // Get KPI type
    public static function getKPIType($departmentId, $metricName)
    {
        $kpis = self::getKPIsByDepartment($departmentId);
        foreach ($kpis as $kpi) {
            if ($kpi['metric_name'] === $metricName) {
                return $kpi['type'] ?? null;
            }
        }
        return null;
    }
}
