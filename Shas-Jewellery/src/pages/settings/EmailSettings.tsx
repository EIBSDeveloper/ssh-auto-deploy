import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import { emailSettingsApi, EmailSettingsData, EmailTemplateData } from '../../api/emailSettingsApi';
import IconMail from '../../components/Icon/IconMail';
import IconLock from '../../components/Icon/IconLock';
import IconSend from '../../components/Icon/IconSend';
import IconRefresh from '../../components/Icon/IconRefresh';
import IconEye from '../../components/Icon/IconEye';
import IconEyeClose from '../../components/Icon/IconEyeClose';
import IconChecks from '../../components/Icon/IconChecks';
import IconInfoCircle from '../../components/Icon/IconInfoCircle';
import IconTruck from '../../components/Icon/IconTruck';
import IconShoppingBag from '../../components/Icon/IconShoppingBag';
import IconSparkles from '../../components/Icon/IconSparkles';
import shasLogo from '../../assets/images/shas-Logo.png';

type TemplateKey = 'order_created' | 'shipment_dispatched' | 'order_delivered';

const EmailSettings = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isTesting, setIsTesting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Active Template Tab
    const [activeTab, setActiveTab] = useState<TemplateKey>('shipment_dispatched');
    const [viewMode, setViewMode] = useState<'editor' | 'preview'>('preview');

    // SMTP Form State
    const [form, setForm] = useState({
        mail_username: 'shasjewelery@gmail.com',
        mail_password: 'jyyffkigjinjjsts',
        mail_host: 'smtp.gmail.com',
        mail_port: '587',
        mail_encryption: 'tls',
        mail_from_address: 'shasjewelery@gmail.com',
        mail_from_name: 'Shas Jewellery',
    });

    // Templates State
    const [templates, setTemplates] = useState<{
        order_created: EmailTemplateData;
        shipment_dispatched: EmailTemplateData;
        order_delivered: EmailTemplateData;
    } | null>(null);

    // Fetch Settings
    const fetchSettings = async () => {
        try {
            setIsLoading(true);
            const res = await emailSettingsApi.getSettings();
            if (res.success && res.data) {
                setForm({
                    mail_username: res.data.mail_username || 'shasjewelery@gmail.com',
                    mail_password: res.data.mail_password || 'jyyffkigjinjjsts',
                    mail_host: res.data.mail_host || 'smtp.gmail.com',
                    mail_port: String(res.data.mail_port || '587'),
                    mail_encryption: res.data.mail_encryption || 'tls',
                    mail_from_address: res.data.mail_from_address || 'shasjewelery@gmail.com',
                    mail_from_name: res.data.mail_from_name || 'Shas Jewellery',
                });
                setTemplates(res.data.templates);
            }
        } catch (err: any) {
            console.error('Failed to load email settings:', err);
            Swal.fire({
                icon: 'error',
                title: 'Failed to Load Settings',
                text: err.response?.data?.message || 'Could not fetch email settings.',
                confirmButtonColor: '#8B3E1F',
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    // Save SMTP Credentials
    const handleSaveSmtp = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setIsSaving(true);
            const res = await emailSettingsApi.saveSettings({
                ...form,
                mail_port: Number(form.mail_port),
            });
            if (res.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Settings Saved',
                    text: res.message || 'SMTP credentials stored successfully.',
                    confirmButtonColor: '#8B3E1F',
                    timer: 2500,
                });
            }
        } catch (err: any) {
            console.error('Save error:', err);
            Swal.fire({
                icon: 'error',
                title: 'Save Failed',
                text: err.response?.data?.message || 'Failed to save SMTP settings.',
                confirmButtonColor: '#8B3E1F',
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Save Active Template
    const handleSaveActiveTemplate = async () => {
        if (!templates || !templates[activeTab]) return;
        const current = templates[activeTab];

        try {
            setIsSaving(true);
            const res = await emailSettingsApi.saveTemplate({
                type: activeTab,
                subject: current.subject,
                body: current.body,
                enabled: current.enabled,
            });

            if (res.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Template Saved!',
                    text: `${current.name} template has been updated.`,
                    confirmButtonColor: '#8B3E1F',
                    timer: 2000,
                });
            }
        } catch (err: any) {
            console.error(err);
            Swal.fire({
                icon: 'error',
                title: 'Error Saving Template',
                text: err.response?.data?.message || 'Failed to save template.',
                confirmButtonColor: '#8B3E1F',
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Reset Template to Default
    const handleResetTemplate = async () => {
        const result = await Swal.fire({
            title: 'Reset Template?',
            text: 'Are you sure you want to restore the default handcrafted template design? Any custom edits will be replaced.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#8B3E1F',
            cancelButtonColor: '#6B7280',
            confirmButtonText: 'Yes, Reset to Default',
        });

        if (!result.isConfirmed) return;

        try {
            setIsSaving(true);
            const res = await emailSettingsApi.resetTemplate(activeTab);
            if (res.success && res.data) {
                setTemplates((prev: any) => ({
                    ...prev,
                    [activeTab]: {
                        ...prev[activeTab],
                        subject: res.data.subject,
                        body: res.data.body,
                    },
                }));
                Swal.fire({
                    icon: 'success',
                    title: 'Template Reset',
                    text: 'Default template restored successfully.',
                    confirmButtonColor: '#8B3E1F',
                    timer: 2000,
                });
            }
        } catch (err: any) {
            Swal.fire({
                icon: 'error',
                title: 'Reset Failed',
                text: err.response?.data?.message || 'Failed to reset template.',
                confirmButtonColor: '#8B3E1F',
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Send Test Email
    const handleSendTestEmail = async () => {
        const { value: testEmail } = await Swal.fire({
            title: 'Send Test Email',
            input: 'email',
            inputLabel: 'Recipient Email Address',
            inputValue: form.mail_username || 'shasjewelery@gmail.com',
            inputPlaceholder: 'Enter email address to receive test...',
            showCancelButton: true,
            confirmButtonText: 'Send Test Email',
            confirmButtonColor: '#8B3E1F',
            showLoaderOnConfirm: true,
            preConfirm: async (email) => {
                if (!email) {
                    Swal.showValidationMessage('Please enter a valid email address');
                    return false;
                }
                try {
                    setIsTesting(true);
                    const currentTemplate = templates ? templates[activeTab] : null;
                    const res = await emailSettingsApi.testEmail({
                        email,
                        subject: currentTemplate?.subject,
                        body: currentTemplate?.body,
                    });
                    return res;
                } catch (error: any) {
                    Swal.showValidationMessage(
                        `SMTP Error: ${error.response?.data?.message || error.message || 'Connection failed'}`
                    );
                    return false;
                } finally {
                    setIsTesting(false);
                }
            },
            allowOutsideClick: () => !Swal.isLoading(),
        });

        if (testEmail && testEmail.success) {
            Swal.fire({
                icon: 'success',
                title: 'Email Sent Successfully!',
                text: testEmail.message,
                confirmButtonColor: '#8B3E1F',
            });
        }
    };

    // Insert or Copy Variable Placeholder
    const handleInsertVariable = (variable: string) => {
        if (!templates) return;
        navigator.clipboard.writeText(variable);
        Swal.fire({
            icon: 'info',
            title: 'Variable Copied!',
            text: `Copied "${variable}" to clipboard. Paste it anywhere into your template.`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
        });
    };

    // Render Preview HTML with sample values
    const getRenderedPreviewHtml = () => {
        if (!templates || !templates[activeTab]) return '';
        let body = templates[activeTab].body;

        const sampleVars: Record<string, string> = {
            '{logo_url}': shasLogo,
            '{logo_src}': shasLogo,
            '{logo}': shasLogo,
            '{customer_name}': 'Priya Sharma',
            '{order_no}': '#ORD-78A92B',
            '{shipment_no}': 'SHP-104',
            '{courier_name}': 'India Speed Post',
            '{awb_code}': 'SP984102931IN',
            '{tracking_url}': 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx',
            '{product_details}': '22K Gold Bangle Set (x1), StarDiamond Pendant (x1)',
            '{items_table}': `<tr>
              <td style="padding:12px 14px;border-bottom:1px solid #F1E5DF;vertical-align:top;">
                <div style="font-weight:700;color:#3A1400;font-size:13px;line-height:1.4;">StarDiamond Pendant 22K</div>
                <div style="margin-top:4px;">
                  <span style="display:inline-block;background:#F5ECE6;color:#7A4325;font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;letter-spacing:0.5px;">SKU: SH001</span>
                  <div style="font-size:11px;color:#8F5938;margin-top:3px;">✦ <strong>Chain:</strong> Rope (Free)</div>
                </div>
                <div style="font-size:11px;color:#946347;margin-top:3px;">Unit Price: ₹18,000.00</div>
              </td>
              <td style="padding:12px;text-align:center;border-bottom:1px solid #F1E5DF;font-weight:700;color:#461901;vertical-align:middle;font-size:13px;">1</td>
              <td style="padding:12px 14px;text-align:right;border-bottom:1px solid #F1E5DF;font-weight:700;color:#703513;vertical-align:middle;font-size:13px;">₹18,000.00</td>
            </tr>
            <tr>
              <td style="padding:12px 14px;border-bottom:1px solid #F1E5DF;vertical-align:top;">
                <div style="font-weight:700;color:#3A1400;font-size:13px;line-height:1.4;">22K Traditional Antique Gold Bangle Set</div>
                <div style="margin-top:4px;">
                  <span style="display:inline-block;background:#F5ECE6;color:#7A4325;font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px;letter-spacing:0.5px;">SKU: BGL-204</span>
                  <div style="font-size:11px;color:#8F5938;margin-top:3px;">✦ <strong>Add-ons:</strong> Velvet Gift Box (+₹500.00)</div>
                </div>
                <div style="font-size:11px;color:#946347;margin-top:3px;">Unit Price: ₹42,500.00</div>
              </td>
              <td style="padding:12px;text-align:center;border-bottom:1px solid #F1E5DF;font-weight:700;color:#461901;vertical-align:middle;font-size:13px;">1</td>
              <td style="padding:12px 14px;text-align:right;border-bottom:1px solid #F1E5DF;font-weight:700;color:#703513;vertical-align:middle;font-size:13px;">₹43,000.00</td>
            </tr>`,
            '{order_summary_rows}': `<tr style="color:#5C3A2E;font-size:12px;">
              <td colspan="2" style="padding:8px 14px;text-align:right;">Subtotal:</td>
              <td style="padding:8px 14px;text-align:right;font-weight:600;">₹61,000.00</td>
            </tr>
            <tr style="color:#2F855A;font-size:12px;">
              <td colspan="2" style="padding:6px 14px;text-align:right;">
                <span style="background:#E6F4EA;color:#137333;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;margin-right:6px;">PROMO</span>
                Discount Applied:
              </td>
              <td style="padding:6px 14px;text-align:right;font-weight:700;color:#137333;">-₹1,000.00</td>
            </tr>
            <tr style="color:#5C3A2E;font-size:12px;">
              <td colspan="2" style="padding:6px 14px;text-align:right;">Delivery (Express Speed):</td>
              <td style="padding:6px 14px;text-align:right;font-weight:700;color:#2F855A;">FREE</td>
            </tr>
            <tr style="background-color:#FBF4EE;font-weight:700;color:#461901;font-size:14px;border-top:1px solid #EAD8CE;">
              <td colspan="2" style="padding:12px 14px;text-align:right;">Total Amount:</td>
              <td style="padding:12px 14px;text-align:right;color:#8B3E1F;font-size:15px;font-weight:800;">₹60,000.00</td>
            </tr>`,
            '{subtotal_amount}': '₹61,000.00',
            '{discount_amount}': '₹1,000.00',
            '{shipping_fee}': 'FREE',
            '{total_amount}': '₹60,000.00',
            '{shipping_address}': '14, Anna Salai, T Nagar, Chennai, Tamil Nadu - 600017',
            '{order_date}': new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            '{delivery_date}': new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            '{estimated_delivery}': '2 - 3 Business Days',
            '{channel}': 'WhatsApp VIP',
            '{payment_status}': 'Paid (Prepaid)',
            '{delivery_mode}': 'Express Speed Post',
            '{store_name}': form.mail_from_name || 'Shas Jewellery',
            '{phone}': '+91 98410 12345',
            '{email}': form.mail_username || 'shasjewelery@gmail.com',
        };

        for (const [key, val] of Object.entries(sampleVars)) {
            body = body.split(key).join(val);
        }

        return body;
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
                <IconRefresh className="w-8 h-8 animate-spin text-[#8B3E1F]" />
                <p className="text-sm font-semibold text-slate-600">Loading Email & SMTP Settings...</p>
            </div>
        );
    }

    const currentTemplate = templates ? templates[activeTab] : null;

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-[#461901] via-[#632402] to-[#8B3E1F] rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                <div className="absolute right-0 top-0 bottom-0 w-80 bg-radial from-amber-500/10 to-transparent pointer-events-none" />
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="bg-[#C89B5E] text-[#8B3E1F] text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full tracking-wider shadow-xs">
                                Automated Dispatch & Notifications
                            </span>
                            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                Gmail SMTP Active
                            </span>
                        </div>
                        <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
                            <IconMail className="w-7 h-7 text-[#F6D8B8]" />
                            Email Notifications & Templates
                        </h1>
                        <p className="text-xs text-amber-100/80 mt-1 max-w-2xl font-medium leading-relaxed">
                            Configure your Gmail credentials to automatically notify customers via email with tracking links when shipments move, order confirmations when placed, and warm thank you notes on delivery.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleSendTestEmail}
                            disabled={isTesting}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer shadow-xs active:scale-95"
                        >
                            <IconSend className="w-4 h-4 text-amber-300" />
                            <span>{isTesting ? 'Sending...' : 'Test Connection'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={fetchSettings}
                            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                            title="Refresh Settings"
                        >
                            <IconRefresh className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Grid: Left = SMTP Config, Right = Email Templates */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* ── Left Column: SMTP Credentials Form ── */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-[#461901]/10 text-[#461901] flex items-center justify-center font-bold">
                                    <IconLock className="w-4 h-4" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-slate-800">SMTP Credentials</h2>
                                    <p className="text-[11px] text-slate-500">Google Workspace / Gmail App Password</p>
                                </div>
                            </div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                Port {form.mail_port}
                            </span>
                        </div>

                        <form onSubmit={handleSaveSmtp} className="p-5 space-y-4">
                            {/* Gmail Notice Box */}
                            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
                                <IconInfoCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                                <div className="text-[11px] text-amber-900 leading-relaxed">
                                    <strong>Gmail Setup:</strong> Use your primary Gmail address with a <strong>16-digit App Password</strong> generated from your Google Account security settings.
                                </div>
                            </div>

                            {/* Network Firewall Callout */}
                            <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3 flex items-start gap-2.5">
                                <IconInfoCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                                <div className="text-[11px] text-blue-900 leading-relaxed">
                                    <strong>Office Wi-Fi / Firewall Notice:</strong> Corporate and office local networks often block outbound SMTP ports (587 & 465). If connection times out when testing locally, connect your PC to a <strong>Mobile Hotspot</strong>. In production (cPanel/VPS/Cloud hosting), it sends emails automatically without restrictions.
                                </div>
                            </div>

                            {/* Mail Username */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Sender Gmail Address <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="email"
                                        required
                                        value={form.mail_username}
                                        onChange={(e) => setForm({ ...form, mail_username: e.target.value, mail_from_address: e.target.value })}
                                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#8B3E1F] focus:ring-1 focus:ring-[#8B3E1F] font-mono text-slate-800"
                                        placeholder="shasjewelery@gmail.com"
                                    />
                                    <IconMail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                </div>
                            </div>

                            {/* Mail App Password */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Google App Password <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        value={form.mail_password}
                                        onChange={(e) => setForm({ ...form, mail_password: e.target.value })}
                                        className="w-full pl-9 pr-10 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#8B3E1F] focus:ring-1 focus:ring-[#8B3E1F] font-mono text-slate-800"
                                        placeholder="16-character App Password"
                                    />
                                    <IconLock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        {showPassword ? <IconEyeClose className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <span className="text-[10px] text-slate-400 mt-1 block">
                                    Stored securely in database for background mail dispatch.
                                </span>
                            </div>

                            {/* Sender Name */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Sender Display Name
                                </label>
                                <input
                                    type="text"
                                    value={form.mail_from_name}
                                    onChange={(e) => setForm({ ...form, mail_from_name: e.target.value })}
                                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#8B3E1F] focus:ring-1 focus:ring-[#8B3E1F] text-slate-800 font-semibold"
                                    placeholder="Shas Jewellery"
                                />
                            </div>

                            {/* Advanced SMTP Details Toggle */}
                            <div>
                                <button
                                    type="button"
                                    onClick={() => setShowAdvanced(!showAdvanced)}
                                    className="text-xs font-bold text-[#8B3E1F] hover:underline flex items-center gap-1 cursor-pointer pt-1"
                                >
                                    <span>{showAdvanced ? '− Hide Advanced Server Settings' : '+ Show Advanced Server Settings'}</span>
                                </button>
                            </div>

                            {showAdvanced && (
                                <div className="space-y-3 pt-2 border-t border-slate-100">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 mb-1">SMTP Host</label>
                                        <input
                                            type="text"
                                            value={form.mail_host}
                                            onChange={(e) => setForm({ ...form, mail_host: e.target.value })}
                                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-mono"
                                            placeholder="smtp.gmail.com"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Port</label>
                                            <input
                                                type="text"
                                                value={form.mail_port}
                                                onChange={(e) => setForm({ ...form, mail_port: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-mono"
                                                placeholder="587"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Encryption</label>
                                            <select
                                                value={form.mail_encryption}
                                                onChange={(e) => setForm({ ...form, mail_encryption: e.target.value })}
                                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-mono cursor-pointer"
                                            >
                                                <option value="tls">TLS (Port 587)</option>
                                                <option value="ssl">SSL (Port 465)</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Submit & Test Buttons */}
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                                <button
                                    type="button"
                                    onClick={handleSendTestEmail}
                                    disabled={isTesting}
                                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                                >
                                    Send Test Email
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="px-5 py-2 rounded-xl text-xs font-bold bg-[#461901] hover:bg-[#5e2202] text-white shadow-xs transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                                >
                                    <IconChecks className="w-3.5 h-3.5" />
                                    <span>{isSaving ? 'Saving...' : 'Save Credentials'}</span>
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Trigger Automation Status Card */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                            <IconSparkles className="w-4 h-4 text-[#C89B5E]" />
                            Automated Email Triggers Status
                        </h3>
                        <p className="text-xs text-slate-500">
                            Automatic email dispatches configured across the application:
                        </p>

                        <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <IconShoppingBag className="w-4 h-4 text-[#8B3E1F]" />
                                    <span className="text-xs font-bold text-slate-800">Order Created / Confirmed</span>
                                </div>
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Active
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <IconTruck className="w-4 h-4 text-blue-600" />
                                    <span className="text-xs font-bold text-slate-800">Shipment Dispatched (Moved)</span>
                                </div>
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                    With Tracking Link
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <IconChecks className="w-4 h-4 text-emerald-600" />
                                    <span className="text-xs font-bold text-slate-800">Order Delivered</span>
                                </div>
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Thank You Note
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Right Column: Email Template Designer & Live Preview ── */}
                <div className="lg:col-span-7 space-y-4">
                    {/* Template Tab Navigation */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-xs flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab('shipment_dispatched')}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'shipment_dispatched'
                                    ? 'bg-[#461901] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <IconTruck className="w-4 h-4" />
                            <span>1. Shipment Dispatched (Tracking)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('order_created')}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'order_created'
                                    ? 'bg-[#461901] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <IconShoppingBag className="w-4 h-4" />
                            <span>2. Order Confirmed</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('order_delivered')}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'order_delivered'
                                    ? 'bg-[#461901] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            <IconChecks className="w-4 h-4" />
                            <span>3. Order Delivered (Thank You)</span>
                        </button>
                    </div>

                    {currentTemplate && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                            {/* Template Header & Switch View */}
                            <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-sm font-bold text-slate-800">{currentTemplate.name}</h3>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={currentTemplate.enabled}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setTemplates((prev: any) => ({
                                                        ...prev,
                                                        [activeTab]: { ...prev[activeTab], enabled: checked },
                                                    }));
                                                }}
                                                className="sr-only peer"
                                            />
                                            <div className="w-8 h-4.5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-emerald-600"></div>
                                        </label>
                                    </div>
                                    <p className="text-[11px] text-slate-500 mt-0.5">{currentTemplate.description}</p>
                                </div>

                                {/* Editor / Preview Toggle */}
                                <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('preview')}
                                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            viewMode === 'preview'
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Live Preview
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('editor')}
                                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            viewMode === 'editor'
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        HTML Code Editor
                                    </button>
                                </div>
                            </div>

                            <div className="p-5 space-y-4">
                                {/* Email Subject Field */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Email Subject Line
                                    </label>
                                    <input
                                        type="text"
                                        value={currentTemplate.subject}
                                        onChange={(e) => {
                                            const sub = e.target.value;
                                            setTemplates((prev: any) => ({
                                                ...prev,
                                                [activeTab]: { ...prev[activeTab], subject: sub },
                                            }));
                                        }}
                                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#8B3E1F] focus:ring-1 focus:ring-[#8B3E1F] text-slate-800 font-semibold"
                                        placeholder="Subject line with {order_no}..."
                                    />
                                </div>

                                {/* Variable Chips Pill Box */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                            Available Placeholders (Click to copy / insert)
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {Object.entries(currentTemplate.variables).map(([variable, desc]) => (
                                            <button
                                                key={variable}
                                                type="button"
                                                onClick={() => handleInsertVariable(variable)}
                                                title={desc}
                                                className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-[#8B3E1F] border border-amber-200/80 rounded-lg text-[10.5px] font-mono font-semibold transition cursor-pointer select-none"
                                            >
                                                {variable}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Body View: Editor OR Live Preview */}
                                {viewMode === 'editor' ? (
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            HTML Template Body
                                        </label>
                                        <textarea
                                            rows={16}
                                            value={currentTemplate.body}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setTemplates((prev: any) => ({
                                                    ...prev,
                                                    [activeTab]: { ...prev[activeTab], body: val },
                                                }));
                                            }}
                                            className="w-full p-3 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:border-[#8B3E1F] focus:ring-1 focus:ring-[#8B3E1F] text-slate-800 bg-slate-50/50 leading-relaxed resize-y"
                                        />
                                    </div>
                                ) : (
                                    <div>
                                        <div className="flex items-center justify-between mb-1 text-slate-500 text-[11px]">
                                            <span>Simulated Inbox Preview:</span>
                                            <span className="italic">Sample Patron: Priya Sharma</span>
                                        </div>
                                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-inner bg-slate-100 max-h-[500px] overflow-y-auto">
                                            <iframe
                                                title="Email Preview"
                                                srcDoc={getRenderedPreviewHtml()}
                                                className="w-full min-h-[500px] border-none bg-white"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Template Action Buttons */}
                                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                    <button
                                        type="button"
                                        onClick={handleResetTemplate}
                                        disabled={isSaving}
                                        className="px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl transition cursor-pointer"
                                    >
                                        Restore Default Design
                                    </button>

                                    <div className="flex items-center gap-2.5">
                                        <button
                                            type="button"
                                            onClick={handleSendTestEmail}
                                            className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer flex items-center gap-1.5"
                                        >
                                            <IconSend className="w-3.5 h-3.5 text-slate-500" />
                                            <span>Send Sample to Email</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleSaveActiveTemplate}
                                            disabled={isSaving}
                                            className="px-5 py-2 text-xs font-bold bg-[#461901] hover:bg-[#5e2202] text-white rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5 active:scale-95"
                                        >
                                            <IconChecks className="w-3.5 h-3.5" />
                                            <span>{isSaving ? 'Saving Template...' : 'Save Template'}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EmailSettings;
