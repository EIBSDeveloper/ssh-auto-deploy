{{-- resources/views/invoices/payment-receipt.blade.php --}}

<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice #{{ $invoice['invoice_no'] }}</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 12px;
            margin: 0;
            padding: 0;
            color: #333;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            border: 1px solid #ddd;
            border-radius: 8px;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #D82942;
            padding-bottom: 15px;
            margin-bottom: 20px;
        }
        .logo {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .logo img {
            width: 50px;
            height: 50px;
        }
        .logo h2 {
            color: #D82942;
            font-size: 28px;
            margin: 0;
        }
        .invoice-title {
            color: #D82942;
            font-size: 28px;
            font-weight: bold;
        }
        .info-section {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            padding: 10px 0;
        }
        .info-box {
            flex: 1;
        }
        .info-box h6 {
            font-size: 14px;
            margin: 0 0 5px 0;
        }
        .info-row {
            display: flex;
            align-items: center;
            gap: 10px;
            margin: 3px 0;
        }
        .divider {
            border-top: 1px solid #ddd;
            margin: 15px 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        table thead th {
            background-color: #D82942;
            color: white;
            padding: 10px;
            text-align: left;
            font-size: 13px;
        }
        table tbody td {
            padding: 10px;
            border-bottom: 1px solid #eee;
            font-size: 13px;
        }
        .amount-section {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            margin: 20px 0;
        }
        .amount-in-words {
            flex: 2;
        }
        .total-amount {
            text-align: right;
        }
        .total-amount span {
            color: #D82942;
            font-size: 20px;
            font-weight: bold;
        }
        .terms {
            font-size: 10px;
            color: #666;
            margin-top: 20px;
            padding-top: 15px;
            border-top: 1px solid #ddd;
        }
        .terms p {
            margin: 5px 0;
            line-height: 1.4;
        }
        .signatures {
            margin-top: 20px;
            padding-top: 15px;
            border-top: 1px solid #ddd;
            display: flex;
            justify-content: space-between;
            font-size: 12px;
        }
        .text-center {
            text-align: center;
        }
        .font-bold {
            font-weight: bold;
        }
        .text-danger {
            color: #D82942;
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <div class="logo">
                <h2>Tesra</h2>
            </div>
            <div class="invoice-title">INVOICE</div>
        </div>

        <!-- Student & Invoice Info -->
        <div class="info-section">
            <div class="info-box">
                <h6 class="font-bold">{{ $invoice['student']['name'] }} ({{ $invoice['student']['id'] }})</h6>
                <div class="info-row">
                    <span>📞 {{ $invoice['student']['mobile'] }}</span>
                    <span>✉️ {{ $invoice['student']['email'] }}</span>
                </div>
                <span>{{ $invoice['student']['address'] }}</span>
            </div>
            <div class="info-box">
                <span><strong>Invoice ID:</strong> {{ $invoice['invoice_no'] }}</span><br>
                <span><strong>Date:</strong> {{ date('d-M-Y', strtotime($invoice['date'])) }}</span>
            </div>
        </div>

        <div class="divider"></div>

        <!-- Company Info -->
        <div class="info-section">
            <div class="info-box">
                <h6 class="font-bold">{{ $invoice['company']['name'] }}</h6>
                <div class="info-row">
                    <span>📞 {{ $invoice['company']['mobile'] }}</span>
                    <span>✉️ {{ $invoice['company']['email'] }}</span>
                </div>
                <span>{{ $invoice['company']['address'] }}</span>
            </div>
            <div class="info-box">
                <span><strong>GSTIN:</strong> {{ $invoice['company']['gstin'] }}</span><br>
                <span><strong>PAN:</strong> {{ $invoice['company']['pan'] }}</span>
            </div>
        </div>

        <div class="divider"></div>

        <!-- Course Details -->
        @if($invoice['course'])
        <div class="info-section">
            <div class="info-box">
                <span><strong>Course Title:</strong> {{ $invoice['course']['title'] }}</span><br>
                <span><strong>Course Code:</strong> {{ $invoice['course']['code'] }}</span><br>
                <span><strong>Course Duration:</strong> {{ $invoice['course']['duration'] }}</span><br>
                <span><strong>Tech Support Centre:</strong> {{ $invoice['course']['center'] }}</span>
            </div>
        </div>
        @endif

        <!-- Payment Table -->
        <table>
            <thead>
                <tr>
                    <th>Type</th>
                    <th style="text-align: center;">HSN/SAC</th>
                    <th style="text-align: center;">Price</th>
                    <th style="text-align: center;">CGST</th>
                    <th style="text-align: center;">SGST</th>
                    <th style="text-align: center;">Amount</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>{{ $invoice['payment']['type'] }}</td>
                    <td style="text-align: center;">{{ $invoice['payment']['hsn'] }}</td>
                    <td style="text-align: center;">₹ {{ number_format($invoice['payment']['price'], 2) }}</td>
                    <td style="text-align: center;">₹ {{ number_format($invoice['payment']['cgst'], 2) }}</td>
                    <td style="text-align: center;">₹ {{ number_format($invoice['payment']['sgst'], 2) }}</td>
                    <td style="text-align: center;" class="font-bold">₹ {{ number_format($invoice['payment']['amount'], 2) }}</td>
                </tr>
            </tbody>
        </table>

        <!-- Amount in Words -->
        <div class="amount-section">
            <div class="amount-in-words">
                <span><strong>Received Rs (in Words):</strong> {{ $invoice['payment']['amount_in_words'] }}</span><br>
                <span><strong>Mode of Payment:</strong> {{ ucfirst($invoice['payment']['method']) }}</span>
            </div>
            <div class="total-amount">
                <span>Total: ₹ {{ number_format($invoice['payment']['amount'], 2) }}</span>
            </div>
        </div>

        <!-- Terms & Conditions -->
        <div class="terms">
            <h6 class="text-center font-bold">Terms of Service Offered</h6>
            <p>1. Payment made through cheque is subject to realization. In case the cheque is returned / dishonoured for any reason, handling charges of Rs. 500/- along with the charges by the bank for return of the cheque will be collected from student by the centre.</p>
            <p>2. The student should strictly adhere to the batch / schedule timings specified by the centre. All breaks must be pre-approved in writing and not exceeding 2 months continuously</p>
            <p>5. This receipt should be kept safe for future reference to be produced at the time of collecting the course completion certificate.</p>
            <p>8. Fee once paid cannot be refunded, However the fee could be transferred for another course at CADD Centre, within 3 days from the date of payment.</p>
        </div>

        <!-- Signatures -->
        <div class="signatures">
            <div>
                <div class="font-bold">Signature of the Student</div>
                <div>{{ $invoice['student']['name'] }}</div>
            </div>
            <div>
                <div class="font-bold">Signature of the Staff</div>
                <div>{{ $invoice['course']['staff_name'] ?? 'Staff' }}</div>
            </div>
        </div>
    </div>
</body>
</html>
