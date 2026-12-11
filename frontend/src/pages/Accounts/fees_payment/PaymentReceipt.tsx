// components/PaymentReceipt.tsx

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import logo from '../../../assets/images/auth/fav_icon.png';
import IconPhone from "../../../components/Icon/IconPhone";
import IconMail from "../../../components/Icon/IconMail";
import api from '../../../api/axios';
import { toast } from "react-toastify";

export const numberToWords = (num: number) => {
    if (num === 0) return "Zero Rupees Only";

    const a = [
        "",
        "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
        "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
    ];

    const b = [
        "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
    ];

    const toWords = (n: number): string => {
        if (n < 20) return a[n];
        if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? " " + a[n % 10] : "");
        if (n < 1000) return a[Math.floor(n / 100)] + " Hundred " + (n % 100 ? toWords(n % 100) : "");
        if (n < 100000) return toWords(Math.floor(n / 1000)) + " Thousand " + toWords(n % 1000);
        if (n < 10000000) return toWords(Math.floor(n / 100000)) + " Lakh " + toWords(n % 100000);
        return toWords(Math.floor(n / 10000000)) + " Crore " + toWords(n % 10000000);
    };

    return toWords(num).trim() + " Rupees Only";
};

const PaymentReceipt = () => {
    const [searchParams] = useSearchParams();
    const invoiceNo = searchParams.get('invoice_no');
    const [receipt, setReceipt] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (invoiceNo) {
            fetchInvoiceData(invoiceNo);
        }
    }, [invoiceNo]);

    const fetchInvoiceData = async (invoiceNo: string) => {
        try {
            const response = await api.get(`/invoice/${invoiceNo}`);
            if (response.data.status) {
                setReceipt(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching invoice:', error);
            toast.error('Failed to load invoice');
        } finally {
            setLoading(false);
        }
    };

    // Fix: Proper useReactToPrint with correct types
    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Invoice_${receipt?.invoice_no || 'receipt'}`,
        onAfterPrint: () => {
            toast.success('Print completed!');
        },
        onPrintError: (error) => {
            console.error('Print error:', error);
            toast.error('Failed to print. Please try again.');
        },
        pageStyle: `
            @page {
                margin: 0 !important;
                padding: 0 !important;
                size: auto !important;
            }
            @media print {
                body {
                    margin: 0 !important;
                    padding: 0 !important;
                    background: white !important;
                    height: auto !important;
                    min-height: auto !important;
                }
                .no-print {
                    display: none !important;
                }
                .print-area {
                    box-shadow: none !important;
                    border: none !important;
                    margin: 0 auto !important;
                    padding: 20px !important;
                    max-width: 100% !important;
                    border-radius: 0 !important;
                    page-break-after: avoid !important;
                    page-break-inside: avoid !important;
                    height: auto !important;
                    min-height: auto !important;
                }
                .print-area * {
                    page-break-after: avoid !important;
                    page-break-inside: avoid !important;
                }
                table {
                    page-break-inside: avoid !important;
                }
                thead {
                    display: table-header-group !important;
                }
                tbody {
                    display: table-row-group !important;
                }
                html {
                    margin: 0 !important;
                    padding: 0 !important;
                    height: auto !important;
                    min-height: auto !important;
                }
                @page {
                    margin: 0 !important;
                    size: auto !important;
                }
            }
        `,
    });

    const handleDownloadPDF = async () => {
        if (!printRef.current) return;

        setDownloading(true);

        try {
            // Show loading toast
            const loadingToast = toast.loading('Generating PDF...');

            // Wait for any pending renders
            await new Promise(resolve => setTimeout(resolve, 100));

            const element = printRef.current;

            // Capture the element as canvas with high quality
            const canvas = await html2canvas(element, {
                scale: 2, // Higher quality
                useCORS: true, // Handle images
                logging: false,
                backgroundColor: '#ffffff',
                windowWidth: element.scrollWidth,
                windowHeight: element.scrollHeight,
                onclone: (clonedDoc) => {
                    // Ensure all images are loaded
                    const images = clonedDoc.querySelectorAll('img');
                    return Promise.all(
                        Array.from(images).map((img) => {
                            if (img.complete) return Promise.resolve();
                            return new Promise((resolve) => {
                                img.onload = resolve;
                                img.onerror = resolve;
                            });
                        })
                    );
                }
            });

            // Get image data
            const imgData = canvas.toDataURL('image/png');

            // Create PDF with proper page size
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'px',
                format: [canvas.width, canvas.height]
            });

            // Add image to PDF
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);

            // Download PDF
            pdf.save(`Invoice_${receipt.invoice_no || 'receipt'}.pdf`);

            toast.dismiss(loadingToast);
            toast.success('PDF downloaded successfully!');

        } catch (error) {
            console.error('Error generating PDF:', error);
            toast.error('Failed to generate PDF. Please try again.');
        } finally {
            setDownloading(false);
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, '0');
        const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        const month = monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!receipt) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <h2 className="text-xl font-bold text-gray-600">No Data Found</h2>
                    <p className="text-gray-500 mt-2">The requested invoice could not be found.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-100 min-h-screen py-2">
            {/* Action Buttons */}
            <div className="max-w-3xl mx-auto mb-4 flex justify-end gap-3 no-print">
                <button
                    onClick={handlePrint}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    disabled={downloading}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Print
                </button>
                <button
                    onClick={handleDownloadPDF}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                    disabled={downloading}
                >
                    {downloading ? (
                        <>
                            <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Generating...
                        </>
                    ) : (
                        <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Download PDF
                        </>
                    )}
                </button>
            </div>

            {/* Invoice Content - This is what gets captured for PDF and Print */}
            <div
                ref={printRef}
                className="max-w-3xl mx-auto bg-white print-area rounded-lg shadow-lg p-8"
                style={{ width: '100%', maxWidth: '800px' }}
            >
                <div className="flex justify-between items-center border-b pb-4 mb-6">
                    <div className="flex justify-start items-center gap-3">
                        <img src={logo} alt="Tesra Logo" className="w-14 h-14" crossOrigin="anonymous"/>
                        <h2 className="text-3xl text-primary font-bold mt-2">Tesra</h2>
                    </div>
                    <h2 className="text-3xl text-primary font-bold">INVOICE</h2>
                </div>

                <div className="mb-2 flex justify-between gap-3">
                    <div>
                        <h6 className="font-bold text-base">{receipt.student.name} ({receipt.student.id})</h6>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '16px', lineHeight: 1 }}>📞</span>
                                {receipt.student.mobile}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '16px', lineHeight: 1 }}>✉️</span>
                                {receipt.student.email}
                            </span>
                        </div>
                        <span>{receipt.student.address}</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <span><b>Invoice ID:</b> {receipt.invoice_no}</span>
                        <span><b>Date:</b> {receipt.date && formatDate(receipt.date)}</span>
                    </div>
                </div>

                <hr className="my-2" />

                <div className="my-2 flex justify-between gap-3">
                    <div>
                        <h6 className="font-bold text-base">{receipt.company.name}</h6>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '16px', lineHeight: 1 }}>📞</span>
                                {receipt.company.mobile}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '16px', lineHeight: 1 }}>✉️</span>
                                {receipt.company.email}
                            </span>
                        </div>
                        <span>{receipt.company.address}</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <span><b>GSTIN:</b> {receipt.company.gstin}</span>
                        <span><b>PAN:</b> {receipt.company.pan}</span>
                    </div>
                </div>

                <hr className="my-2" />

                {receipt.course && (
                    <div className="my-2 flex justify-between gap-3">
                        <div className="flex flex-col gap-0">
                            <span><b>Course Title:</b> {receipt.course.title}</span>
                            <span><b>Course Code:</b> {receipt.course.code}</span>
                            <span><b>Course Duration:</b> {receipt.course.duration}</span>
                            <span><b>Tech Support Centre:</b> {receipt.course.center}</span>
                        </div>
                    </div>
                )}

                <div className="my-2">
                    <table className="w-full border border-gray-200 text-sm mb-2">
                        <thead className="text-white">
                            <tr>
                                <th className="p-2 bg-[#D82942] text-left w-2/5">Type</th>
                                <th className="p-2 bg-[#D82942] text-center w-1/6">HSN/SAC</th>
                                <th className="p-2 bg-[#D82942] text-center w-1/6">Price</th>
                                <th className="p-2 bg-[#D82942] text-center w-1/12">CGST</th>
                                <th className="p-2 bg-[#D82942] text-center w-1/12">SGST</th>
                                <th className="p-2 bg-[#D82942] text-center w-1/6">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="border-t">
                                <td className="p-2">{receipt.payment.type}</td>
                                <td className="p-2 text-center">{receipt.payment.hsn}</td>
                                <td className="p-2 text-center">₹ {receipt.payment.price?.toLocaleString()}</td>
                                <td className="p-2 text-center">₹ {receipt.payment.cgst?.toLocaleString()}</td>
                                <td className="p-2 text-center">₹ {receipt.payment.sgst?.toLocaleString()}</td>
                                <td className="p-2 text-center font-semibold">₹ {receipt.payment.amount?.toLocaleString()}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="flex justify-between items-end gap-4 my-2">
                    <div className="flex flex-col gap-0">
                        <label className="flex items-center justify-start gap-2">
                            <span>Received Rs (in Words)</span>
                            <span>:</span>
                            <span className="font-semibold">{numberToWords(receipt.payment.amount)}</span>
                        </label>
                        <label className="flex items-center justify-start gap-2">
                            <span>Mode of Payment</span>
                            <span>:</span>
                            <span className="font-semibold">{receipt.payment.method}</span>
                        </label>
                    </div>
                    <label className="flex items-center justify-start gap-2">
                        <span>Total</span>
                        <span>:</span>
                        <span className="text-xl text-danger font-bold">₹ {receipt.payment.amount?.toLocaleString()}</span>
                    </label>
                </div>

                <hr className="my-2" />

                <div className="text-xs">
                    <label className="text-xl text-black text-center font-semibold block mb-2">
                        TERMS & CONDITIONS
                    </label>

                    <div className="space-y-2">
                        <div>
                            <h4 className="font-semibold text-sm">Fee & Refund Policy</h4>
                            <p>• All fees paid are strictly non-refundable and non-transferable under any circumstances.</p>
                            <p>• Cancellation or discontinuation by the student will not entitle any refund.</p>
                        </div>

                        <div>
                            <h4 className="font-semibold text-sm">Course & Attendance</h4>
                            <p>• Student must maintain a minimum attendance (e.g., 80%) to qualify for certification.</p>
                            <p>• TESRA reserves the right to reschedule batches or trainers.</p>
                        </div>

                        <div>
                            <h4 className="font-semibold text-sm">Payment Obligations</h4>
                            <p>• Student agrees to pay the full course fee as committed, irrespective of attendance or course completion.</p>
                            <p>• Delay in payment may lead to suspension of classes and/or certification.</p>
                        </div>

                        <div>
                            <h4 className="font-semibold text-sm">Certification Policy</h4>
                            <p>• Certificates will be issued only after <b>Completion of course, Submission of projects & Full fee payment.</b></p>
                        </div>

                        <div>
                            <h4 className="font-semibold text-sm">Media & Branding Rights</h4>
                            <p>• TESRA has the right to use student work, photographs, and videos for marketing and promotional purposes.</p>
                        </div>

                        <div>
                            <h4 className="font-semibold text-sm">Legal Jurisdiction</h4>
                            <p>• Any disputes shall be subject to the jurisdiction of the courts in Madurai only.</p>
                        </div>

                        <div>
                            <h4 className="font-semibold text-sm">Code of Conduct</h4>
                            <p>• Misconduct may lead to termination of the course without any refund.</p>
                        </div>
                    </div>
                </div>

                <div className="mt-1 text-xs">
                    <label className="text-sm text-black text-center font-semibold block mb-4">
                        <i>I agree to all the terms and conditions mentioned above and confirm enrollment voluntarily.</i>
                    </label>
                    <div className="flex justify-between gap-4">
                        <div className="flex flex-col">
                            <span className="text-sm text-dark font-bold">Signature of the Student</span>
                            <span className="text-sm text-black">{receipt.student.name}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm text-dark font-bold">Signature of the Staff</span>
                            <span className="text-sm text-black">{receipt.course?.staff_name || 'Management'}</span>
                        </div>
                    </div>
                </div>
            </div>

            <style>
                {`
                    @media print {
                        .no-print {
                            display: none !important;
                        }

                        body {
                            background: white !important;
                            margin: 0 !important;
                            padding: 0 !important;
                        }

                        .print-area {
                            box-shadow: none !important;
                            border: none !important;
                            margin: 0 !important;
                            padding: 20px !important;
                            max-width: 100% !important;
                            border-radius: 0 !important;
                        }

                        /* Prevent extra blank pages */
                        .print-area {
                            page-break-after: avoid !important;
                            page-break-inside: avoid !important;
                        }

                        /* Ensure content doesn't overflow */
                        .print-area * {
                            page-break-after: avoid !important;
                            page-break-inside: avoid !important;
                        }

                        /* Fix for table breaking */
                        table {
                            page-break-inside: avoid !important;
                        }

                        thead {
                            display: table-header-group !important;
                        }

                        tbody {
                            display: table-row-group !important;
                        }

                        /* Remove any extra margins/padding */
                        html, body {
                            margin: 0 !important;
                            padding: 0 !important;
                            height: auto !important;
                            min-height: auto !important;
                        }

                        /* Force single page */
                        @page {
                            margin: 0 !important;
                            size: auto !important;
                        }

                        /* Hide scrollbars */
                        ::-webkit-scrollbar {
                            display: none !important;
                        }
                    }
                `}
            </style>
        </div>
    );
};

export default PaymentReceipt;
