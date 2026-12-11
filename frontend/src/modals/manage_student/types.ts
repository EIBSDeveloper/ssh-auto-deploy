// src/modals/tickets/types.ts
export type StatusType = "open" | "in_progress" | "resolved" | "closed";

export interface TicketRow {
    id: number;
    student_id: number;
    category_id: number;
    priority_level: 'high' | 'medium' | 'low';
    support_type: 'call_back' | 'whatsapp' | 'in_person_meeting';
    description: string;
    status: StatusType;
    created_at: string;
    updated_at: string;
    assigned_to?: number;
    assigned_staff?: {
        id: number;
        name: string;
    };
    student?: {
        id: number;
        name: string;
        std_id: string;
        mobile: string;
        email: string;
    };
    category?: {
        id: number;
        name: string;
    };
    priority_label?: string;
    status_label?: string;
    support_type_label?: string;
}

export interface ActivityLog {
    id: number;
    action: string;
    description: string;
    staff_name?: string | null;
    student_name?: string | null;
    name?: string; // Added this field for display
    metadata?: any;
    created_at: string;
    time_ago: string;
}

export interface Staff {
    id: number;
    name: string;
    department_id?: number;
}

export interface Department {
    id: number;
    name: string;
}
