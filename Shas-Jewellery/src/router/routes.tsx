import { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import SettingsLayout from '../components/Layouts/Setting';

const Inventory = lazy(() => import('../pages/Inventory'));
const ProductCategory = lazy(() => import('../pages/settings/ProductCategory'));
const ProductTag = lazy(() => import('../pages/settings/ProductTag'));
const ProductBrand = lazy(() => import('../pages/settings/ProductBrand'));
const ProductType = lazy(() => import('../pages/settings/ProductType'));
const Users = lazy(() => import('../pages/Users'));
const OrderAction = lazy(() => import('../pages/settings/OrderAction'));
const OrderStatus = lazy(() => import('../pages/settings/OrderStatus'));
const PaymentStatus = lazy(() => import('../pages/settings/PaymentStatus'));
const ManageOrder = lazy(() => import('../pages/Orders'));
const ConfirmOrderPortal = lazy(() => import('../pages/ConfirmationPortal'));
const CustomerRegisterPortal = lazy(() => import('../pages/CustomerRegisterPortal'));
const ManageBilling = lazy(() => import('../pages/Billing'));
const ManageShipment = lazy(() => import('../pages/ManageShipments'));
const ManageCustomer = lazy(() => import('../pages/Customer'));
const PackingSlip = lazy(() => import('../pages/PackingSlip'));
const InvoicePreview = lazy(() => import('../pages/InvoicePreview'));
const OrderPlacement = lazy(() => import('../pages/OrderPlacement'));

const Finance = lazy(() => import('../pages/Finance'));
const LoginBoxed = lazy(() => import('../pages/Authentication/LoginBoxed'));
const GeneralSettings = lazy(() => import('../pages/settings/GeneralSettings'));
const WooSync = lazy(() => import('../pages/settings/WooSync'));
const IndiaPostSettings = lazy(() => import('../pages/settings/IndiaPostSettings'));
const ShiprocketSettings = lazy(() => import('../pages/settings/ShiprocketSettings'));
const EmailSettings = lazy(() => import('../pages/settings/EmailSettings'));
const PublicTrackOrder = lazy(() => import('../pages/PublicTrackOrder'));

export const routes = [
    {
        path: '/',
        element: <LoginBoxed />,
        layout: 'blank',
        handle: { title: 'Login' }
    },
    {
        path: '/dashboard',
        element: <Finance />,
        handle: { title: 'Dashboard' }
    },
    {
        path: '/inventory',
        element: <Inventory />,
        handle: { title: 'Inventory' }
    },
    {
        path: '/manage_billing',
        element: <ManageBilling />,
        handle: { title: 'Orders & Billing' }
    },
    {
        path: '/manage_shipment',
        element: <ManageShipment />,
        handle: { Title: 'Shipments' }
    },
    {
        path: '/indiapost/bookings',
        element: <Navigate to="/manage_shipment" replace />,
    },
    {
        path: '/packing_slip/:id',
        element: <PackingSlip />,
        layout: 'blank',
    },
    {
        path: '/invoice_preview/:id',
        element: <InvoicePreview />,
        layout: 'blank',
    },
    {
        path: '/manage_customer',
        element: <ManageCustomer />,
        handle: { Title: 'Customer' }
    },
    {
        path: '/manage_order',
        element: <ManageOrder />,
        handle: { title: 'Orders & Billing' }
    },
    {
        path: '/orders/confirm_placement/:id',
        element: <OrderPlacement />,
        handle: { title: 'Confirm & Place Order' }
    },
    {
        path: '/confirm_order/:id',
        element: <ConfirmOrderPortal />,
        layout: 'blank',
    },
    {
        path: '/customer_register',
        element: <CustomerRegisterPortal />,
        layout: 'blank',
    },
    {
        path: '/track/:trackingId',
        element: <PublicTrackOrder />,
        layout: 'blank',
        handle: { title: "Track Your Order • Sha's Jewellery" }
    },
    {
        path: '/track',
        element: <PublicTrackOrder />,
        layout: 'blank',
        handle: { title: "Track Your Order • Sha's Jewellery" }
    },
    {
        path: '/users_role',
        element: <Users />,
        handle: { title: 'Users & Roles' }
    },
    {
        path: '/settings',
        element: <SettingsLayout />,
        children: [
            {
                index: true,
                element: <GeneralSettings />,
                handle: { title: 'General Settings' }
            },
            {
                path: 'general_settings',
                element: <GeneralSettings />,
                handle: { title: 'General Settings' }
            },
            {
                path: 'email_settings',
                element: <EmailSettings />,
                handle: { title: 'Email Notifications & Templates' }
            },
            {
                path: 'indiapost',
                element: <IndiaPostSettings />,
                handle: { title: 'India Post Integration' }
            },
            {
                path: 'shiprocket',
                element: <IndiaPostSettings />,
                handle: { title: 'India Post Integration' }
            },
            {
                path: 'woo_sync',
                element: <WooSync />,
                handle: { title: 'WooCommerce Sync' }
            },
            {
                path: 'product_category',
                element: <ProductCategory />,
                handle: { title: 'Product Category' }
            },
            {
                path: 'product_tag',
                element: <ProductTag />,
                handle: { title: 'Product Tag' }
            },
            {
                path: 'product_brand',
                element: <ProductBrand />,
                handle: { title: 'Product Brand' }
            },
            {
                path: 'product_type',
                element: <ProductType />,
                handle: { title: 'Product Type' }
            },
            {
                path: 'order_status',
                element: <OrderStatus />,
                handle: { title: "Order Status" }
            },
            {
                path: 'payment_status',
                element: <PaymentStatus />,
                handle: { title: "Payment Status" }
            },
            {
                path: 'order_action',
                element: <OrderAction />,
                handle: { title: "Order Action" }
            },
        ],
    },
];