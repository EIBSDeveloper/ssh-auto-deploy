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

    // Get KPI metric names for each department (without targets - admin will set monthly)
    public static function getKPIsByDepartment($departmentId)
    {
        $kpis = [
            self::DEPARTMENT_MARKETING => [
                ['metric_name' => 'No. of Events'],
                ['metric_name' => 'No. of Leads'],
                ['metric_name' => 'No. of Walk-ins'],
            ],
            self::DEPARTMENT_SALES => [
                ['metric_name' => 'No. of Leads'],
                ['metric_name' => 'No. of Walk-ins'],
                ['metric_name' => 'No. of Conversions'],
            ],
            self::DEPARTMENT_CRE => [
                ['metric_name' => 'Overall Attendance Percentage'],
                ['metric_name' => 'Collection Value (INR)'],
            ],
            self::DEPARTMENT_TRAINER => [
                ['metric_name' => 'Student Rating'],
                ['metric_name' => 'Active Student Count'],
                ['metric_name' => 'No. of Batches'],
                ['metric_name' => 'Overall Attendance'],
                ['metric_name' => 'Extended Batches'],
            ],
            self::DEPARTMENT_HR => [
                ['metric_name' => 'Overall Staff Score'],
            ],
            self::DEPARTMENT_PLACEMENT => [
                ['metric_name' => 'No. of Interviews'],
                ['metric_name' => 'No. of Placed Students'],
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
}
