<?php

namespace App\Http\Controllers\API\Authentications;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Models\Lead;
use Illuminate\Support\Facades\Log;

class WebhookController extends Controller
{
    public function website_lead(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'   => 'required|string|max:255',
            'mobile' => 'required|string|max:20',
            'email'  => 'nullable|email|max:255',
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'status'  => 422,
                'message' => 'Validation failed',
                'errors'  => $validator->errors(),
            ], 422);
        }
 
        try {
 
            // Check whether mobile number already exists
            $existingLead = Lead::where('lead_mobile', $request->input('mobile'))->first();
 
            if ($existingLead) {
                return response()->json([
                    'status'  => 200,
                    'message' => 'Lead already exists. Skipped.',
                    'lead_id' => $existingLead->id,
                ], 200);
            }
 
            // Create new lead
            $lead = Lead::create([
                'lead_name'      => $request->input('name'),
                'lead_source_id' => $request->input('lead_source_id'),
                'lead_mobile'    => $request->input('mobile'),
                'lead_email'     => $request->input('email'),
                'lead_value'     => 0,
                'lead_priority'  => 1,
                'assign_to'      => null,
                'course_ids'     => null,
                'branch_id'      => 1,
                'created_by'     => 0,
                'updated_by'     => 0,
            ]);
 
            return response()->json([
                'status'  => 200,
                'message' => 'Lead Created Successfully',
                'lead_id' => $lead->id,
            ], 200);
 
        } catch (\Throwable $e) {
 
            Log::error('Website Lead Creation Failed', [
                'message' => $e->getMessage(),
                'file'    => $e->getFile(),
                'line'    => $e->getLine(),
            ]);
 
            return response()->json([
                'status'  => 500,
                'message' => 'Unable to create lead',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }


    // add_action('wpcf7_mail_sent', 'send_lead_to_laravel');

    // function send_lead_to_laravel($contact_form)
    // {
    //     $submission = WPCF7_Submission::get_instance();

    //     if (!$submission) {
    //         return;
    //     }

    //     $data = $submission->get_posted_data();

    //     $name = isset($data['name']) ? sanitize_text_field($data['name']) : '';
    //     $mobile = isset($data['mobile']) ? sanitize_text_field($data['mobile']) : '';
    //     $email = isset($data['email']) ? sanitize_email($data['email']) : '';
    //     $course = isset($data['course']) ? sanitize_text_field($data['course']) : '';
    //     $message = isset($data['message']) ? sanitize_textarea_field($data['message']) : '';

    //     $response = wp_remote_post(
    //         'https://slategray-crane-249382.hostingersite.com/api/website-lead',
    //         [
    //             'timeout' => 15,
    //             'headers' => [
    //                 'Content-Type' => 'application/json',
    //                 'Accept' => 'application/json',
    //             ],
    //             'body' => wp_json_encode([
    //                 'name' => $name,
    //                 'mobile' => $mobile,
    //                 'email' => $email,
    //                 'course' => $course,
    //                 'message' => $message,
    //             ]),
    //         ]
    //     );

    //     if (is_wp_error($response)) {

    //         error_log(
    //             'Laravel Lead API Error: ' .
    //             $response->get_error_message()
    //         );

    //         return;
    //     }

    //     error_log(
    //         'Laravel Lead API Response: ' .
    //         wp_remote_retrieve_body($response)
    //     );
    // }
}
