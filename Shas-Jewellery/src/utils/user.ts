export const MODULES = [
    "Dashboard",
    "Inventory",
    "Orders & Billing",
    "Shipments",
    "Customers",
    "User Management",
    "Settings",
] as const;

export const ACTIONS = ["View", "Add", "Edit", "Delete"] as const;

export type Module = typeof MODULES[number];
export type Action = typeof ACTIONS[number];

export type Permissions = Record<Module, Record<Action, boolean>>;

export interface Role {
    id: string;
    name: string;
    description: string;
    permissions: Permissions;
}

export interface User {
    id: string;
    name: string;
    mobile: string;
    email: string;
    role: string;
    active: boolean;
}