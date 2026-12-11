export type LedgerEntry = {
    id: string;
    date: string;
    channel: 'instagram' | 'web' | 'whatsapp';
    type: 'Restock' | 'Sale';
    memo: string;
    customer?: string;
    qty: number;
};
type OrderStatus = "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
export type Channel = "instagram" | "web" | "whatsapp";
type Order = {
    id: string;
    orderNo: string;
    customerName: string;
    channel: "instagram" | "web" | "whatsapp";
    quantity: number;
    amount: number;
    status: OrderStatus;
    date: string;
};
export type SalesOrder = {
    id: string;
    date: string;
    customer: string;
    amount: number;
    channel: string;
    qty: number;
    status: string;
};
export type Product = {
    id: string;
    name: string;
    image: string;
    sku: string;
    category: string;
    price: number;
    totalStock: number;
    stock: {
        instagram: number;
        web: number;
        whatsapp: number;
    };
    ledger: {
        id: string;
        refNo: string;
        date: string;
        channel: Channel;
        type: string;
        title: string;
        beforeStock: number;
        afterStock: number;
        description: string;
        units: number;
        performedBy: string;
    }[];
    orders: any[];
    breakdown: { label: string; value: number; color: string }[]; // e.g. IG: 6, Web: 6, WA: 6
    channels: ('instagram' | 'web' | 'whatsapp')[];
    status: 'Active' | 'Inactive';
    stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
    productType?: string;
    variant?: 'single' | 'variable';
    variants?: ProductVariant[];
};

export type ProductVariant = {
    id: string;
    color: string;
    sku: string;
    price: number;
    salePrice?: number;
    stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
    status: 'Active' | 'Inactive';
    image?: string;
    stock: { instagram: number; web: number; whatsapp: number };
};

export function createLedgerFromOrders(orders: any[], currentStock: number) {
    if (!orders || !Array.isArray(orders) || orders.length === 0) {
        return [];
    }

    // Sort orders descending by date (newest first)
    const sortedOrders = [...orders].sort(
        (a, b) => new Date(b.date || b.created_at || 0).getTime() - new Date(a.date || a.created_at || 0).getTime()
    );

    let runningStock = Number(currentStock) || 0;

    return sortedOrders.map((o: any, idx: number) => {
        const isCancelled = o.status === 'Cancelled' || o.status === 'Refunded';
        const qty = Number(o.qty || o.quantity || 1);
        const units = isCancelled ? qty : -qty;
        
        const afterStock = runningStock;
        const beforeStock = runningStock - units;

        // update runningStock for next (older) item
        runningStock = beforeStock;

        const isWeb = (o.channel || 'web').toLowerCase() === 'web';
        const channelName = isWeb ? 'Website' : (o.channel || 'Web');
        const customer = o.customerName || o.customer_name || 'Guest Customer';
        const customerPhone = o.customerPhone || o.customer_phone || '';
        const orderNo = o.orderNo || o.order_no || `#${o.id || idx + 1}`;

        return {
            id: `ledger-ord-${o.id || idx}`,
            refNo: orderNo,
            date: o.date || o.created_at || new Date().toISOString(),
            channel: (isWeb ? 'web' : (o.channel || 'web').toLowerCase()) as 'instagram' | 'web' | 'whatsapp',
            type: (isCancelled ? 'return' : 'sale') as 'return' | 'sale',
            title: isCancelled ? `${channelName} Order Cancelled` : `${channelName} Order Sale`,
            description: isCancelled
                ? `Order ${orderNo} cancelled by ${customer}. Stock returned (+${qty}).`
                : `${channelName} stock reduced by ${qty} unit(s) for order ${orderNo} (${customer})`,
            units: units,
            beforeStock: Math.max(0, beforeStock),
            afterStock: Math.max(0, afterStock),
            performedBy: isWeb ? 'Website API (WooCommerce)' : 'CRM System',
            customerName: customer,
            customerPhone: customerPhone,
        };
    });
}