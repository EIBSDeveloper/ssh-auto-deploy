import type { ReactNode } from "react";
import {
  Check,
  Info,
  AlertTriangle,
  CircleAlert,
} from "lucide-react";

import { Toast } from "primereact/toast";
import "./CommonToast.scss";

export type ToastType = "success" | "info" | "warning" | "danger";

interface CommonToastProviderProps {
  children: ReactNode;
}

let toastInstance: Toast | null = null;

const toastConfig = {
  success: {
    severity: "success" as const,
    summary: "Congratulations!",
    icon: (
      <span className="common-toast-icon-core">
        <Check size={17} strokeWidth={2.8} />
      </span>
    ),
  },
  info: {
    severity: "info" as const,
    summary: "Did you know?",
    icon: (
      <span className="common-toast-icon-core">
        <Info size={17} strokeWidth={2.6} />
      </span>
    ),
  },
  warning: {
    severity: "warn" as const,
    summary: "Warning!",
    icon: (
      <span className="common-toast-icon-core">
        <AlertTriangle size={17} strokeWidth={2.5} />
      </span>
    ),
  },
  danger: {
    severity: "error" as const,
    summary: "Something went wrong!",
    icon: (
      <span className="common-toast-icon-core">
        <CircleAlert size={17} strokeWidth={2.5} />
      </span>
    ),
  },
};

const showToast = (
  type: ToastType,
  detail: string,
  summary?: string,
  life = 4500,
) => {
  if (!toastInstance) return;

  const config = toastConfig[type];

  toastInstance.show({
    severity: config.severity,
    summary: summary || config.summary,
    detail,
    icon: config.icon,
    life,
    closable: true,
    sticky: false,
    className: `common-toast-message common-toast-${type}`,
  });
};

export const toast = {
  success: (detail: string, summary?: string, life?: number) =>
    showToast("success", detail, summary, life),

  info: (detail: string, summary?: string, life?: number) =>
    showToast("info", detail, summary, life),

  warning: (detail: string, summary?: string, life?: number) =>
    showToast("warning", detail, summary, life),

  danger: (detail: string, summary?: string, life?: number) =>
    showToast("danger", detail, summary, life),

  show: (
    type: ToastType,
    detail: string,
    summary?: string,
    life?: number,
  ) => showToast(type, detail, summary, life),

  clear: () => toastInstance?.clear(),
};

export const CommonToastProvider = ({
  children,
}: CommonToastProviderProps) => {
  return (
    <>
      {children}

      <Toast
        ref={(instance) => {
          toastInstance = instance;
        }}
        position="top-right"
        className="common-toast"
        baseZIndex={1200}
      />
    </>
  );
};