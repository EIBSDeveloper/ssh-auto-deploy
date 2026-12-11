// modals/HRPolicyModal.tsx
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

interface HRPolicyModalProps {
    open: boolean;
    onClose: () => void;
    onAccept: () => void;
    policyContent: string;
}

const HRPolicyModal: React.FC<HRPolicyModalProps> = ({
    open,
    onClose,
    onAccept,
    policyContent
}) => {
    const [loading, setLoading] = useState(false);
    const [isChecked, setIsChecked] = useState(false);
    const [scrolledToBottom, setScrolledToBottom] = useState(false);

    useEffect(() => {
        if (open) {
            setIsChecked(false);
            setScrolledToBottom(false);
        }
    }, [open]);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        if (scrollTop + clientHeight >= scrollHeight - 10) {
            setScrolledToBottom(true);
        }
    };

    const handleAccept = async () => {
        if (!isChecked) {
            toast.warning('Please check the box to confirm you have read the policy');
            return;
        }

        if (!scrolledToBottom) {
            toast.warning('Please scroll to the bottom of the policy');
            return;
        }

        setLoading(true);
        try {
            await onAccept();
            toast.success('HR Policy accepted successfully');
        } catch (error) {
            toast.error('Failed to accept HR Policy');
        } finally {
            setLoading(false);
        }
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[92vh] flex flex-col">
                <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">HR Policy</h2>
                            <p className="text-sm text-gray-500">Please read the policy carefully before accepting</p>
                        </div>
                    </div>
                </div>

                <div
                    className="flex-1 overflow-y-auto p-8"
                    onScroll={handleScroll}
                    style={{ maxHeight: 'calc(92vh - 250px)' }}
                >
                    <div className="prose prose-sm max-w-none">
                        {policyContent ? (
                            <div dangerouslySetInnerHTML={{ __html: policyContent }} />
                        ) : (
                            <div className="text-gray-500 text-center py-12">
                                <p className="text-lg">No policy content available</p>
                            </div>
                        )}
                    </div>

                    {!scrolledToBottom && policyContent && (
                        <div className="sticky bottom-0 left-0 right-0 p-4 text-center bg-gradient-to-t from-white via-white/80 to-transparent">
                            <div className="animate-bounce flex items-center justify-center gap-2 text-sm text-gray-400">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                </svg>
                                Scroll to read the complete policy
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-6 border-t border-gray-200 bg-gray-50/80 rounded-b-2xl">
                    <div className="flex items-start gap-3 mb-4">
                        <input
                            type="checkbox"
                            id="hrPolicyCheck"
                            checked={isChecked}
                            onChange={(e) => setIsChecked(e.target.checked)}
                            className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                            disabled={!scrolledToBottom}
                        />
                        <label htmlFor="hrPolicyCheck" className={`text-sm ${!scrolledToBottom ? 'text-gray-400' : 'text-gray-700'}`}>
                            I have read and understood the HR Policy. I agree to comply with all
                            the terms and conditions mentioned above.
                            {!scrolledToBottom && (
                                <span className="text-xs text-gray-400 block mt-1">
                                    ⚠️ Please scroll to the bottom to enable this option
                                </span>
                            )}
                            {scrolledToBottom && (
                                <span className="text-xs text-green-600 block mt-1">
                                    ✅ You have scrolled to the bottom
                                </span>
                            )}
                        </label>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            onClick={handleAccept}
                            disabled={loading || !isChecked || !scrolledToBottom}
                            className={`
                                px-8 py-2.5 rounded-lg font-semibold transition-all flex items-center gap-2
                                ${loading || !isChecked || !scrolledToBottom
                                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-primary text-white hover:bg-primary-dark shadow-lg shadow-primary/30 hover:shadow-xl transform hover:-translate-y-0.5'
                                }
                            `}
                        >
                            {loading ? (
                                <>
                                    <svg className="inline w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    Accept & Continue
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HRPolicyModal;
