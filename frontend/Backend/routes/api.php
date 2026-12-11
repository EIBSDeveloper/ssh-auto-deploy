<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\Dashboard\DashboardController;
use App\Http\Controllers\API\MobileApp\StudentAppController;
use App\Http\Controllers\API\MobileApp\StaffAppController;
use App\Http\Controllers\API\Branch\BranchController;
use App\Http\Controllers\API\HRM\StaffController;
use App\Http\Controllers\API\HRM\StaffAttendanceController;
use App\Http\Controllers\API\HRM\PayrollController;
 use App\Http\Controllers\API\HRM\PerformanceController;
use App\Http\Controllers\API\Lead\MarketingController;
use App\Http\Controllers\API\Lead\LeadController;
use App\Http\Controllers\API\Lead\CallLogController;
use App\Http\Controllers\API\Lead\ReminderController;
use App\Http\Controllers\API\Training\CourseController;
use App\Http\Controllers\API\Training\BatchController;
use App\Http\Controllers\API\Training\CurriculumController;
use App\Http\Controllers\API\Training\StudentAttendanceController;
use App\Http\Controllers\API\Training\StudentTicketController;
use App\Http\Controllers\API\Training\FreeSlotController;
use App\Http\Controllers\API\Accounts\PaymentController;
use App\Http\Controllers\API\Accounts\ExpensesController;
use App\Http\Controllers\API\Accounts\InvoiceController;
use App\Http\Controllers\API\Inventory\StockController;
use App\Http\Controllers\API\Inventory\TicketController;
use App\Http\Controllers\API\Inventory\TaskController;
use App\Http\Controllers\API\Inventory\AssetController;
use App\Http\Controllers\API\Student\StudentController;
use App\Http\Controllers\API\Student\FeeManagementController;
use App\Http\Controllers\API\Student\AssignmentController;
use App\Http\Controllers\API\Authentications\LoginController;
use App\Http\Controllers\API\Authentications\CronjobsController;
use App\Http\Controllers\API\Settings\GeneralSettingsController;
use App\Http\Controllers\API\Settings\DepartmentController;
use App\Http\Controllers\API\Settings\ContactTypeController;
use App\Http\Controllers\API\Settings\CourseCategoryController;
use App\Http\Controllers\API\Settings\EventTypeController;
use App\Http\Controllers\API\Settings\TaskChecklistController;
use App\Http\Controllers\API\Settings\DurationController;
use App\Http\Controllers\API\Settings\LeadSourceController;
use App\Http\Controllers\API\Settings\MaterialKitController;
use App\Http\Controllers\API\Settings\LeadStatusController;
use App\Http\Controllers\API\Settings\UnitController;
use App\Http\Controllers\API\Settings\PaymentModeController;
use App\Http\Controllers\API\Settings\RoomController;
use App\Http\Controllers\API\Settings\SupplierController;
use App\Http\Controllers\API\Settings\ShiftTimesController;
use App\Http\Controllers\API\HRM\RolePermissionController;
use App\Http\Controllers\API\Placement\PlacementController;
use App\Http\Controllers\API\Authentications\WebhookController;
use App\Http\Controllers\API\Student\CommentController;
use App\Http\Controllers\API\Settings\ExpensCategoryController;

Route::get('/testing', function () {
    return "working";
});
//student app without middleware
Route::post('/students/login', [StudentAppController::class, 'studentLogin']);

Route::post('/website-lead', [WebhookController::class, 'website_lead']);
 
 
//staff app without middleware
Route::post('/staffs/login', [StaffAppController::class, 'staffLogin']);

//web app without middleware

Route::get('/branch_list', [BranchController::class, 'branchList']);
Route::post('/web_login', [LoginController::class, 'login']);
Route::get('/payment_reminder', [CronjobsController::class, 'paymentReminder']);
Route::get('/recurring_task_create', [CronjobsController::class, 'recurringTaskCreate']);


// PROTECTED (WEB + MOBILE SAME)
Route::middleware('auth:sanctum')->group(function () {

    // web app
    Route::post('/logout', [LoginController::class, 'logout']);
    //general_settings
    Route::get('/general_settings', [GeneralSettingsController::class, 'show']);
    Route::post('/general_settings_update', [GeneralSettingsController::class, 'update']);

    //roles
    Route::post('/roles/add', [RolePermissionController::class, 'addRole']);
    Route::get('/roles/list', [RolePermissionController::class, 'listRole']);
    Route::put('/roles/{id}/permissions', [RolePermissionController::class, 'updateRolePermissions']);
    Route::get('/user/permissions', [RolePermissionController::class, 'getUserPermissionsCheck']);
    Route::get('/role_list', [RolePermissionController::class, 'roleList']);

    //branchs
    Route::get('/branches/list', [BranchController::class, 'listBranch']);
    Route::post('/branches/add', [BranchController::class, 'addBranch']);
    Route::put('/branches/update/{id}', [BranchController::class, 'updateBranch']);
    Route::delete('/branches/delete/{id}', [BranchController::class, 'deleteBranch']);
    Route::put('/branches/{id}/status', [BranchController::class, 'updateBranchStatus']);

    //department
    Route::get('/department_list', [DepartmentController::class, 'departmentList']);
    Route::get('departments/list', [DepartmentController::class, 'listDepartment']);
    Route::post('departments/add', [DepartmentController::class, 'addDepartment']);
    Route::put('/departments/update', [DepartmentController::class, 'updateDepartment']);
    Route::delete('departments/delete/{id}', [DepartmentController::class, 'deleteDepartment']);
    Route::put('departments/status/{id}', [DepartmentController::class, 'updateDepartmentStatus']);

     //contacts
    Route::get('contacts/list', [ContactTypeController::class, 'listContactType']);
    Route::post('contacts/add', [ContactTypeController::class, 'addContactType']);
    Route::put('/contacts/update', [ContactTypeController::class, 'updateContactType']);
    Route::delete('contacts/delete/{id}', [ContactTypeController::class, 'deleteContactType']);
    Route::put('contacts/status/{id}', [ContactTypeController::class, 'updateContactTypeStatus']);

     //CourseCategory
    Route::get('/category_list', [CourseCategoryController::class, 'courseCategeoryList']);
    Route::get('category/list', [CourseCategoryController::class, 'listCourseCategeory']);
    Route::post('category/add', [CourseCategoryController::class, 'addCategory']);
    Route::post('/category/update', [CourseCategoryController::class, 'updateCategory']);
    Route::delete('category/delete/{id}', [CourseCategoryController::class, 'deleteCategory']);
    Route::put('category/status/{id}', [CourseCategoryController::class, 'updateCategoryStatus']);


        //Event Types
    Route::get('/event_type_list', [EventTypeController::class, 'eventTypeList']);
    Route::get('event_type/list', [EventTypeController::class, 'listEventType']);
    Route::post('event_type/add', [EventTypeController::class, 'addEventType']);
    Route::put('/event_types/update', [EventTypeController::class, 'updateEventType']);
    Route::delete('event_type/delete/{id}', [EventTypeController::class, 'deleteEventType']);
    Route::put('event_type/status/{id}', [EventTypeController::class, 'updateEventTypeStatus']);

    //expense_category
    Route::get('/expense_category', [ExpensCategoryController::class, 'expensCategoryList']);
    Route::get('expense_category/list', [ExpensCategoryController::class, 'listExpensCategory']);
    Route::post('expense_category/add', [ExpensCategoryController::class, 'addExpensCategory']);
    Route::put('/expense_category/update', [ExpensCategoryController::class, 'updateExpensCategory']);
    Route::delete('expense_category/delete/{id}', [ExpensCategoryController::class,'deleteExpensCategory']);
    Route::put('expense_category/status/{id}', [ExpensCategoryController::class, 'updateExpensCategoryStatus']);
    
     //source
    Route::prefix('checklist')->group(function () {
        Route::get('/task_checklist', [TaskChecklistController::class, 'taskChecklistList']);
        Route::get('/list', [TaskChecklistController::class, 'listTaskChecklist']);
        Route::post('/add', [TaskChecklistController::class, 'addTaskChecklist']);
        Route::put('/update', [TaskChecklistController::class, 'updateTaskChecklist']);
        Route::delete('/delete/{id}', [TaskChecklistController::class, 'deleteTaskChecklist']);
        Route::put('/status/{id}', [TaskChecklistController::class, 'updateTaskChecklistStatus']);
    });

    //source
    Route::prefix('source')->group(function () {
        Route::get('/source_list', [LeadSourceController::class, 'sourceList']);
        Route::get('/list', [LeadSourceController::class, 'listLeadSource']);
        Route::post('/add', [LeadSourceController::class, 'addLeadSource']);
        Route::put('/update', [LeadSourceController::class, 'updateLeadSource']);
        Route::delete('/delete/{id}', [LeadSourceController::class, 'deleteLeadSource']);
        Route::put('/status/{id}', [LeadSourceController::class, 'updateLeadSourceStatus']);
    });

    //duration
    Route::prefix('duration')->group(function () {
        Route::get('/event_type_list', [DurationController::class, 'eventTypeList']);
        Route::get('/list', [DurationController::class, 'listDuration']);
        Route::post('/add', [DurationController::class, 'addEventType']);
        Route::put('/update', [DurationController::class, 'updateEventType']);
        Route::delete('/delete/{id}', [DurationController::class, 'deleteEventType']);
        Route::put('/status/{id}', [DurationController::class, 'updateEventTypeStatus']);
    });

    Route::prefix('material-kit')->group(function () {
        Route::get('/list', [MaterialKitController::class, 'listMaterialKit']);
        Route::post('/add', [MaterialKitController::class, 'addMaterialKit']);
        Route::put('/update', [MaterialKitController::class, 'updateMaterialKit']);
        Route::delete('/delete/{id}', [MaterialKitController::class, 'deleteMaterialKit']);
        Route::put('/status/{id}', [MaterialKitController::class, 'updateMaterialKitStatus']);
        Route::get('/active-list', [MaterialKitController::class, 'materialKitList']);
    });

    Route::prefix('lead-status')->group(function () {
        Route::get('/list', [LeadStatusController::class, 'listLeadStatus']);
        Route::post('/add', [LeadStatusController::class, 'addLeadStatus']);
        Route::put('/update', [LeadStatusController::class, 'updateLeadStatus']);
        Route::delete('/delete/{id}', [LeadStatusController::class, 'deleteLeadStatus']);
        Route::put('/status/{id}', [LeadStatusController::class, 'updateLeadStatusStatus']);
        Route::get('/active-list', [LeadStatusController::class, 'activeLeadStatusList']);
    });

    //unit
    Route::prefix('unit')->group(function () {
        Route::get('/unit_list', [UnitController::class, 'unitList']);
        Route::get('/list', [UnitController::class, 'listUnit']);
        Route::post('/add', [UnitController::class, 'addUnit']);
        Route::put('/update', [UnitController::class, 'updateUnit']);
        Route::delete('/delete/{id}', [UnitController::class, 'deleteUnit']);
        Route::put('/status/{id}', [UnitController::class, 'updateUnitStatus']);
    });

    //room
    Route::prefix('room')->group(function () {
        Route::get('/room_list', [RoomController::class, 'roomList']);
        Route::get('/list', [RoomController::class, 'listRoom']);
        Route::post('/add', [RoomController::class, 'addRoom']);
        Route::put('/update', [RoomController::class, 'updateRoom']);
        Route::delete('/delete/{id}', [RoomController::class, 'deleteRoom']);
        Route::put('/status/{id}', [RoomController::class, 'updateRoomStatus']);
    });

    //supplier
    Route::prefix('supplier')->group(function () {
        Route::get('/supplier_list', [SupplierController::class, 'supplierList']);
        Route::get('/list', [SupplierController::class, 'listSupplier']);
        Route::post('/add', [SupplierController::class, 'addSupplier']);
        Route::put('/update', [SupplierController::class, 'updateSupplier']);
        Route::delete('/delete/{id}', [SupplierController::class, 'deleteSupplier']);
        Route::put('/status/{id}', [SupplierController::class, 'updateSupplierStatus']);
    });

     //payment mode
    Route::prefix('payment_mode')->group(function () {
        Route::get('/mode_list', [PaymentModeController::class, 'paymentModeList']);
        Route::get('/list', [PaymentModeController::class, 'listPaymentMode']);
        Route::post('/add', [PaymentModeController::class, 'addPaymentMode']);
        Route::put('/update', [PaymentModeController::class, 'updatePaymentMode']);
        Route::delete('/delete/{id}', [PaymentModeController::class, 'deletePaymentMode']);
        Route::put('/status/{id}', [PaymentModeController::class, 'updatePaymentModeStatus']);
    });

    Route::prefix('shift_times')->group(function () {
        Route::get('/list', [ShiftTimesController::class, 'listShiftTime']);
        Route::get('/active', [ShiftTimesController::class, 'getActiveShiftTimes']);
        Route::get('/{id}', [ShiftTimesController::class, 'getShiftTimeById']);
        Route::post('/add', [ShiftTimesController::class, 'addShiftTime']);
        Route::post('/update', [ShiftTimesController::class, 'updateShiftTime']);
        Route::delete('/delete/{id}', [ShiftTimesController::class, 'deleteShiftTime']);
        Route::put('/status/{id}', [ShiftTimesController::class, 'updateShiftTimeStatus']);
    });


    //staffs
    Route::prefix('staff')->group(function () {
        //  MOVE THESE TO THE TOP (BEFORE any wildcard routes)
        Route::get('/test-attendance', [StaffController::class, 'testAttendance']);
        Route::get('/attendance-status', [StaffController::class, 'staffAttendanceStatus']);
        Route::post('/check-in', [StaffController::class, 'staffCheckIn']);
        Route::post('/check-out', [StaffController::class, 'staffCheckOut']);

        // Other specific routes (no {id} parameters)
        Route::get('/lists', [StaffController::class, 'staffList']);
        Route::get('/list', [StaffController::class, 'listStaff']);
        Route::get('/skill_tags', [StaffController::class, 'SkillTagsList']);
        Route::get('/skills', [StaffController::class, 'getStaffBySkills']);
        Route::post('/add', [StaffController::class, 'addStaff']);
        Route::post('/username-check', [StaffController::class, 'usernameCheck']);
        Route::post('/check-availability', [StaffController::class, 'checkStaffAvailability']);
        Route::get('/performance', [PerformanceController::class, 'getStaffPerformance']);
        Route::post('/review', [PerformanceController::class, 'addReview']);
        Route::put('/review/{id}', [PerformanceController::class, 'updateReview']);
        Route::get('/performance-detail/{id}', [PerformanceController::class, 'getStaffPerformanceDetail']);
        Route::get('/user/profile', [StaffController::class, 'getProfile']);
        Route::post('/user/profile/update', [StaffController::class, 'updateProfile']);
        Route::post('/document/{id}', [StaffController::class, 'staffDocumentSave']);
        Route::get('/view/{id}', [StaffController::class, 'staffView']);
        Route::get('/document/download/{id}', [StaffController::class, 'downloadDocument']);
        Route::post('/kra/{id}', [StaffController::class, 'staffAddKRA']);
        Route::put('/kra_update/{id}', [StaffController::class, 'staffUpdateKRA']);
        Route::post('/kpi/{id}', [StaffController::class, 'staffAddKPI']);
        Route::put('/kpi_update/{id}', [StaffController::class, 'staffUpdateKPI']);
        Route::post('/save-static-kpi-targets/{id}', [StaffController::class, 'saveStaticKPITargets']);
        Route::post('/update-hr-policy', [StaffController::class, 'updateHrPolicy']);

        //  WILDCARD ROUTES - MUST BE AT THE END
        Route::get('/{id}', [StaffController::class, 'getStaff']);
        Route::post('/{id}/update', [StaffController::class, 'updateStaff']);
        Route::delete('/{id}/delete', [StaffController::class, 'deleteStaff']);
        Route::patch('/{id}/status', [StaffController::class, 'updateStaffStatus']);
    });





    // Staff Attendance Routes
    Route::prefix('staff-attendance')->group(function () {
        Route::get('/daily', [StaffAttendanceController::class, 'getDailyAttendance']);
        Route::get('/monthly', [StaffAttendanceController::class, 'getMonthlyAttendance']);
        Route::get('/batches', [StaffAttendanceController::class, 'getBatches']);
        Route::post('/reschedule', [StaffAttendanceController::class, 'rescheduleAbsent']);
        Route::get('/departments', [StaffAttendanceController::class, 'getDepartments']);
        Route::post('{staffId}/update', [StaffAttendanceController::class, 'updateAttendance']);
    });



    // Placement Routes

    Route::prefix('placement')->group(function () {
        // Interview routes
        Route::get('/interviews', [PlacementController::class, 'getInterviews']);
        Route::post('/interview/create', [PlacementController::class, 'createInterview']);
        Route::put('/interview/update/{id}', [PlacementController::class, 'updateInterview']);
        Route::delete('/interview/delete/{id}', [PlacementController::class, 'deleteInterview']);

        // Student routes
        Route::get('/students', [PlacementController::class, 'getStudentsForInterview']);
        Route::post('/shortlist-students', [PlacementController::class, 'shortlistStudents']);
        Route::put('/update-student-status', [PlacementController::class, 'updateStudentStatus']);

        // Placed students routes
        Route::get('/placed-students', [PlacementController::class, 'getPlacedStudents']);
          // Document routes
        Route::get('/download-document/{id}', [PlacementController::class, 'downloadConfirmationLetter']);
        Route::get('/view-document/{id}', [PlacementController::class, 'viewConfirmationLetter']);
        // Alumni students routes
        Route::get('/alumni-students', [PlacementController::class, 'getAlumniStudents']);
    });
    Route::prefix('payroll')->group(function () {

        Route::get('/list', [PayrollController::class, 'payrollList']);
        Route::post('/incentive-update', [PayrollController::class, 'payrollIncentiveUpdate']);
        Route::post('/generate', [PayrollController::class, 'payrollGenerate']);

    });
    //marketing
    Route::prefix('marketing')->group(function () {
        Route::get('/list', [MarketingController::class, 'listMarketing']);
        Route::post('/add', [MarketingController::class, 'addMarketing']);
        Route::post('/{id}/update', [MarketingController::class, 'updateMarketing']);
        Route::get('/calendar', [MarketingController::class, 'listMarketingCalendar']);
        Route::delete('/{id}', [MarketingController::class, 'deleteMarketing']);
        Route::get('/{id}/leads', [MarketingController::class, 'getEventLeads']);
        Route::post('/bulk-upload', [MarketingController::class, 'bulkUploadMarketing']);
        Route::get('/{id}/history', [MarketingController::class, 'getEventHistory']);
         Route::post('/add_count', [MarketingController::class, 'updateMarketingCount']);
    });


    //courses
    Route::prefix('course')->group(function () {
        Route::get('/list', [CourseController::class, 'listCourse']);
        Route::get('/lists', [CourseController::class, 'Courselist']);
        Route::get('/{id}', [CourseController::class, 'getCourseById']);
        Route::get('/{id}', [CourseController::class, 'getCourse']); // Single course
        Route::get('/{id}/students', [CourseController::class, 'getCourseStudents']); // Course students
        Route::post('/add', [CourseController::class, 'addCourse']);
        Route::put('/update/{id}', [CourseController::class, 'updateCourse']);
        Route::delete('/delete/{id}', [CourseController::class, 'deleteCourse']);
        Route::put('/status/{id}', [CourseController::class, 'updateCourseStatus']);
    });

    Route::prefix('curriculum')->group(function () {
        Route::get('/get/{courseId}', [CurriculumController::class, 'getCurriculum']);
        Route::post('/save/{courseId}', [CurriculumController::class, 'saveCurriculum']);
    });

     //batch
    Route::prefix('batch')->group(function () {
        Route::get('/list-by-course/{courseId}', [BatchController::class, 'listByCourse']);
        Route::get('/lists', [BatchController::class, 'listBatch']);
        Route::get('/{id}', [BatchController::class, 'getCourseById']);
        Route::get('/{id}', [BatchController::class, 'getCourse']); // Single course
        Route::get('/{id}/students', [BatchController::class, 'getCourseStudents']); // batch students
        Route::post('/add', [BatchController::class, 'addBatch']);
        Route::put('/update/{id}', [BatchController::class, 'updateBatch']);
        Route::get('/edit/{id}', [BatchController::class, 'getBatchDetails']); // Single batch
        Route::post('/check-availability', [BatchController::class, 'checkAvailability']);
        Route::delete('/delete/{id}', [BatchController::class, 'deleteCourse']);
        Route::put('/update-status/{id}', [BatchController::class, 'updateBatchStatus']);

        Route::get('view/{id}', [BatchController::class, 'getBatch']);
        Route::get('view/{id}/students', [BatchController::class, 'getBatchStudents']);
        Route::get('view/{id}/schedule', [BatchController::class, 'getBatchSchedule']);
        Route::get('view/{id}/staff', [BatchController::class, 'getBatchStaff']);
        Route::put('/update-kpi/{id}', [BatchController::class, 'updateKPITarget']);
        Route::post('/pause/{id}', [BatchController::class, 'pauseBatch']);
        Route::get('/paused-schedules/{id}', [BatchController::class, 'getPausedSchedules']);
        Route::post('/play/{id}', [BatchController::class, 'playBatch']);
    });


    Route::prefix('lead')->group(function () {
        Route::get('/list', [LeadController::class, 'listLead']);
        Route::get('/{id}', [LeadController::class, 'getLead']);
        Route::post('/add', [LeadController::class, 'addLead']);
        Route::put('/update/{id}', [LeadController::class, 'updateLead']);
        Route::delete('/delete/{id}', [LeadController::class, 'deleteLead']);
        Route::post('/assign-staff/{id}', [LeadController::class, 'assignStaffLead']);
        Route::post('/bulk-assign', [LeadController::class, 'bulkAssignLead']);
        Route::post('/bulk-upload', [LeadController::class, 'bulkUploadLead']);
        Route::put('/status/{id}', [LeadController::class, 'updateLeadStatus']);
        Route::put('/sub-status/{id}', [LeadController::class, 'updateSubStatus']);
        Route::get('/view/{id}', [LeadController::class, 'viewLead']);
        Route::post('/convert-student/{id}', [LeadController::class, 'convertToStudent']);
        Route::post('/username-check', [LeadController::class, 'usernameCheckStudent']);
        Route::get('/reminders/{id}', [LeadController::class, 'getReminder']);

        Route::get('/call-log/list', [CallLogController::class, 'listCallLog']);
        Route::get('/call-log/previous', [CallLogController::class, 'getPreviousCallHistory']);

    });


     Route::prefix('student')->group(function () {
        Route::get('/lists', [StudentController::class, 'listStudent']);
        Route::get('/list', [StudentController::class, 'listLead']);
        Route::get('/course', [StudentController::class, 'listByCourse']);
        Route::get('/batch', [StudentController::class, 'listByBatch']);
        Route::post('/update/{id}', [StudentController::class, 'updateStudent']);
        Route::delete('/delete/{id}', [StudentController::class, 'deleteStudent']);
        Route::put('/status/{id}', [StudentController::class, 'updateStudnetStatus']);
        Route::get('/view/{id}', [StudentController::class, 'viewStudnet']);
        Route::post('/create', [StudentController::class, 'addStudent']);
        Route::post('/username-check', [StudentController::class, 'usernameCheckStudent']);

        Route::get('/{id}/view', [StudentController::class, 'viewStudent']);
        Route::get('/{id}/fee-details', [StudentController::class, 'getStudentFeeDetails']);
        Route::get('/{id}/materials', [StudentController::class, 'getStudentMaterials']);
        Route::get('/{id}/schedules', [StudentController::class, 'getStudentSchedules']);

        Route::post('/{id}/assign-material', [StudentController::class, 'StudentMaterialAssign']);
        Route::get('/material_stock/lists', [StudentController::class, 'materialStock']);
        Route::get('/material_kits/lists', [StudentController::class, 'materialKit']);
        Route::post('/{id}/social-links', [StudentController::class, 'updateStudentSocialMediaLinks']);
        Route::put('/update-status/{id}', [StudentController::class, 'updateStudentStatus']);
        // new extended batches
        Route::get('/{id}/extended-batches', [StudentController::class, 'getExtendedBatchList']);
        Route::post('/{id}/extended-batches', [StudentController::class, 'createExtendedBatches']);
        Route::delete('/extended-batch/{id}', [StudentController::class, 'deleteExtendedBatch']);
         // Assignment Routes
        Route::get('/{studentId}/assignments', [AssignmentController::class, 'getStudentAssignments']);
        Route::post('/assignments', [AssignmentController::class, 'createAssignment']);
        Route::put('/assignments/{id}', [AssignmentController::class, 'updateAssignment']);
        Route::delete('/assignments/{id}', [AssignmentController::class, 'deleteAssignment']);
        Route::post('/assignments/{id}/submit', [AssignmentController::class, 'submitAssignment']);
        Route::put('/assignments/{id}/verify', [AssignmentController::class, 'verifyAssignment']);
        Route::get('/assignments/download/{filePath}', [AssignmentController::class, 'downloadFile']);

        Route::prefix('comments')->group(function () {
            Route::get('/{studentId}', [CommentController::class, 'index']);
            Route::post('/', [CommentController::class, 'store']);
            Route::put('/{id}', [CommentController::class, 'update']);
            Route::delete('/{id}', [CommentController::class, 'destroy']);
            Route::patch('/{id}/toggle-task', [CommentController::class, 'toggleTaskCheck']);
        });
        
        Route::get('/student-batches', [StudentController::class, 'getStudentBatches']);
        Route::get('/available-batches/{id}', [StudentController::class, 'getAvailableBatches']);
        Route::post('/assign-batch', [StudentController::class, 'assignBatch']);
        Route::delete('/archive-batch', [StudentController::class, 'archiveBatchAssignment']);
        Route::post('/restore-batch', [StudentController::class, 'restoreBatchAssignment']);
        Route::put('/update', [StudentController::class, 'updateBatchAssignment']);
        
 
    });



    // In routes/api.php
    Route::prefix('accounts')->group(function () {
        Route::get('/payment-list', [PaymentController::class, 'paymentList']);
        Route::get('/payment-mode', [PaymentController::class, 'paymentMode']);
        Route::get('/pending-list', [PaymentController::class, 'StudentPendingList']);
        Route::post('/collect-payment', [PaymentController::class, 'StudentCollectPay']);
        Route::get('/{id}/fee-details', [PaymentController::class, 'getStudentFeeDetails']);
    });

    Route::prefix('expenses')->group(function () {
        Route::get('/list', [ExpensesController::class, 'expensesList']);
        Route::post('/add', [ExpensesController::class, 'expensesAdd']);
        Route::post('/update', [ExpensesController::class, 'expensesUpdate']);
        Route::post('/status-update', [ExpensesController::class, 'expensesStatusUpdate']);
        Route::post('/delete', [ExpensesController::class, 'expensesDelete']);
    });


    Route::prefix('training')->group(function () {
        Route::get('/attendance/list', [StudentAttendanceController::class, 'listAttendance']);
        Route::get('/attendance/batch/{batchId}', [StudentAttendanceController::class, 'getAttendanceByBatch']);
        Route::post('/attendance/update', [StudentAttendanceController::class, 'updateAttendance']);
        Route::post('/attendance/bulk-update', [StudentAttendanceController::class, 'bulkUpdateAttendance']);
         Route::get('/free-slots', [FreeSlotController::class, 'freeSlotList']);
    });

    Route::prefix('fee-management')->group(function () {
        Route::post('/create', [FeeManagementController::class, 'createSchedule']);
        Route::put('/schedule', [FeeManagementController::class, 'updateSchedule']);
        Route::get('/schedule/{id}', [FeeManagementController::class, 'getSchedule']);
        Route::get('/student/{studentId}', [FeeManagementController::class, 'getStudentFeeSchedules']);
        Route::post('/installment/{id}/pay', [FeeManagementController::class, 'payInstallment']);
    });



    // routes/api.php

    Route::prefix('reminder')->group(function () {
        // Reminder Routes
        Route::get('/list', [ReminderController::class, 'listReminders']);
        Route::post('/add', [ReminderController::class, 'addReminder']);
        Route::put('/update/{id}', [ReminderController::class, 'updateReminder']);
        Route::put('/status/{id}', [ReminderController::class, 'updateReminderStatus']);
        Route::delete('/delete/{id}', [ReminderController::class, 'deleteReminder']);
        Route::get('/view/{id}', [ReminderController::class, 'getReminder']);
    });


    // Material Stock Routes
    Route::prefix('inventory')->group(function () {
        Route::get('/stock/list', [StockController::class, 'listMaterialStock']);
        Route::get('/stock-in-out', [StockController::class, 'listStockInOut']);
        Route::get('/category/list', [StockController::class, 'categeoryList']);
        Route::get('/unit/list', [StockController::class, 'unitList']);
        Route::get('/supplier/list', [StockController::class, 'supplierList']);
        Route::post('/stock/create', [StockController::class, 'createMaterialStock']);
        Route::get('/stock/view/{id}', [StockController::class, 'getMaterialStock']);
        Route::put('/stock/update/{id}', [StockController::class, 'updateMaterialStock']);
        Route::delete('/stock/delete/{id}', [StockController::class, 'deleteMaterialStock']);
        Route::get('/{id}/assignments', [StockController::class, 'getStudentAssignments']);
    });



    // Asset Inventory Routes
    Route::prefix('assets')->group(function () {
        Route::get('/list', [AssetController::class, 'listAssets']);
        Route::post('/create', [AssetController::class, 'createAsset']);
        Route::get('/view/{id}', [AssetController::class, 'getAsset']);
        Route::put('/update/{id}', [AssetController::class, 'updateAsset']);
        Route::delete('/delete/{id}', [AssetController::class, 'deleteAsset']);
        Route::put('/status/{id}', [AssetController::class, 'updateAssetStatus']);
        Route::get('/categories', [AssetController::class, 'getCategories']);
        Route::get('/dashboard-stats', [AssetController::class, 'getDashboardStats']);

        Route::get('/maintenance-history/{id}', [AssetController::class, 'getMaintenanceHistoryById']);


        // Rooms
        Route::get('/rooms/list', [RoomController::class, 'RoomList']);

        Route::post('/assign/{id}', [AssetController::class, 'assignAsset']);
        Route::post('/unassign/{id}', [AssetController::class, 'unassignAsset']);
        Route::get('/departments/list', [AssetController::class, 'departmentList']);
        Route::get('/staff/list/{departmentId}', [AssetController::class, 'staffListByDepartment']);

    });

    Route::get('/invoice/{invoiceNo}/download', [InvoiceController::class, 'downloadInvoice'])
        ->where('invoiceNo', '.*');
    Route::get('/invoice/{invoiceNo}', [InvoiceController::class, 'getInvoice'])
        ->where('invoiceNo', '.*');

    Route::get('/invoice/{invoiceNo}/view', [InvoiceController::class, 'viewInvoice'])
        ->where('invoiceNo', '.*');


    Route::prefix('dashboard')->group(function () {
        Route::get('/overview', [DashboardController::class, 'dashboardOverView']);
        Route::get('/marketing', [DashboardController::class, 'dashboardMarketing']);
        Route::get('/academic', [DashboardController::class, 'dashboardAcademic']);
        Route::get('/placement', [DashboardController::class, 'dashboardPlacement']);
        Route::get('/teams', [DashboardController::class, 'dashboardTeams']);
    });

    //tickets
    Route::prefix('tickets')->group(function () {
        Route::get('/list', [TicketController::class, 'listTickets']);
        Route::get('/stats', [TicketController::class, 'getTicketStats']);
        Route::post('/create', [TicketController::class, 'createTicket']);
        Route::put('/{id}/status', [TicketController::class, 'updateTicketStatus']);
        Route::post('/{id}/assign', [TicketController::class, 'assignTo']);
        Route::put('/{id}', [TicketController::class, 'updateTicket']);
        Route::get('/{id}/ticket-logs', [TicketController::class, 'getTicketsByAsset']);
    });

    Route::prefix('tasks')->group(function () {
        
         Route::get('/paginated', [TaskController::class, 'getTaskList']);
         Route::get('/list', [TaskController::class, 'getTaskListSingle']);
         Route::get('/kanban', [TaskController::class, 'getKanbanTasks']);
        Route::get('/kanban-column', [TaskController::class, 'getKanbanColumnTasks']);
        Route::get('/stats', [TaskController::class, 'getTaskStats']);
        Route::get('/stats/marketing', [TaskController::class, 'getTaskMarketingStats']);
        Route::post('/create', [TaskController::class, 'createTask']);
        Route::post('/onboard-task/create', [TaskController::class, 'createOnboardTask']);
        Route::get('/list-by-department/{departmentId}', [TaskController::class, 'getTaskChecklistsByDepartment']);
        Route::get('/{id}/detail', [TaskController::class, 'getTaskDetail']);
        Route::put('/{id}/status', [TaskController::class, 'updateTaskStatus']);
        Route::put('/{id}/verify', [TaskController::class, 'verifyTask']);
        Route::post('/{id}/stop-recurring', [TaskController::class, 'stopRecurring']);
        Route::put('/{id}', [TaskController::class, 'updateTask']);
        Route::get('/{task}/documents', [TaskController::class, 'getTaskDocuments']);
        Route::delete('/documents/{document}', [TaskController::class, 'deleteDocument']);
        Route::delete('/{id}', [TaskController::class, 'deleteTask']);
        Route::get('/departments-with-staff', [TaskController::class, 'getDepartmentsWithStaff']);
        Route::get('/events', [TaskController::class, 'getTaskMarketingEvents']);
        Route::post('/create-bulk', [TaskController::class, 'createBulkTask']);
        



    });

    Route::prefix('student-tickets')->group(function () {
        Route::get('/list', [StudentTicketController::class, 'ticketList']);
        Route::get('/details/{id}', [StudentTicketController::class, 'ticketDetails']);
        Route::put('/status/{id}', [StudentTicketController::class, 'updateTicketStatus']);
        Route::post('/assign/{id}', [StudentTicketController::class, 'assignStaff']);
        Route::get('/staff-by-department', [StudentTicketController::class, 'getStaffByDepartment']);
        Route::get('/departments', [StudentTicketController::class, 'getDepartments']);
        Route::get('/statistics', [StudentTicketController::class, 'getStatistics']);
        Route::get('/categories', [StudentTicketController::class, 'getCategories']);
    });

    //mobile apps

    // student
    Route::prefix('students')->group(function () {
        Route::get('/profile', [StudentAppController::class, 'profile']);
        Route::post('/term_update', [StudentAppController::class, 'termUpdate']);
        Route::post('/logout', [StudentAppController::class, 'logout']);
        Route::get('/get_batch', [StudentAppController::class, 'getBatch']);
        Route::get('/attendace', [StudentAppController::class, 'getAttendace']);
        Route::get('/payments', [StudentAppController::class, 'getPayments']);
        Route::post('/batch_details', [StudentAppController::class, 'getBatchDetails']);
        Route::post('/batch_view', [StudentAppController::class, 'getStudentSessionId']);
        Route::post('/feedback_fetch', [StudentAppController::class, 'getStudentFeedBackFetch']);
        Route::post('/feedback_save', [StudentAppController::class, 'studentFeedBackSave']);
        Route::get('/placement_list', [StudentAppController::class, 'placementList']);
        Route::get('/placement_saved_list', [StudentAppController::class, 'placementSavedList']);
        Route::get('/placement_view/{id}', [StudentAppController::class, 'placementView']);
        Route::post('/job_save', [StudentAppController::class, 'jobSave']);
        Route::get('/placed_students', [StudentAppController::class, 'getPlacedStudents']);
        Route::post('/assignment_list', [StudentAppController::class, 'assignmentList']);
        Route::post('/assignment_submit/{id}', [StudentAppController::class, 'assignmentSubmit']);

        Route::get('/dashboard', [StudentAppController::class, 'dashboard']);
        Route::get('/notification_list', [StudentAppController::class, 'notificationList']);
        Route::post('/notification_read', [StudentAppController::class, 'notificationRead']);
        Route::post('/notification_clear', [StudentAppController::class, 'notificationClear']);

        Route::get('/categories', [StudentAppController::class, 'getCategories']);
        Route::post('/raise', [StudentAppController::class, 'raiseTicket']);
        Route::get('/ticket_list', [StudentAppController::class, 'ticketList']);
        Route::post('/{id}/close', [StudentAppController::class, 'closeTicket']);

        Route::post( '/save-fcm-token', [StudentAppController::class,'saveFcmToken']);
        Route::post('profile_update', [StudentAppController::class, 'profileUpdate']);
        Route::get('/general_details', [GeneralSettingsController::class, 'showMobile']);


    });





    // staff
    Route::prefix('staffs')->group(function () {
        Route::get('/profile', [StaffAppController::class, 'profile']);
        Route::post('profile_update', [StaffAppController::class, 'profileUpdate']);
        Route::post('/term_update', [StaffAppController::class, 'termUpdate']);
        Route::post('/logout', [StaffAppController::class, 'logout']);
        Route::post('/check_in', [StaffAppController::class, 'staffCheckIn']);
        Route::post('/check_out', [StaffAppController::class, 'staffCheckOut']);

        // sales
        Route::post('/add_calllog', [StaffAppController::class, 'addCallLogLead']);
        Route::get('/contact_types', [StaffAppController::class, 'contactTypesList']);
        Route::post('/call_log_list', [StaffAppController::class, 'listCallLogLead']);
        Route::post('/list_lead', [StaffAppController::class, 'listLead']);
        Route::post('/add_lead', [StaffAppController::class, 'addLead']);
        Route::post('/add_lead_log', [StaffAppController::class, 'addLeadLog']);
        Route::put('/status/{id}', [StaffAppController::class, 'updateLeadStatus']);
        Route::put('/sub-status/{id}', [StaffAppController::class, 'updateSubStatus']);
        Route::get('/lead_source', [StaffAppController::class, 'leadSourceList']);
        Route::get('/view_lead/{id}', [StaffAppController::class, 'viewLead']);
        Route::post('/update_lead', [StaffAppController::class, 'updateLead']);
        Route::get('/lead_list', [StaffAppController::class, 'getLeads']);
        Route::post('/list_reminders', [StaffAppController::class, 'listReminders']);
        Route::post('/add_reminders', [StaffAppController::class, 'addReminder']);
        Route::get('/course', [StaffAppController::class, 'Courselist']);
        Route::get('/batch/{courseId}', [StaffAppController::class, 'listByCourse']);
        Route::post('/convert_to_student', [StaffAppController::class, 'convertToStudent']);
        Route::post('/username_check', [StaffAppController::class, 'usernameCheckStudent']);
        Route::get('/dashboard/sales', [StaffAppController::class, 'dashboardsales']);
        Route::get('/dashboard/common', [StaffAppController::class, 'dashboardCommon']);

        //faculty
        Route::post('/get_staff_batches', [StaffAppController::class, 'getStaffbatches']);
        Route::post('/get_staff_session', [StaffAppController::class, 'getStaffbatcheId']);
        Route::post('/chapter', [StaffAppController::class, 'getStaffSessionId']);
        Route::get('/today_schedules', [StaffAppController::class, 'getStaffTodaySchedules']);
        Route::post('/attendace_list', [StaffAppController::class, 'studentAttendaceList']);
        Route::post('/student_attendance', [StaffAppController::class, 'studentAttendance']);
        Route::get('/dashboard/production', [StaffAppController::class, 'dashboardProduction']);
        Route::post('/ticket_create', [StaffAppController::class, 'createTicket']);
        Route::post('/ticket_list', [StaffAppController::class, 'listTickets']);
        Route::post('/ticket_resolved', [StaffAppController::class, 'ticketsResolved']);
        Route::get('/asset_list', [StaffAppController::class, 'assetList']);

        Route::post('/assignment_list', [StaffAppController::class, 'assignmentList']);
        Route::post('/assignment_create', [StaffAppController::class, 'createAssignment']);
        Route::post('/assignment_verify', [StaffAppController::class, 'assignmentVerify']);

        Route::get('/notification_list', [StaffAppController::class, 'notificationList']);
        Route::post('/notification_read', [StaffAppController::class, 'notificationRead']);
        Route::post('/notification_clear', [StaffAppController::class, 'notificationClear']);

        Route::post( '/save-fcm-token', [StaffAppController::class,'saveFcmToken']);


        Route::post('/task_list', [StaffAppController::class, 'getMobileTasks']);
        Route::post('/task_start/{id}', [StaffAppController::class, 'startTask']);
        Route::post('/task_start_onboard/{id}', [StaffAppController::class, 'startOnboardTask']);
        Route::post('/task_submit/{id}', [StaffAppController::class, 'completeTask']);

        Route::get('/general_details', [GeneralSettingsController::class, 'showMobile']);

    });

});
