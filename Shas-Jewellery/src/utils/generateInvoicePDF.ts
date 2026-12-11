import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logoUrl from "../assets/images/shas-Logo.png";
import { formatINR } from "../data/invoiceData";
import { orderApi } from "../api/orderApi";

export async function generateInvoicePDF(orderId: string) {
  let dbOrder;
  try {
    const res = await orderApi.getOrderByNo(orderId);
    if (res.success && res.data) {
      dbOrder = res.data;
    } else {
      console.error("Order not found or API failed");
      return;
    }
  } catch (err) {
    console.error("Failed to fetch order", err);
    return;
  }

  let parsedItems: any[] = [];
  if (dbOrder.items) {
    if (typeof dbOrder.items === "string") {
      try {
        parsedItems = JSON.parse(dbOrder.items);
      } catch {
        parsedItems = [];
      }
    } else if (Array.isArray(dbOrder.items)) {
      parsedItems = dbOrder.items;
    }
  }

  let itemsList: {
    product: string;
    chainType?: string;
    addons?: string;
    qty: number;
    price: number;
  }[] = [];

  if (parsedItems && parsedItems.length > 0) {
    itemsList = parsedItems.map((item: any) => {
      let chainTypeStr = item.chain_type || (item.addons && Array.isArray(item.addons) ? item.addons.find((a: any) => a.name?.toLowerCase().includes("chain"))?.name : undefined);
      if (chainTypeStr && item.chain_qty && item.chain_qty > 1) {
        chainTypeStr += ` × ${item.chain_qty}`;
      }

      let addonNames = "";
      if (item.addons && Array.isArray(item.addons)) {
        const nonChainAddons = item.addons.filter((a: any) => !a.name?.toLowerCase().includes("chain"));
        if (nonChainAddons.length > 0) {
          addonNames = nonChainAddons.map((a: any) => a.name).join(", ");
        }
      }

      return {
        product: item.product_name || item.name || item.product || "Jewellery Item",
        chainType: chainTypeStr,
        addons: addonNames || undefined,
        qty: Number(item.qty) || 1,
        price: Number(item.total) || (Number(item.price) * (Number(item.qty) || 1)) || 0,
      };
    });
  } else {
    itemsList = [
      {
        product: dbOrder.product?.name || dbOrder.product_name || `Product #${dbOrder.product_id || ''}`,
        qty: dbOrder.qty || 1,
        price: Number(dbOrder.amount) || 0,
      }
    ];
  }

  const subtotal = itemsList.reduce((sum, item) => sum + item.price, 0);
  const shippingFee = Number(dbOrder.shipping_fee) || 0;
  const discount = Number(dbOrder.discount) || 0;
  const grandTotal = Number(dbOrder.amount) || Math.max(0, subtotal + shippingFee - discount);
  const deliveryMode = dbOrder.delivery_mode || (shippingFee > 0 ? "speed" : "normal");
  const shippingLabel = deliveryMode === "speed" ? `Speed Post (${formatINR(shippingFee)})` : "Free (Normal Post)";

  const order = {
    invoiceNumber: "INV-" + dbOrder.id,
    invoiceDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    orderNumber: dbOrder.order_no,
    orderDate: new Date(dbOrder.created_at || new Date()).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    paymentMethod: dbOrder.payment_status === "Paid" ? "Online Payment" : (dbOrder.payment_status || "Online Payment"),
    to: {
      name: dbOrder.customer_name || "Unknown Customer",
      address: dbOrder.shipping_address || "",
      city: "",
      state: "",
      email: (dbOrder.customer_email && !["n/a", "null", "undefined", "no email provided"].includes(dbOrder.customer_email.trim().toLowerCase())) ? dbOrder.customer_email.trim() : "",
      phones: dbOrder.customer_phone ? dbOrder.customer_phone.split(/[,/]/).map((p: string) => p.trim()).filter(Boolean) : [],
    },
    from: {
      name: "Shas Jewellery",
      address: "26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD), Munichalai- Madurai- 625009",
      landmark: "Landmark- Delhi Rajasthan transport office",
      phones: ["7338960563", "8754360563"],
    },
    items: itemsList,
    shipping: shippingLabel,
    discount,
    subtotal,
    grandTotal,
  };

  // Build HTML string directly — exactly matching original design
  const html = `
    <div style="width:794px;background:white;font-family:sans-serif;padding:32px;position:relative;min-height:1123px;box-sizing:border-box;">

      <!-- Header -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;">
        <!-- Left: Logo + From -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div>
            <img
                src="${logoUrl}"
                style="height:80px;object-fit:contain;"
            />
          </div>
          <div>
            <h1 style="font-size:28px;font-weight:900;color:#111827;letter-spacing:0.05em;margin:0 0 8px;">INVOICE</h1>
            <div style="font-size:10px;font-weight:700;color:#111827;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px;">From:</div>
            <div style="font-size:12px;color:#374151;line-height:1.6;">
              <div style="font-weight:600;">${order.from.name}</div>
              <div>${order.from.address}</div>
              <div>${order.from.landmark}</div>
              <div style="margin-top:4px;">Mob: ${order.from.phones.join(" , ")}</div>
            </div>
          </div>
        </div>

        <!-- Right: To + Meta -->
        <div style="display:flex;flex-direction:column;gap:16px;font-size:12px;color:#374151;min-width:280px;">
          <div style="margin-bottom:16px;">
            <div style="font-size:10px;font-weight:700;color:#111827;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px;">To:</div>
            <div style="font-weight:600;">${order.to.name}</div>
            ${order.to.address ? `<div>${order.to.address}</div>` : ""}
            ${order.to.city ? `<div>${order.to.city}</div>` : ""}
            ${order.to.state ? `<div>${order.to.state}</div>` : ""}
            ${order.to.email ? `<div style="color:#2563eb;">${order.to.email}</div>` : ""}
            ${order.to.phones.map((p: string) => `<div>${p}</div>`).join("")}
          </div>
          <div style="line-height:1.8;">
            ${[
      ["Invoice Number:", order.invoiceNumber],
      ["Invoice Date:", order.invoiceDate],
      ["Order Number:", order.orderNumber],
      ["Order Date:", order.orderDate],
      ["Payment Method:", order.paymentMethod],
    ]
      .map(
        ([label, value]) => `
              <div style="display:flex;gap:16px;">
                <span style="color:#111827;white-space:nowrap;">${label}</span>
                <span style="font-weight:500;color:#111827;">${value}</span>
              </div>`
      )
      .join("")}
          </div>
        </div>
      </div>

      <!-- Items table (Product, Quantity, Price) -->
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
        <thead>
            <tr style="background:#000000;color:white;">
                <th style="background:#000000;color:white;text-align:left;padding:10px 16px;font-weight:600;">Product</th>
                <th style="background:#000000;color:white;text-align:center;padding:10px 16px;font-weight:600;">Quantity</th>
                <th style="background:#000000;color:white;text-align:right;padding:10px 16px;font-weight:600;">Price</th>
            </tr>
        </thead>
        <tbody>
          ${order.items
      .map(
        (item) => `
            <tr style="border-bottom:1px solid #f3f4f6;">
              <td style="padding:12px 16px;color:#1f2937;">
                <div style="font-weight:600;">${item.product}</div>
                ${item.chainType ? `<div style="font-size:11px;color:#92400e;font-weight:600;margin-top:2px;">Chain: ${item.chainType}</div>` : ""}
                ${item.addons ? `<div style="font-size:11px;color:#4b5563;margin-top:2px;">Add-ons: ${item.addons}</div>` : ""}
              </td>
              <td style="padding:12px 16px;text-align:center;color:#374151;">${item.qty}</td>
              <td style="padding:12px 16px;text-align:right;color:#1f2937;font-weight:600;">${formatINR(item.price)}</td>
            </tr>`
      )
      .join("")}
        </tbody>
      </table>

      <!-- Summary -->
      <div style="display:flex;justify-content:flex-end;padding:0 32px 16px;border-bottom:1px solid #f3f4f6;">
        <div style="width:280px;font-size:13px;">
          ${[
      ["Subtotal", formatINR(order.subtotal)],
      ["Shipping", order.shipping],
      ...(order.discount > 0 ? [["Discount", `-${formatINR(order.discount)}`]] : []),
      ["Total", formatINR(order.grandTotal)],
      ["Payment method", order.paymentMethod],
    ]
      .map(
        ([label, value]) => `
            <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f3f4f6;color:#4b5563;">
              <span style="${label === 'Total' ? 'font-weight:700;color:#111827;' : ''}">${label}</span>
              <span style="font-weight:${label === 'Total' ? '700' : '500'};color:${label === 'Discount' ? '#dc2626' : '#1f2937'};max-width:150px;text-align:right;">${value}</span>
            </div>`
      )
      .join("")}
        </div>
      </div>

      <!-- Footer (Original Structure) -->
      <div style="position:absolute;bottom:0;left:0;right:0;padding:20px 32px;background:#f9fafb;text-align:center;font-size:12px;color:#4b5563;line-height:2;">
          <p style="margin:0;">Its now being processed…It will be delivered to your doorstep within 3-8 working days.</p>
          <p style="margin:0;">Inside Tamilnadu – 3-5 days</p>
          <p style="margin:0;">All over India – 4-8 days</p>
          <p style="margin:0;">Full unboxing video is mandatory for any damage claims.</p>
          <p style="margin:4px 0 0;font-weight:600;color:#374151;">Happy shopping 🛍️</p>
      </div>
    </div>
  `;

  // Mount into a hidden container
  const container = document.createElement("div");
  container.style.cssText =
    "position:fixed;left:-9999px;top:0;width:794px;background:white;z-index:-1;pointer-events:none;";
  container.innerHTML = html;
  document.body.appendChild(container);


  // Wait for the logo image to load
  const img = container.querySelector("img");
  if (img) {
    await new Promise<void>((resolve) => {
      if (img.complete) {
        resolve();
      } else {
        img.onload = () => resolve();
        img.onerror = () => resolve(); // proceed even if image fails
      }
    });
  }

  // Small extra delay for layout paint
  await new Promise((r) => setTimeout(r, 100));

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      onclone: (clonedDoc) => {
        const style = clonedDoc.createElement("style");
        style.innerHTML = `* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }`;
        clonedDoc.head.appendChild(style);
      },
    });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Invoice-${orderId}.pdf`);
  } finally {
    document.body.removeChild(container);
  }
}

export async function generateBulkInvoicesPDF(
  ordersOrIds: (string | any)[],
  onProgress?: (current: number, total: number) => void
) {
  if (!ordersOrIds || ordersOrIds.length === 0) return;

  const pdf = new jsPDF("p", "mm", "a4");
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const totalCount = ordersOrIds.length;
  let pagesAdded = 0;

  for (let i = 0; i < totalCount; i++) {
    const item = ordersOrIds[i];
    let dbOrder: any = null;

    if (typeof item === "string" || typeof item === "number") {
      try {
        const res = await orderApi.getOrderById(String(item)).catch(() => null);
        if (res?.success && res.data) {
          dbOrder = res.data;
        } else {
          const resNo = await orderApi.getOrderByNo(String(item)).catch(() => null);
          if (resNo?.success && resNo.data) {
            dbOrder = resNo.data;
          }
        }
      } catch (e) {
        console.error("Failed to fetch order for bulk invoice:", e);
      }
    } else if (item && typeof item === "object") {
      if (item.items && item.order_no) {
        dbOrder = item;
      } else if (item.id || item.rawId || item.dbId) {
        const fetchId = item.id || item.rawId || item.dbId;
        const res = await orderApi.getOrderById(String(fetchId)).catch(() => null);
        dbOrder = res?.data || item;
      } else {
        dbOrder = item;
      }
    }

    if (!dbOrder) continue;

    if (onProgress) {
      onProgress(i + 1, totalCount);
    }

    let parsedItems: any[] = [];
    if (dbOrder.items) {
      if (typeof dbOrder.items === "string") {
        try {
          parsedItems = JSON.parse(dbOrder.items);
        } catch {
          parsedItems = [];
        }
      } else if (Array.isArray(dbOrder.items)) {
        parsedItems = dbOrder.items;
      }
    }

    let itemsList: {
      product: string;
      chainType?: string;
      addons?: string;
      qty: number;
      price: number;
    }[] = [];

    if (parsedItems && parsedItems.length > 0) {
      itemsList = parsedItems.map((it: any) => {
        let chainTypeStr = it.chain_type || (it.addons && Array.isArray(it.addons) ? it.addons.find((a: any) => a.name?.toLowerCase().includes("chain"))?.name : undefined);
        if (chainTypeStr && it.chain_qty && it.chain_qty > 1) {
          chainTypeStr += ` × ${it.chain_qty}`;
        }

        let addonNames = "";
        if (it.addons && Array.isArray(it.addons)) {
          const nonChainAddons = it.addons.filter((a: any) => !a.name?.toLowerCase().includes("chain"));
          if (nonChainAddons.length > 0) {
            addonNames = nonChainAddons.map((a: any) => a.name).join(", ");
          }
        }

        return {
          product: it.product_name || it.name || it.product || "Jewellery Item",
          chainType: chainTypeStr,
          addons: addonNames || undefined,
          qty: Number(it.qty) || 1,
          price: Number(it.total) || (Number(it.price) * (Number(it.qty) || 1)) || 0,
        };
      });
    } else {
      itemsList = [
        {
          product: dbOrder.product?.name || dbOrder.product_name || `Product #${dbOrder.product_id || ''}`,
          qty: dbOrder.qty || 1,
          price: Number(dbOrder.amount) || 0,
        }
      ];
    }

    const subtotal = itemsList.reduce((sum, it) => sum + it.price, 0);
    const shippingFee = Number(dbOrder.shipping_fee) || 0;
    const discount = Number(dbOrder.discount) || 0;
    const grandTotal = Number(dbOrder.amount) || Math.max(0, subtotal + shippingFee - discount);
    const deliveryMode = dbOrder.delivery_mode || (shippingFee > 0 ? "speed" : "normal");
    const shippingLabel = deliveryMode === "speed" ? `Speed Post (${formatINR(shippingFee)})` : "Free (Normal Post)";

    const order = {
      invoiceNumber: "INV-" + (dbOrder.id || dbOrder.order_no),
      invoiceDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      orderNumber: dbOrder.order_no || dbOrder.orderNumber,
      orderDate: new Date(dbOrder.created_at || new Date()).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      paymentMethod: dbOrder.payment_status === "Paid" ? "Online Payment" : (dbOrder.payment_status || "Online Payment"),
      to: {
        name: dbOrder.customer_name || "Unknown Customer",
        address: dbOrder.shipping_address || "",
        city: "",
        state: "",
        email: (dbOrder.customer_email && !["n/a", "null", "undefined", "no email provided"].includes(dbOrder.customer_email.trim().toLowerCase())) ? dbOrder.customer_email.trim() : "",
        phones: dbOrder.customer_phone ? dbOrder.customer_phone.split(/[,/]/).map((p: string) => p.trim()).filter(Boolean) : [],
      },
      from: {
        name: "Shas Jewellery",
        address: "26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD), Munichalai- Madurai- 625009",
        landmark: "Landmark- Delhi Rajasthan transport office",
        phones: ["7338960563", "8754360563"],
      },
      items: itemsList,
      shipping: shippingLabel,
      discount,
      subtotal,
      grandTotal,
    };

    const html = `
      <div style="width:794px;background:white;font-family:sans-serif;padding:32px;position:relative;min-height:1123px;box-sizing:border-box;">
        <!-- Header -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;">
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div>
              <img src="${logoUrl}" style="height:80px;object-fit:contain;" />
            </div>
            <div>
              <h1 style="font-size:28px;font-weight:900;color:#111827;letter-spacing:0.05em;margin:0 0 8px;">INVOICE</h1>
              <div style="font-size:10px;font-weight:700;color:#111827;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px;">From:</div>
              <div style="font-size:12px;color:#374151;line-height:1.6;">
                <div style="font-weight:600;">${order.from.name}</div>
                <div>${order.from.address}</div>
                <div>${order.from.landmark}</div>
                <div style="margin-top:4px;">Mob: ${order.from.phones.join(" , ")}</div>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;font-size:12px;color:#374151;min-width:280px;">
            <div style="margin-bottom:16px;">
              <div style="font-size:10px;font-weight:700;color:#111827;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px;">To:</div>
              <div style="font-weight:600;">${order.to.name}</div>
              ${order.to.address ? `<div>${order.to.address}</div>` : ""}
              ${order.to.city ? `<div>${order.to.city}</div>` : ""}
              ${order.to.state ? `<div>${order.to.state}</div>` : ""}
              ${order.to.email ? `<div style="color:#2563eb;">${order.to.email}</div>` : ""}
              ${order.to.phones.map((p: string) => `<div>${p}</div>`).join("")}
            </div>
            <div style="line-height:1.8;">
              ${[
        ["Invoice Number:", order.invoiceNumber],
        ["Invoice Date:", order.invoiceDate],
        ["Order Number:", order.orderNumber],
        ["Order Date:", order.orderDate],
        ["Payment Method:", order.paymentMethod],
      ].map(
        ([label, value]) => `
                <div style="display:flex;gap:16px;">
                  <span style="color:#111827;white-space:nowrap;">${label}</span>
                  <span style="font-weight:500;color:#111827;">${value}</span>
                </div>`
      ).join("")}
            </div>
          </div>
        </div>

        <!-- Items table -->
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
          <thead>
              <tr style="background:#000000;color:white;">
                  <th style="background:#000000;color:white;text-align:left;padding:10px 16px;font-weight:600;">Product</th>
                  <th style="background:#000000;color:white;text-align:center;padding:10px 16px;font-weight:600;">Quantity</th>
                  <th style="background:#000000;color:white;text-align:right;padding:10px 16px;font-weight:600;">Price</th>
              </tr>
          </thead>
          <tbody>
            ${order.items.map((it) => `
              <tr style="border-bottom:1px solid #f3f4f6;">
                <td style="padding:12px 16px;color:#1f2937;">
                  <div style="font-weight:600;">${it.product}</div>
                  ${it.chainType ? `<div style="font-size:11px;color:#92400e;font-weight:600;margin-top:2px;">Chain: ${it.chainType}</div>` : ""}
                  ${it.addons ? `<div style="font-size:11px;color:#4b5563;margin-top:2px;">Add-ons: ${it.addons}</div>` : ""}
                </td>
                <td style="padding:12px 16px;text-align:center;color:#374151;">${it.qty}</td>
                <td style="padding:12px 16px;text-align:right;color:#1f2937;font-weight:600;">${formatINR(it.price)}</td>
              </tr>`
      ).join("")}
          </tbody>
        </table>

        <!-- Summary -->
        <div style="display:flex;justify-content:flex-end;padding:0 32px 16px;border-bottom:1px solid #f3f4f6;">
          <div style="width:280px;font-size:13px;">
            ${[
        ["Subtotal", formatINR(order.subtotal)],
        ["Shipping", order.shipping],
        ...(order.discount > 0 ? [["Discount", `-${formatINR(order.discount)}`]] : []),
        ["Total", formatINR(order.grandTotal)],
        ["Payment method", order.paymentMethod],
      ].map(
        ([label, value]) => `
              <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f3f4f6;color:#4b5563;">
                <span style="${label === 'Total' ? 'font-weight:700;color:#111827;' : ''}">${label}</span>
                <span style="font-weight:${label === 'Total' ? '700' : '500'};color:${label === 'Discount' ? '#dc2626' : '#1f2937'};max-width:150px;text-align:right;">${value}</span>
              </div>`
      ).join("")}
          </div>
        </div>

        <!-- Footer -->
        <div style="position:absolute;bottom:0;left:0;right:0;padding:20px 32px;background:#f9fafb;text-align:center;font-size:12px;color:#4b5563;line-height:2;">
            <p style="margin:0;">Its now being processed…It will be delivered to your doorstep within 3-8 working days.</p>
            <p style="margin:0;">Inside Tamilnadu – 3-5 days</p>
            <p style="margin:0;">All over India – 4-8 days</p>
            <p style="margin:0;">Full unboxing video is mandatory for any damage claims.</p>
            <p style="margin:4px 0 0;font-weight:600;color:#374151;">Happy shopping 🛍️</p>
        </div>
      </div>
    `;

    const container = document.createElement("div");
    container.style.cssText =
      "position:fixed;left:-9999px;top:0;width:794px;background:white;z-index:-1;pointer-events:none;";
    container.innerHTML = html;
    document.body.appendChild(container);

    const img = container.querySelector("img");
    if (img) {
      await new Promise<void>((resolve) => {
        if (img.complete) resolve();
        else {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }
      });
    }

    await new Promise((r) => setTimeout(r, 60));

    try {
      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc) => {
          const style = clonedDoc.createElement("style");
          style.innerHTML = `* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }`;
          clonedDoc.head.appendChild(style);
        },
      });

      const imgData = canvas.toDataURL("image/png");
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      if (pagesAdded > 0) {
        pdf.addPage();
      }
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pagesAdded++;
    } finally {
      document.body.removeChild(container);
    }
  }

  if (pagesAdded > 0) {
    const timestamp = new Date().toISOString().slice(0, 10);
    pdf.save(`Bulk-Invoices-${timestamp}-${ordersOrIds.length}-orders.pdf`);
  }
}