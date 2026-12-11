import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "primereact/resources/primereact.min.css";


// 2) Bootstrap + project theme (SCSS)
import "@/assets/styles/main.scss";

import App from "./App";
import { CommonToastProvider } from "./components/common/ui/toast/CommonToast";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CommonToastProvider>
      <App />
    </CommonToastProvider>
  </StrictMode>,
);
