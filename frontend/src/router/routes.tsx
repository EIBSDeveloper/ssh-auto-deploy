import { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

const Dashboard = lazy(() => import('../pages/dashboard/Dashboard'));
const ERROR404 = lazy(() => import('../pages/Pages/Error404'));
const ERROR500 = lazy(() => import('../pages/Pages/Error500'));
const ERROR503 = lazy(() => import('../pages/Pages/Error503'));
const Maintenence = lazy(() => import('../pages/Pages/Maintenence'));
const Login = lazy(() => import('../pages/Authentication/Login'));
const UserRole = lazy(() => import('../pages/manage_staff/UserRole'));
import GeneralSettings from '../pages/settings/GeneralSettings';
import ManageStaff from '../pages/manage_staff/ManageStaff';
import ManageAttendance from '../pages/manage_staff/ManageAttendance';
import MonthlyAttendance from '../pages/manage_staff/MonthlyAttendance';
import ManagePayroll from '../pages/manage_staff/ManagePayroll';
import ManagePerformance from '../pages/manage_staff/ManagePerformance';
import StaffPerformance from '../pages/manage_staff/StaffPerformance';
import ManageBranch from '../pages/manage_branch/ManageBranch';
import ManageMarketing from '../pages/lead_marketing/manage_marketing/ManageMarketing';
import MarketingTask from '../pages/lead_marketing/manage_marketing/MarketingTask';
import MarketingCalendar from '../pages/lead_marketing/manage_marketing/MarketingCalendar';
import ManagePlacement from '../pages/placement/ManagePlacement';
import ManageAlumni from '../pages/placement/ManageAlumni';
import ManagePlacedStudent from '../pages/placement/ManagePlacedStudent';
import ManageLead from '../pages/lead_marketing/manage_lead/ManageLead';
import LeadView from '../pages/lead_marketing/manage_lead/LeadView';
import Reminder from '../pages/lead_marketing/manage_reminder/Reminder';
import CallLog from '../pages/lead_marketing/manage_call/CallLog';
import CourseList from '../pages/manage_course/CourseList';
import ManageSchedule from '../pages/manage_schedule/ManageSchedule';
import ScheduleView from '../pages/manage_schedule/ScheduleView';
import ManageStudent from '../pages/manage_student/ManageStudent';
import StudentView from '../pages/manage_student/StudentView';
import StudentTicketManagement from '../pages/manage_student/StudentTicketManagement';
import StudentAttendance from '../pages/student_attendance/StudentAttendance';
import FreeSlotList from '../pages/staff_slot/FreeSlotList';
import ViewCourse from '../pages/manage_course/ViewCourse';
import StockInOut from '../pages/manage_inventory/StockInOut';
import ManageTickets from '../pages/manage_inventory/ManageTickets';
import ManageTask from '../pages/manage_inventory/ManageTask';
import VerifiedTask from '../pages/manage_inventory/VerifiedTask';
import StockInventory from '../pages/manage_inventory/StockInventory';
import AssetInventory from '../pages/manage_inventory/AssetInventory';
import ManageExpenses from '../pages/Accounts/expense/ManageExpenses';
import PaymentList from '../pages/Accounts/fees_payment/PaymentList';
import PaymentReceipt from '../pages/Accounts/fees_payment/PaymentReceipt';
import Department from '../pages/settings/Department';
import Materials from '../pages/settings/Materials';
import CourseCategory from '../pages/settings/CourseCategory';
import LeadSource from '../pages/settings/LeadSource';
import ContactType from '../pages/settings/ContactType';
import OnboardTaskChecklist from '../pages/settings/OnboardTaskChecklist';
import EventType from '../pages/settings/EventType';
import ExpenseCategory from '../pages/settings/ExpenseCategory';
import LeadStatus from '../pages/settings/LeadStatus';
import Unit from '../pages/settings/Unit';
import Supplier from '../pages/settings/Supplier';
import Room from '../pages/settings/Room';
import PaymentMode from '../pages/settings/PaymentMode';
import ShiftTime from '../pages/settings/ShiftTime';
import ManageTaskList from '../pages/manage_inventory/Task';


const routes = [
    // Public routes
    {
        path: '/',
        element: <Login />,
        layout: 'blank',
    },
    {
        path: '/pages/error404',
        element: <ERROR404 />,
        layout: 'blank',
    },
    {
        path: '/pages/error500',
        element: <ERROR500 />,
        layout: 'blank',
    },
    {
        path: '/pages/error503',
        element: <ERROR503 />,
        layout: 'blank',
    },
    {
        path: '/pages/maintenence',
        element: <Maintenence />,
        layout: 'blank',
    },
    // Protected routes (require authentication)
    {
        path: '/',
        element: <ProtectedRoute><Dashboard /></ProtectedRoute>,
    },
    {
        path: '/dashboard',
        element: <ProtectedRoute requiredPermission="dashboard.view"><Dashboard /></ProtectedRoute>,
    },
    {
        path: '/manage_branch',
        element: <ProtectedRoute requiredPermission="branch.view"><ManageBranch/></ProtectedRoute>,
    },

    {
        path: '/manage_marketing',
        element: <ProtectedRoute requiredPermission="marketing.view"><ManageMarketing/></ProtectedRoute>,
    },
    {
        path: '/manage_marketing_calendar',
        element: <ProtectedRoute requiredPermission="marketing.view"><MarketingCalendar/></ProtectedRoute>,
    },
    {
        path: '/manage_marketing_task',
        element: <ProtectedRoute requiredPermission="marketing.view"><MarketingTask/></ProtectedRoute>,
    },
    {
        path: '/manage_leads',
        element: <ProtectedRoute requiredPermission="leads.view"><ManageLead/></ProtectedRoute>,
    },
    {
        path: '/lead_view/:id',
        element: <ProtectedRoute requiredPermission="leads.view"><LeadView/></ProtectedRoute>,
    },
    {
        path: '/manage_remainder',
        element: <ProtectedRoute requiredPermission="reminders.view"><Reminder/></ProtectedRoute>,
    },
    {
        path: '/manage_call_log',
        element: <ProtectedRoute requiredPermission="call_logs.view"><CallLog/></ProtectedRoute>,
    },
    {
        path: '/manage_courses',
        element: <ProtectedRoute requiredPermission="courses.view"><CourseList/></ProtectedRoute>,
    },
    {
        path: '/view_course_details/:id',
        element: <ProtectedRoute requiredPermission="courses.view"><ViewCourse/></ProtectedRoute>,
    },
     {
        path: '/manage_schedule',
        element: <ProtectedRoute requiredPermission="schedule.view"><ManageSchedule/></ProtectedRoute>,
    },
     {
        path: '/schedule_view/:id',
        element: <ProtectedRoute requiredPermission="schedule.view"><ScheduleView/></ProtectedRoute>,
    },
     {
        path: '/daily_task',
        element: <ProtectedRoute requiredPermission="task.view"><ManageTaskList/></ProtectedRoute>
    },
    {
        path: '/attendance',
        element: <ProtectedRoute requiredPermission="attendance.view"><StudentAttendance/></ProtectedRoute>
    },
    {
        path: '/free_slot',
        element: <ProtectedRoute requiredPermission="freeslot.view"><FreeSlotList/></ProtectedRoute>
    },
    {
        path: '/student_tickets',
         element: <ProtectedRoute requiredPermission="studenttickets.view"><StudentTicketManagement /></ProtectedRoute>
    },
    {
        path: '/manage_students',
        element: <ProtectedRoute requiredPermission="students.view"><ManageStudent/></ProtectedRoute>,
    },
    {
        path: '/student_view/:id',
         element: <ProtectedRoute requiredPermission="students.view"><StudentView/></ProtectedRoute>
    },
    {
        path: '/fees_payments',
        element: <ProtectedRoute requiredPermission="fees_payments.view"><PaymentList/></ProtectedRoute>
    },
    {
        path: '/payment_receipt',
        element: <ProtectedRoute requiredPermission="fees_payments.view"><PaymentReceipt/></ProtectedRoute>
    },
    {
        path: '/manage_expenses',
        element: <ProtectedRoute requiredPermission="expenses.view"><ManageExpenses/></ProtectedRoute>
    },
    {
        path: '/manage_inventory',
        element: <ProtectedRoute requiredPermission="inventory.view"><StockInventory/></ProtectedRoute>
    },
    {
        path: '/manage_inventory_asset',
        element: <ProtectedRoute requiredPermission="inventory.view"><AssetInventory/></ProtectedRoute>
    },
   {
        path: '/manage_stock_in_out',
        element: <ProtectedRoute requiredPermission="inventory.view"><StockInOut/></ProtectedRoute>
    },
    {
        path: '/manage_task',
        element: <ProtectedRoute requiredPermission="task.view"><ManageTask/></ProtectedRoute>
    },
    {
        path: '/manage_verified_task',
        element: <ProtectedRoute requiredPermission="verify_task.view"><VerifiedTask /></ProtectedRoute>
    },
    {
        path: '/manage_tickets',
        element: <ProtectedRoute requiredPermission="tickets.view"><ManageTickets/></ProtectedRoute>
    },
    {
        path: '/manage_staff',
        element: <ProtectedRoute requiredPermission="staff.view"><ManageStaff /></ProtectedRoute>,
    },
    {
        path: '/manage_attendance',
        element: <ProtectedRoute requiredPermission="staff_attendance.view"><ManageAttendance /></ProtectedRoute>,
    },
     {
        path: '/manage_payroll',
        element: <ProtectedRoute requiredPermission="staff.view"><ManagePayroll /></ProtectedRoute>,
    },
    {
        path: '/manage_performance',
        element: <ProtectedRoute requiredPermission="staff.view"><ManagePerformance /></ProtectedRoute>,
    },
    {
        path: '/staff_performance_list',
        element: <ProtectedRoute requiredPermission="staff.view"><StaffPerformance /></ProtectedRoute>,
    },
    {
        path: '/manage_monthly_attendance',
        element: <ProtectedRoute requiredPermission="staff.view"><MonthlyAttendance /></ProtectedRoute>,
    },
    {
        path: '/manage_user_role',
        element: <ProtectedRoute requiredPermission="staff.view"><UserRole /></ProtectedRoute>,
    },
    {
        path: '/manage_placements',
        element: <ProtectedRoute requiredPermission="placements.view"><ManagePlacement /></ProtectedRoute>,
    },
     {
        path: '/manage_alumni',
        element: <ProtectedRoute requiredPermission="placements.view"><ManageAlumni /></ProtectedRoute>,
    },
     {
        path: '/manage_placed_student',
        element: <ProtectedRoute requiredPermission="placements.view"><ManagePlacedStudent /></ProtectedRoute>,
    },

    {
        path: '/general_settings',
        element: <ProtectedRoute requiredPermission="general.view"><GeneralSettings /></ProtectedRoute>,
    },
     {
        path: '/department_settings',
        element: <ProtectedRoute requiredPermission="department.view"><Department /></ProtectedRoute>,
    },
    {
        path: '/materials',
        element: <ProtectedRoute requiredPermission="materials.view"><Materials /></ProtectedRoute>,
    },
    {
        path: '/course_category',
        element: <ProtectedRoute requiredPermission="courseCategory.view"><CourseCategory /></ProtectedRoute>,
    },
     {
        path: '/contact_type',
        element: <ProtectedRoute requiredPermission="contacttype.view"><ContactType /></ProtectedRoute>,
    },
    {
        path: '/lead_source_settings',
        element: <ProtectedRoute requiredPermission="leadSource.view"><LeadSource /></ProtectedRoute>,
    },
    {
        path: 'event_type_settings',
        element: <ProtectedRoute requiredPermission="eventType.view"><EventType /></ProtectedRoute>,
    },
    {
        path: 'expens_category_settings',
        element: <ProtectedRoute requiredPermission="expensCategory.view"><ExpenseCategory /></ProtectedRoute>,
    },
    {
        path: '/lead_status_settings',
        element: <ProtectedRoute requiredPermission="leadStatus.view"><LeadStatus /></ProtectedRoute>,
    },
    {
        path: '/unit',
        element: <ProtectedRoute requiredPermission="unit.view"><Unit /></ProtectedRoute>,
    },
    {
        path: '/course_duration',
        element: <ProtectedRoute requiredPermission="staff.view"><LeadStatus /></ProtectedRoute>,
    },
    {
        path: '/onboard_task_checklist',
        element: <ProtectedRoute requiredPermission="task_checklist.view"><OnboardTaskChecklist /></ProtectedRoute>
    },
    {
        path: '/supplier',
        element: <ProtectedRoute requiredPermission="supplier.view"><Supplier /></ProtectedRoute>,
    },
    {
        path: '/payment_mode',
        element: <ProtectedRoute requiredPermission="paymentmode.view"><PaymentMode /></ProtectedRoute>,
    },
    {
        path: '/room',
        element: <ProtectedRoute requiredPermission="room.view"><Room /></ProtectedRoute>,
    },
    {
        path: '/shift_time',
        element: <ProtectedRoute requiredPermission="shift_time.view"><ShiftTime/></ProtectedRoute>
    },
    // Redirect any unknown routes to 404
    {
        path: '*',
        element: <Navigate to="/pages/error404" replace />,
    }
];

export { routes };
