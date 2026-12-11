export interface InvoiceOrder {
    invoiceNumber: string;
    invoiceDate: string;
    orderNumber: string;
    orderDate: string;
    paymentMethod: string;
    to: {
        name: string;
        address: string;
        city: string;
        state: string;
        email: string;
        phones: string[];
    };
    from: {
        name: string;
        address: string;
        landmark: string;
        phones: string[];
    };
    items: {
        product: string;
        qty: number;
        price: number;
    }[];
    shipping: string;
}

export const MOCK_INVOICES: Record<string, InvoiceOrder> = {
    "WT-29224": {
        invoiceNumber: "1151",
        invoiceDate: "June 21, 2026",
        orderNumber: "29224",
        orderDate: "June 21, 2026",
        paymentMethod: "Credit Card/Debit Card/NetBanking",
        to: {
            name: "Archana N",
            address: "No 9 25b tulasi street poonga nagar",
            city: "Thiruvallur 602001",
            state: "Tamil Nadu",
            email: "archanabooshan@gmail.com",
            phones: ["6385592709", "7397700876"],
        },
        from: {
            name: "Shas Jewellery",
            address: "26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD), Munichalai- Madurai- 625009",
            landmark: "Landmark- Delhi Rajasthan transport office",
            phones: ["7338960563", "8754360563"],
        },
        items: [
            { product: "Queen Necklace - Red", qty: 2, price: 1398 },
            { product: "Ruby Elixir", qty: 1, price: 599 },
        ],
        shipping: "Free shipping",
    },
    "WT-9168": {
        invoiceNumber: "1140",
        invoiceDate: "May 25, 2026",
        orderNumber: "28901",
        orderDate: "May 25, 2026",
        paymentMethod: "Credit Card/Debit Card/NetBanking",
        to: {
            name: "Sneha Mehta",
            address: "Flat 5B, Skyline Towers, Prabhadevi",
            city: "Mumbai 400025",
            state: "Maharashtra",
            email: "sneha.mehta@gmail.com",
            phones: ["+91 98200 12345"],
        },
        from: {
            name: "Shas Jewellery",
            address: "26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD), Munichalai- Madurai- 625009",
            landmark: "Landmark- Delhi Rajasthan transport office",
            phones: ["7338960563", "8754360563"],
        },
        items: [
            { product: "22K Gold Bangle Set", qty: 1, price: 42500 },
        ],
        shipping: "Free shipping",
    },
    "WT-1002": {
        invoiceNumber: "1142",
        invoiceDate: "May 25, 2026",
        orderNumber: "28905",
        orderDate: "May 25, 2026",
        paymentMethod: "Credit Card/Debit Card/NetBanking",
        to: {
            name: "Samir Joshi",
            address: "Flat 12, Block B, Green Park",
            city: "New Delhi 110016",
            state: "Delhi",
            email: "samir.joshi@outlook.com",
            phones: ["+91 88791 23450"],
        },
        from: {
            name: "Shas Jewellery",
            address: "26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD), Munichalai- Madurai- 625009",
            landmark: "Landmark- Delhi Rajasthan transport office",
            phones: ["7338960563", "8754360563"],
        },
        items: [
            { product: "Kundan Choker Necklace", qty: 1, price: 18500 },
        ],
        shipping: "Free shipping",
    },
};

export function formatINR(amount: number) {
    return `₹${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}