// services/trainingService.ts
import api from '../api/axios';

export const trainingService = {
    // Get all batches for a student
    getStudentBatches: (studentId: number) => {
        return api.get('/student/student-batches', {
            params: { student_id: studentId }
        });
    },

    // Get available batches for assignment (filtered by student's course category)
    getAvailableBatches: (studentId: number) => {
        return api.get(`/student/available-batches/${studentId}`);
    },

    // Assign batch to student
    assignBatch: (data: {
        student_id: number;
        batch_id: number;
        total_fees?: number;
        payment_mode?: number;
        enrollment_date?: string;
    }) => {
        return api.post('/student/assign-batch', data);
    },

    // Archive/delete batch assignment
    archiveBatch: (trainingId: number, studentId: number) => {
        return api.delete('/student/archive-batch', {
            data: {
                training_id: trainingId,
                student_id: studentId
            }
        });
    },

    // Restore archived batch assignment
    restoreBatch: (trainingId: number) => {
        return api.post('/student/restore-batch', {
            training_id: trainingId
        });
    },

    // Update batch assignment
    updateBatch: (trainingId: number, data: any) => {
        return api.put('/student/update-batch', {
            training_id: trainingId,
            ...data
        });
    }
};
