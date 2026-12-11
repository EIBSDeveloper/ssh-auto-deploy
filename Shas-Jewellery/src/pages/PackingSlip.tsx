import { useEffect, useRef } from "react";
import logo from "../assets/images/shas-Logo.png";

function PackingSlip() {
    const printRef = useRef(null);

    useEffect(() => {
        window.print();
    }, []);

    return (
        <>
            <div ref={printRef}>
                <div className="max-w-4xl mx-auto px-6 py-6 text-sm text-black">
                    <div className="grid grid-cols-2 gap-40 mt-8">
                        <div>
                            <img src={logo} alt="SHAS Logo" className="h-20" />
                        </div>
                        <div className="text-left">
                            <p className="font-bold">To:</p>
                            <p>Indhu Rani</p>
                            <p>Sp Flowers</p>
                            <p>Nilakottai 624208</p>
                            <p>Tamil Nadu</p>
                            <p>6366666038</p>
                            <p>6379458941</p>
                        </div>
                    </div>
                    <div className="mt-10">
                        <h1 className="text-2xl font-bold">PACKING SLIP</h1>
                    </div>
                    <div className="grid grid-cols-2 gap-40">
                        <div>
                            <p className="font-bold mb-2">From:</p>
                            <p>Shas Jewellery</p>
                            <p>
                                26/B, 1st floor, chairman Muthuramaiyar
                                road, (CMR ROAD),
                            </p>
                            <p>Munichalai- Madurai- 625009</p>
                            <p>
                                Landmark- Delhi Rajasthan transport
                                office
                            </p>
                            <p className="mt-6">
                                Mob: 7338960563 , 8754360563
                            </p>
                        </div>
                        <div>
                            <div className="grid grid-cols-2 gap-y-2">
                                <p>Order Number:</p>
                                <p>29257</p>
                                <p>Order Date:</p>
                                <p>June 24, 2026</p>
                                <p>Shipping Method:</p>
                                <p>Free shipping</p>
                            </div>
                        </div>
                    </div>
                    <style>
                        {`
                            @media print {
                                .shas-invoice-table thead tr,
                                .shas-invoice-table tfoot tr {
                                background-color: #000 !important;
                                }
                            }
                        `}
                    </style>
                    <div className="mt-2 mb-64">
                        <table className="shas-invoice-table w-full text-[12px] sm:text-[13px]">
                            <thead>
                                <tr>
                                    <th className="bg-black text-white text-left p-2">
                                        Product
                                    </th>
                                    <th className="bg-black text-white text-left p-2 w-32">
                                        Quantity
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="p-2">
                                        Lords Utsav
                                    </td>
                                    <td className="p-2">1</td>
                                </tr>
                                <tr>
                                    <td
                                        colSpan={2}
                                        className="p-2 text-xs"
                                    >
                                        <span className="font-bold">
                                            Chain Type:
                                        </span>{" "}
                                        Back Chain (+₹ 50.00)
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div className="flex flex-col justify-center items-center border-t">
                        <p>Its now being processed…It will be delivered to your doorstep within 3-8 working days.</p>
                        <p>nside Tamilnadu – 3-5 days</p>
                        <p>All over India – 4-8 days</p>
                        <p>Full unboxing video is mandatory for any damage claims.</p>
                        <p>Happy shopping</p>
                    </div>
                </div>
            </div>
        </>
    );
}

export default PackingSlip;
