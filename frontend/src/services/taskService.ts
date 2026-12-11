// services/taskService.ts
import api from '../api/axios';

export interface Task {
    id: number;
    task_name: string;
    event_name: string | null;
    priority: 'low' | 'medium' | 'high';
    department_id: number;
    assigned_staff_id: number;
    due_date: string;
    due_time: string | null;
    notes: string | null;
    status: 'todo' | 'in_progress' | 'overdue' | 'completed' | 'verified';
    is_recurring: boolean;
    recurring_type: 'daily' | 'weekly' | 'monthly' | null;
    parent_task_id: number | null;
    is_recurring_instance: boolean;
    branch_id: number;
    assigned_by: number;
    created_at: string;
    updated_at: string;
    completed_at: string | null;
    verified_at: string | null;
    completion_notes: string | null;
    verification_notes: string | null;
    // Relationships
    assignedStaff?: {
        id: number;
        staff_name: string;
        staff_pic: string | null;
    };
    department?: {
        id: number;
        name: string;
    };
    assignedByStaff?: {
        id: number;
        staff_name: string;
    };
    documents?: any[];
    childTasks?: Task[];
    // Calculated fields
    next_due_date?: string;
    formatted_due_date?: string;
    formatted_due_time?: string;
    instances_count?: number;
    is_overdue?: boolean;
}

export interface TaskStatistics {
    total: number;
    todo: number;
    in_progress: number;
    overdue: number;
    completed: number;
    verified: number;
    recurring: number;
}

export const taskService = {
    // Get task list (single view - one record per task)
    getTaskList: (params?: {
        page?: number;
        per_page?: number;
        status?: string;
        department_id?: number;
        staff_id?: number;
        task_type?: 'onboard' | 'regular' | 'recurring';
        date_from?: string;
        date_to?: string;
        duration?: 'daily' | 'weekly' | 'monthly';
        search?: string;
    }) => {
        return api.get('/tasks/list', { params });
    },

    // Get task instances (shows all recurring instances)
    getTaskInstances: (params?: {
        page?: number;
        per_page?: number;
        parent_task_id?: number;
        status?: string;
        date_from?: string;
        date_to?: string;
        search?: string;
    }) => {
        return api.get('/tasks/instances', { params });
    },

    // Get task statistics
    getTaskStatistics: () => {
        return api.get('/tasks/statistics');
    },

    // Get single task
    getTaskDetail: (id: number) => {
        return api.get(`/tasks/${id}`);
    },

    // Create task
    createTask: (data: any) => {
        return api.post('/tasks/create', data);
    },

    // Update task
    updateTask: (id: number, data: any) => {
        return api.put(`/tasks/${id}`, data);
    },

    // Delete task
    deleteTask: (id: number) => {
        return api.delete(`/tasks/${id}`);
    },

    // Update task status
    updateTaskStatus: (id: number, status: string, notes?: string) => {
        return api.patch(`/tasks/${id}/status`, { status, ...(notes && { completion_notes: notes }) });
    }
};
