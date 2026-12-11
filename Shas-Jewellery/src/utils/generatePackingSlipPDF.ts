import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import Swal from 'sweetalert2';
import logoUrl from "../assets/images/shas-Logo.png";
import { orderApi } from "../api/orderApi";

export interface PackingSlipItem {
    product: string;
    qty: number;
    color?: string;
    chainType?: string;
    chainQty?: number;
    addons?: any[];
    options?: string;
}

export interface PackingSlipData {
    shipmentId: string;
    orderNumber: string;
    orderDate: string;
    shippingMethod: string;
    to: {
        name: string;
        company?: string;
        address?: string;
        city?: string;
        state?: string;
        pincode?: string;
        phones?: string[];
    };
    items: PackingSlipItem[];
}

export async function generatePackingSlipPDF(data: PackingSlipData) {
    console.log("generatePackingSlipPDF called with:", data);
    if (!data.items || data.items.length === 0) {
        Swal.fire({
            icon: 'error',
            title: 'No items found for this shipment.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000,
            padding: '10px 20px',
        });
        return;
    }

    // Clean up address & lines
    const addressLines: string[] = [];
    if (data.to.company) addressLines.push(data.to.company);
    if (data.to.address && data.to.address.trim() && data.to.address !== "No address provided") {
        const splitLines = data.to.address.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        addressLines.push(...splitLines);
    }

    const combinedAddress = addressLines.join(" ");
    const hasCity = data.to.city && combinedAddress.toLowerCase().includes(data.to.city.toLowerCase());
    const hasPincode = data.to.pincode && combinedAddress.includes(data.to.pincode);
    const hasState = data.to.state && combinedAddress.toLowerCase().includes(data.to.state.toLowerCase());

    const cityPincodeLine = [
        (!hasCity ? data.to.city : ""),
        (!hasPincode ? data.to.pincode : "")
    ].filter(Boolean).join(" ");

    const stateLine = !hasState ? (data.to.state || "") : "";

    const phoneLines = (data.to.phones || []).filter(Boolean);

    const html = `
    <div style="width:794px;background:white;font-family:sans-serif;padding:32px 48px;position:relative;min-height:1123px;box-sizing:border-box;">

      <!-- Logo + To Header -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:16px;">
        <div>
          <img
            src="${logoUrl}"
            style="height:80px;object-fit:contain;"
          />
        </div>
        <div style="font-size:13px;color:#000;line-height:1.6;text-align:left;max-width:340px;">
          <p style="font-weight:700;margin:0 0 2px 0;">To:</p>
          <p style="margin:0 0 2px 0;font-weight:500;">${data.to.name}</p>
          ${addressLines.map(line => `<p style="margin:0 0 2px 0;">${line}</p>`).join("")}
          ${cityPincodeLine ? `<p style="margin:0 0 2px 0;">${cityPincodeLine}</p>` : ""}
          ${stateLine ? `<p style="margin:0 0 2px 0;">${stateLine}</p>` : ""}
          ${phoneLines.map(p => `<p style="margin:0 0 2px 0;">${p}</p>`).join("")}
        </div>
      </div>

      <!-- Title -->
      <div style="margin-top:36px;">
        <h1 style="font-size:22px;font-weight:900;color:#000;margin:0 0 16px;letter-spacing:0.5px;">PACKING SLIP</h1>
      </div>

      <!-- From + Order Meta -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:40px;margin-bottom:28px;">
        <div style="font-size:13px;color:#000;line-height:1.6;max-width:380px;">
          <p style="font-weight:700;margin:0 0 4px;">From:</p>
          <p style="margin:0;font-weight:500;">Shas Jewellery</p>
          <p style="margin:0;">26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD),</p>
          <p style="margin:0;">Munichalai- Madurai- 625009</p>
          <p style="margin:0;">Landmark- Delhi Rajasthan transport office</p>
          <p style="margin:16px 0 0;font-weight:500;">Mob: 7338960563 , 8754360563</p>
        </div>
        <div style="font-size:13px;color:#000;min-width:260px;">
          <div style="display:grid;grid-template-columns:125px 1fr;gap:6px;line-height:1.8;">
            <span style="font-weight:500;">Order Number:</span><span>${data.orderNumber ? data.orderNumber.replace('#', '') : ''}</span>
            <span style="font-weight:500;">Order Date:</span><span>${data.orderDate}</span>
            <span style="font-weight:500;">Shipping Method:</span><span>${data.shippingMethod || 'Free shipping'}</span>
          </div>
        </div>
      </div>

      <!-- Items Table -->
      <div style="margin-top:20px;margin-bottom:120px;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr>
              <th style="background:#000;color:#fff;text-align:left;padding:8px 12px;font-weight:700;">Product</th>
              <th style="background:#000;color:#fff;text-align:right;padding:8px 12px;width:100px;font-weight:700;">Quantity</th>
            </tr>
          </thead>
          <tbody>
            ${data.items
              .map(
                (item) => {
                  let chainInfo = "";
                  if (item.chainType) {
                    let cType = item.chainType;
                    if (cType.toLowerCase().includes("rope") && !cType.toLowerCase().includes("free")) {
                      cType = `${cType} (Free)`;
                    }
                    const cQty = item.chainQty && Number(item.chainQty) > 0 ? ` (Qty: ${item.chainQty})` : "";
                    chainInfo = `Chain Type: ${cType}${cQty}`;
                  } else if (item.options && (item.options.toLowerCase().includes("rope") || item.options.toLowerCase().includes("chain"))) {
                    chainInfo = item.options.includes("Chain Type:") ? item.options : `Chain Type: ${item.options}`;
                  }

                  let colorInfo = "";
                  if (item.color) {
                    colorInfo = `Color: ${item.color}`;
                  }

                  let addonsInfo: string[] = [];
                  if (Array.isArray(item.addons)) {
                    item.addons.forEach((a: any) => {
                      const name = a.name || a.addon_name || "";
                      if (!name.toLowerCase().includes("chain") && !name.toLowerCase().includes("rope")) {
                        addonsInfo.push(`${name}${a.qty ? ` (Qty: ${a.qty})` : ''}`);
                      }
                    });
                  }

                  return `
              <tr style="border-bottom:1px solid #f0f0f0;">
                <td style="padding:12px 12px 10px;color:#000;vertical-align:top;">
                  <div style="font-weight:500;font-size:13px;color:#000;">${item.product}</div>
                  ${colorInfo ? `<div style="font-size:12px;color:#111;margin-top:4px;font-weight:500;">${colorInfo}</div>` : ""}
                  ${chainInfo ? `<div style="font-size:12px;color:#111;margin-top:3px;font-weight:500;">${chainInfo}</div>` : ""}
                  ${addonsInfo.length > 0 ? `<div style="font-size:11px;color:#444;margin-top:3px;">Add-ons: ${addonsInfo.join(", ")}</div>` : ""}
                  ${item.options && !colorInfo && !chainInfo ? `<div style="font-size:11px;color:#444;margin-top:3px;">${item.options}</div>` : ""}
                </td>
                <td style="padding:12px 12px 10px;color:#000;text-align:right;font-weight:500;vertical-align:top;font-size:13px;">
                  ${item.qty}
                </td>
              </tr>`;
                }
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <!-- Footer -->
      <div style="position:absolute;bottom:0;left:0;right:0;padding:20px 48px;border-top:1px solid #e5e7eb;display:flex;flex-direction:column;align-items:center;font-size:12px;color:#4b5563;line-height:2;text-align:center;">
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
        pdf.save(`PackingSlip-${data.shipmentId || data.orderNumber || 'order'}.pdf`);
    } finally {
        document.body.removeChild(container);
    }
}

export async function generateBulkPackingSlipsPDF(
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
        console.error("Failed to fetch order for bulk packing slip:", e);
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

    const orderNumber = String(dbOrder.order_no || dbOrder.orderNo || dbOrder.id || "");
    const orderDate = dbOrder.created_at
      ? new Date(dbOrder.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
      : (dbOrder.orderDate || dbOrder.date || new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }));
    const shippingMethod = dbOrder.courier || (dbOrder.delivery_mode === "speed" ? "India Speed Post" : "India Normal Post");
    const customerName = dbOrder.customer_name || dbOrder.customer || "Valued Customer";

    const rawPhones: string[] = [];
    if (dbOrder.customer_phone) rawPhones.push(String(dbOrder.customer_phone));
    if (dbOrder.customer_phone2 || dbOrder.phone2 || dbOrder.alt_phone) {
      rawPhones.push(String(dbOrder.customer_phone2 || dbOrder.phone2 || dbOrder.alt_phone));
    }
    if (Array.isArray(dbOrder.phones)) {
      dbOrder.phones.forEach((p: any) => { if (p) rawPhones.push(String(p)); });
    }
    const phoneLines: string[] = [];
    rawPhones.forEach((p) => {
      p.split(/[,/\n]+/).map(s => s.trim()).filter(Boolean).forEach(num => {
        if (!phoneLines.includes(num)) phoneLines.push(num);
      });
    });

    const addressLines: string[] = [];
    if (dbOrder.company) addressLines.push(dbOrder.company);
    const rawAddr = dbOrder.shipping_address || dbOrder.address || "";
    if (rawAddr && rawAddr.trim() && rawAddr !== "No address provided") {
      const splitLines = rawAddr.split(/\r?\n/).map((s: string) => s.trim()).filter(Boolean);
      addressLines.push(...splitLines);
    }

    const city = dbOrder.shipping_city || dbOrder.city || "";
    const state = dbOrder.shipping_state || dbOrder.state || "";
    const pincode = dbOrder.shipping_pincode || dbOrder.pincode || "";

    const combinedAddress = addressLines.join(" ");
    const hasCity = city && combinedAddress.toLowerCase().includes(city.toLowerCase());
    const hasPincode = pincode && combinedAddress.includes(pincode);
    const hasState = state && combinedAddress.toLowerCase().includes(state.toLowerCase());

    const cityPincodeLine = [
      (!hasCity ? city : ""),
      (!hasPincode ? pincode : "")
    ].filter(Boolean).join(" ");

    const stateLine = !hasState ? state : "";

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

    let itemsList: PackingSlipItem[] = [];
    if (parsedItems && parsedItems.length > 0) {
      itemsList = parsedItems.map((it: any) => {
        const chainAddon = Array.isArray(it.addons) ? it.addons.find((a: any) => a.name?.toLowerCase().includes("chain") || a.name?.toLowerCase().includes("rope")) : null;
        const chainType = it.chain_type || it.chainType || (chainAddon ? chainAddon.name : null) || (it.rope ? "Rope (Free)" : null);
        const chainQty = it.chain_qty || it.chainQty || (chainAddon ? chainAddon.qty : undefined);
        const color = it.color || it.selected_color || it.variant || null;

        return {
          product: it.product_name || it.product || it.name || "Jewellery Product",
          qty: Number(it.qty) || 1,
          chainType,
          chainQty,
          color,
          addons: it.addons || [],
          options: it.options || "",
        };
      });
    } else {
      const prodName = dbOrder.product_name || dbOrder.product?.name || dbOrder.product || "Jewellery Product";
      itemsList = [{
        product: prodName,
        qty: Number(dbOrder.qty) || 1,
        chainType: dbOrder.chain_type || null,
        chainQty: dbOrder.chain_qty || null,
        color: dbOrder.color || null,
        addons: [],
        options: dbOrder.options || "",
      }];
    }

    const html = `
    <div style="width:794px;background:white;font-family:sans-serif;padding:32px 48px;position:relative;min-height:1123px;box-sizing:border-box;">

      <!-- Logo + To Header -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:16px;">
        <div>
          <img
            src="${logoUrl}"
            style="height:80px;object-fit:contain;"
          />
        </div>
        <div style="font-size:13px;color:#000;line-height:1.6;text-align:left;max-width:340px;">
          <p style="font-weight:700;margin:0 0 2px 0;">To:</p>
          <p style="margin:0 0 2px 0;font-weight:500;">${customerName}</p>
          ${addressLines.map(line => `<p style="margin:0 0 2px 0;">${line}</p>`).join("")}
          ${cityPincodeLine ? `<p style="margin:0 0 2px 0;">${cityPincodeLine}</p>` : ""}
          ${stateLine ? `<p style="margin:0 0 2px 0;">${stateLine}</p>` : ""}
          ${phoneLines.map(p => `<p style="margin:0 0 2px 0;">${p}</p>`).join("")}
        </div>
      </div>

      <!-- Title -->
      <div style="margin-top:36px;">
        <h1 style="font-size:22px;font-weight:900;color:#000;margin:0 0 16px;letter-spacing:0.5px;">PACKING SLIP</h1>
      </div>

      <!-- From + Order Meta -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:40px;margin-bottom:28px;">
        <div style="font-size:13px;color:#000;line-height:1.6;max-width:380px;">
          <p style="font-weight:700;margin:0 0 4px;">From:</p>
          <p style="margin:0;font-weight:500;">Shas Jewellery</p>
          <p style="margin:0;">26/B , 1st floor, chairman Muthuramaiyar road, (CMR ROAD),</p>
          <p style="margin:0;">Munichalai- Madurai- 625009</p>
          <p style="margin:0;">Landmark- Delhi Rajasthan transport office</p>
          <p style="margin:16px 0 0;font-weight:500;">Mob: 7338960563 , 8754360563</p>
        </div>
        <div style="font-size:13px;color:#000;min-width:260px;">
          <div style="display:grid;grid-template-columns:125px 1fr;gap:6px;line-height:1.8;">
            <span style="font-weight:500;">Order Number:</span><span>${orderNumber ? orderNumber.replace('#', '') : ''}</span>
            <span style="font-weight:500;">Order Date:</span><span>${orderDate}</span>
            <span style="font-weight:500;">Shipping Method:</span><span>${shippingMethod}</span>
          </div>
        </div>
      </div>

      <!-- Items Table -->
      <div style="margin-top:20px;margin-bottom:120px;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr>
              <th style="background:#000;color:#fff;text-align:left;padding:8px 12px;font-weight:700;">Product</th>
              <th style="background:#000;color:#fff;text-align:right;padding:8px 12px;width:100px;font-weight:700;">Quantity</th>
            </tr>
          </thead>
          <tbody>
            ${itemsList
              .map(
                (item) => {
                  let chainInfo = "";
                  if (item.chainType) {
                    let cType = item.chainType;
                    if (cType.toLowerCase().includes("rope") && !cType.toLowerCase().includes("free")) {
                      cType = `${cType} (Free)`;
                    }
                    const cQty = item.chainQty && Number(item.chainQty) > 0 ? ` (Qty: ${item.chainQty})` : "";
                    chainInfo = `Chain Type: ${cType}${cQty}`;
                  } else if (item.options && (item.options.toLowerCase().includes("rope") || item.options.toLowerCase().includes("chain"))) {
                    chainInfo = item.options.includes("Chain Type:") ? item.options : `Chain Type: ${item.options}`;
                  }

                  let colorInfo = "";
                  if (item.color) {
                    colorInfo = `Color: ${item.color}`;
                  }

                  let addonsInfo: string[] = [];
                  if (Array.isArray(item.addons)) {
                    item.addons.forEach((a: any) => {
                      const name = a.name || a.addon_name || "";
                      if (!name.toLowerCase().includes("chain") && !name.toLowerCase().includes("rope")) {
                        addonsInfo.push(`${name}${a.qty ? ` (Qty: ${a.qty})` : ''}`);
                      }
                    });
                  }

                  return `
              <tr style="border-bottom:1px solid #f0f0f0;">
                <td style="padding:12px 12px 10px;color:#000;vertical-align:top;">
                  <div style="font-weight:500;font-size:13px;color:#000;">${item.product}</div>
                  ${colorInfo ? `<div style="font-size:12px;color:#111;margin-top:4px;font-weight:500;">${colorInfo}</div>` : ""}
                  ${chainInfo ? `<div style="font-size:12px;color:#111;margin-top:3px;font-weight:500;">${chainInfo}</div>` : ""}
                  ${addonsInfo.length > 0 ? `<div style="font-size:11px;color:#444;margin-top:3px;">Add-ons: ${addonsInfo.join(", ")}</div>` : ""}
                  ${item.options && !colorInfo && !chainInfo ? `<div style="font-size:11px;color:#444;margin-top:3px;">${item.options}</div>` : ""}
                </td>
                <td style="padding:12px 12px 10px;color:#000;text-align:right;font-weight:500;vertical-align:top;font-size:13px;">
                  ${item.qty}
                </td>
              </tr>`;
                }
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <!-- Footer -->
      <div style="position:absolute;bottom:0;left:0;right:0;padding:20px 48px;border-top:1px solid #e5e7eb;display:flex;flex-direction:column;align-items:center;font-size:12px;color:#4b5563;line-height:2;text-align:center;">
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
    pdf.save(`Bulk-Packing-Slips-${timestamp}-${ordersOrIds.length}-orders.pdf`);
  }
}