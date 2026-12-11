export type ActionType = "view" | "create" | "edit" | "delete";

export interface ChildPermission {
    key: string;
    label: string;
    actions: ActionType[];
}

export interface MenuPermission {
    key: string;
    label: string;
    actions?: ActionType[];
    children?: ChildPermission[];
}


export const PERMISSIONS = {
    DASHBOARD: {
        key: 'dashboard',
        label: 'Dashboard',
        actions: ['view', 'overview', 'marketing', 'academic', 'placement', 'team']
    },
    BRANCH: {
        key: 'branch',
        label: 'Manage Branch',
        actions: ['view', 'create', 'edit', 'delete']
    },
    LEAD_MARKETING: {
        key: 'lead_marketing',
        label: 'Lead & Marketing',
        children: [
            {
                key: 'marketing',
                label: 'Marketing',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'leads',
                label: 'Leads',
                actions: ['view', 'create', 'edit', 'delete', 'convert','assign']
            },
            {
                key: 'reminders',
                label: 'Reminders',
                actions: ['view', 'create', 'edit', 'delete', 'send']
            },
            {
                key: 'call_logs',
                label: 'Call Logs',
                actions: ['view', 'create', 'edit', 'delete']
            }
        ]
    },
    TRAINING: {
        key: 'training',
        label: 'Manage Training',
        children: [
            {
                key: 'courses',
                label: 'Courses',
                actions: ['view', 'create', 'edit', 'curriculam', 'delete']
            },
             {
                key: 'schedule',
                label: 'Schedule',
                actions: ['view', 'create', 'edit', 'delete','target','pause']
            },
            {
                key: 'attendance',
                label: 'Attendance',
                actions: ['view', 'mark', 'edit', 'report']
            },
            {
                key: 'freeslot',
                label: 'Free Slot',
                actions: ['view']
            },
            {
                key: 'studenttickets',
                label: 'Student Tickets',
                actions: ['view', 'global',]
            }
        ]
    },
    STUDENTS: {
        key: 'students',
        label: 'Manage Students',
        actions: ['view', 'create', 'edit', 'delete', 'import', 'export']
    },
    ACCOUNTS: {
        key: 'accounts',
        label: 'Manage Accounts',
        children: [
            {
                key: 'fees_payments',
                label: 'Fees & Payments',
                actions: ['view', 'create', 'edit', 'delete', 'receipt','total_collection','total_upcoming','overdue','overall']
            },
            {
                key: 'expenses',
                label: 'Expenses',
                actions: ['view', 'create', 'edit', 'delete']
            }
        ]
    },

    INVENTORY: {
        key: 'inventory',
        label: 'Manage Inventory',
        actions: ['view', 'create', 'edit', 'delete', 'stock']
    },
      TASK_MANAGEMENT: {
        key: 'task_management',
        label: 'Task & Tickets',
        children: [
            {
                key: 'task',
                label: 'Task',
                actions: ['view', 'create','onboard', 'edit', 'delete', 'assign', 'status_update']
            },
            {
                key: 'daily_task',
                label: 'Daily Task',
                actions: ['view']
            },
            {
                key: 'verify_task',
                label: 'Verify Task',
                actions: ['view']
            },
            {
                key: 'tickets',
                label: 'Tickets',
                actions: ['view', 'create', 'edit', 'delete', 'status_update', 'assign']
            }
        ]
    },
    STAFF: {
        key: 'staff',
        label: 'Manage Staffs',
        actions: ['view', 'create', 'edit', 'delete', 'assign_role','reschedule','payroll','performance','all_branch']
    },
    ATTENDANCE: {
        key: 'staff_attendance',
        label: 'Manage Attendance',
        actions: ['view', 'create', 'edit', 'delete']
    },
    PLACEMENTS: {
        key: 'placements',
        label: 'Manage Placements',
        actions: ['view', 'create', 'edit', 'delete', 'student']
    },
    SETTINGS: {
        key: 'settings',
        label: 'Settings',
        children: [
            {
                key: 'general',
                label: 'General',
                actions: ['view', 'edit']
            },
            {
                key: 'department',
                label: 'Department',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'materials',
                label: 'Materials',
                actions: ['view', 'create', 'edit', 'delete']
            },

            {
                key: 'courseCategory',
                label: 'Course Category',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'contacttype',
                label: 'Contact Type',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'leadSource',
                label: 'Lead Source',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'eventType',
                label: 'Event Type',
                actions: ['view', 'create', 'edit', 'delete']
            },
             {
                key: 'expensCategory',
                label: 'Expens Category',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'leadStatus',
                label: 'Lead Status',
                actions: ['view', 'create', 'edit', 'delete']
            },
            {
                key: 'unit',
                label: 'Unit',
                actions: ['view', 'create', 'edit', 'delete']
            },
             {
                key: 'task_checklist',
                label: 'Task Checklist',
                actions: ['view', 'create', 'edit', 'delete']
            },

            {
                key: 'supplier',
                label: 'Supplier',
                actions: ['view', 'create', 'edit', 'delete']
            },

            {
                key: 'paymentmode',
                label: 'Payment Mode',
                actions: ['view', 'create', 'edit', 'delete']
            },
             {
                key: 'room',
                label: 'Room',
                actions: ['view', 'create', 'edit', 'delete']
            },
             {
                key: 'shift_time',
                label: 'Shift Time',
                actions: ['view', 'create', 'edit', 'delete']
            },

        ]
    }
} as const;
