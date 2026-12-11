<?php

namespace App\Http\Controllers\API\Accounts;

use App\Http\Controllers\Controller;
use App\Models\FeeManagement;
use App\Models\Student;
use App\Models\Training;
use App\Models\Transaction;
use App\Models\PaymentMode;
use App\Models\Branch;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class InvoiceController extends Controller


{
    /**
     * Get invoice details for view
     */
    public function getInvoice(Request $request, $invoiceNo)
    {
        try {
            $transaction = Transaction::with(['student', 'branch', 'mode'])
                ->where('invoice_no', $invoiceNo)
                ->first();

            if (!$transaction) {
                return response()->json([
                    'status' => false,
                    'message' => 'Invoice not found'
                ], 404);
            }

            $invoiceData = $this->prepareInvoiceData($transaction);

            return response()->json([
                'status' => true,
                'data' => $invoiceData
            ], 200);

        } catch (\Exception $e) {
            Log::error('Invoice fetch error: ' . $e->getMessage(), [
                'invoice_no' => $invoiceNo,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch invoice: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Generate and download PDF invoice
     */
    public function downloadInvoice(Request $request, $invoiceNo)
    {
        try {
            $transaction = Transaction::with(['student', 'branch', 'mode'])
                ->where('invoice_no', $invoiceNo)
                ->first();

            if (!$transaction) {
                return response()->json([
                    'status' => false,
                    'message' => 'Invoice not found'
                ], 404);
            }

            // Prepare data for PDF
            $invoiceData = $this->prepareInvoiceData($transaction);

            // Generate PDF
            $pdf = PDF::loadView('invoices.payment-receipt', ['invoice' => $invoiceData]);
            $pdf->setPaper('A4', 'portrait');

            // Generate filename
            $filename = 'invoice_' . str_replace('/', '_', $invoiceNo) . '_' . date('Y-m-d') . '.pdf';

            // Return PDF for download
            return $pdf->download($filename);

        } catch (\Exception $e) {
            Log::error('PDF generation error: ' . $e->getMessage(), [
                'invoice_no' => $invoiceNo,
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => false,
                'message' => 'Failed to generate PDF: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * View invoice in browser (HTML format)
     */
    public function viewInvoice(Request $request, $invoiceNo)
    {
        try {
            $transaction = Transaction::with(['student', 'branch', 'mode'])
                ->where('invoice_no', $invoiceNo)
                ->first();

            if (!$transaction) {
                return response()->json([
                    'status' => false,
                    'message' => 'Invoice not found'
                ], 404);
            }

            // Prepare data for view
            $invoiceData = $this->prepareInvoiceData($transaction);

            return view('invoices.payment-receipt', ['invoice' => $invoiceData]);

        } catch (\Exception $e) {
            Log::error('View invoice error: ' . $e->getMessage());

            return response()->json([
                'status' => false,
                'message' => 'Failed to view invoice: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Prepare invoice data
     */
    private function prepareInvoiceData($transaction)
    {
        $student = $transaction->student;
        $branch = $transaction->branch;
        $paymentMode = $transaction->mode ? $transaction->mode->name : 'Cash';

        $totalAmount = (float)($transaction->credit ?? $transaction->total ?? 0);
        $baseAmount = round($totalAmount / 1.18, 2);
        $cgstAmount = round(($totalAmount - $baseAmount) / 2, 2);
        $sgstAmount = round(($totalAmount - $baseAmount) / 2, 2);

        $company = [
            'name' => $branch->branch_name ?? 'CADD Centre Training Services Private Limited',
            'mobile' => $branch->contact_number ?? $branch->phone ?? '7824008579',
            'email' => $branch->email ?? $branch->branch_email ?? 'info@caddcentre.com',
            'address' => $branch->address ?? $branch->branch_address ?? 'Anna Nagar, Madurai',
            'gstin' => $branch->gst_number ?? $branch->gst_number ?? '33AABCC1473B1ZD',
            'pan' => $branch->pan ?? $branch->pan_number ?? 'AABCC1473B'
        ];

        // Get course details
        $course = null;
        if ($student) {
            $training = Training::where('student_id', $student->id)
                ->with('course')
                ->latest()
                ->first();

            if ($training && $training->course) {
                $course = [
                    'title' => $training->course->course_name ?? 'N/A',
                    'code' => $training->course->course_code ?? 'N/A',
                    'duration' => $training->course->duration ?? 'N/A',
                    'center' => $branch->branch_name ?? 'Dreamzone, Anna Nagar',
                    'staff_name' => $training->staff_name ?? 'Staff'
                ];
            }
        }

        // Convert amount to words
        $amountInWords = $this->numberToWords($totalAmount);

        return [
            'invoice_no' => $transaction->invoice_no,
            'date' => $transaction->transaction_date ? $transaction->transaction_date->format('Y-m-d') : date('Y-m-d'),
            'student' => [
                'id' => $student->std_id ?? 'N/A',
                'name' => $student->student_name ?? $student->name ?? 'N/A',
                'mobile' => $student->student_mobile ?? $student->mobile ?? 'N/A',
                'email' => $student->student_email ?? $student->email ?? 'N/A',
                'address' => $student->address ?? $student->student_address ?? 'N/A'
            ],
            'company' => $company,
            'course' => $course,
            'payment' => [
                'type' => $transaction->remarks ?? 'Technical Training Fee',
                'hsn' => '999293',
                'price' => $baseAmount,
                'cgst' => $cgstAmount,
                'sgst' => $sgstAmount,
                'amount' => $totalAmount,
                'method' => $paymentMode,
                'amount_in_words' => $amountInWords
            ]
        ];
    }

    /**
     * Convert number to words
     */
    private function numberToWords($num)
    {
        if ($num == 0) return "Zero Rupees Only";

        $ones = [
            "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
            "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
        ];

        $tens = [
            "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
        ];

        $convertToWords = function ($n) use ($ones, $tens, &$convertToWords) {
            if ($n < 20) return $ones[$n];
            if ($n < 100) return $tens[floor($n / 10)] . ($n % 10 ? " " . $ones[$n % 10] : "");
            if ($n < 1000) return $ones[floor($n / 100)] . " Hundred " . ($n % 100 ? $convertToWords($n % 100) : "");
            if ($n < 100000) return $convertToWords(floor($n / 1000)) . " Thousand " . $convertToWords($n % 1000);
            if ($n < 10000000) return $convertToWords(floor($n / 100000)) . " Lakh " . $convertToWords($n % 100000);
            return $convertToWords(floor($n / 10000000)) . " Crore " . $convertToWords($n % 10000000);
        };

        return trim($convertToWords($num)) . " Rupees Only";
    }
}
