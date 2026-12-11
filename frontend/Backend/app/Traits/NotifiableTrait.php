<?php

namespace App\Traits;

use App\Models\Notifications;
use App\Models\Student;
use App\Models\Staff;
use Carbon\Carbon;
use Kreait\Firebase\Factory;
use Kreait\Firebase\Messaging\CloudMessage;
use Kreait\Firebase\Messaging\Notification;
use Illuminate\Support\Facades\Log;

trait NotifiableTrait
{
    /**
     * Send notification to mobile/student/staff
     *
     * @param int $branch_id
     * @param int $customer_id
     * @param string $content
     * @param string $app
     * @param int|null $created_by
     */




    public function sendNotification(
        $branch_id,
        $customer_id,
        $app,
        $type,
        $content,
        $created_by = null
    )
    {
        // Get customer details
        if($app == 'Student App'){
            $customer = Student::where('branch_id', $branch_id)
            ->where('status', 0)
            ->where('id', $customer_id)
            ->first();
        }else{
            $customer = Staff::where('branch_ids', $branch_id)
            ->where('status', 0)
            ->where('id', $customer_id)
            ->first();

        }

        if (!$customer) {
            return false;
        }

        // Save notification in DB
        $notification = new Notifications();
        $notification->branch_id = $branch_id;
        $notification->customer_id = $customer_id;
        $notification->app = $app;
        $notification->type = $type;
        $notification->notification_content = $content;
        $notification->notification_date = Carbon::now('Asia/Kolkata');
        $notification->created_by = $created_by ?? 0;
        $notification->updated_by = $created_by ?? 0;
        $notification->save();

        // Send FCM Push Notification
        try {

            if (!empty($customer->fcm_token)) {

                // Decide credential file based on app
                $credentialFile = match ($app) {
                    'Student App' => 'student_credentials.json',
                    'Staff App'   => 'staff_credentials.json',
                    default        => 'staff_credentials.json',
                };

                $firebase = (new Factory)
                    ->withServiceAccount(
                        public_path("firebase/{$credentialFile}")
                    );

                $messaging = $firebase->createMessaging();

                $message = CloudMessage::withTarget(
                    'token',
                    $customer->fcm_token
                )
                ->withNotification(
                    Notification::create(
                        $app,
                        $content
                    )
                )
                ->withData([
                    'type' => 'notification',
                    'customer_id' => (string) $customer_id
                ]);

                $messaging->send($message);

                Log::info('FCM sent successfully to customer: ' . $customer_id);
            }

        } catch (\Exception $e) {

            Log::error('FCM Error: ' . $e->getMessage());
        }

        return true;
    }
}
