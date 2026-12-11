import { useParams } from "react-router-dom";
import InvoiceContent from "./InvoiceContent";

// InvoicePreview.tsx — now just a shell that wraps InvoiceContent + the Send button
export const InvoicePreview = () => {
  const { id } = useParams<{ id: string }>();
  // ... send logic stays here

  return (
    <div id="invoice-content">
      <InvoiceContent orderId={id ?? "WT-29224"} />
    </div>
  );
};

export default InvoicePreview;