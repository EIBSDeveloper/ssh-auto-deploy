// modals/HRPolicyModal.tsx
import React, { useState } from 'react';

interface HRPolicyModalProps {
    open: boolean;
    onClose: () => void;
    policyContent: string;
}

const PolicyModal: React.FC<HRPolicyModalProps> = ({
    open,
    onClose,
    policyContent
}) => {
    const [scrolledToBottom, setScrolledToBottom] = useState(false);

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        if (scrollTop + clientHeight >= scrollHeight - 10) {
            setScrolledToBottom(true);
        }
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[92vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">HR Policy</h2>
                            <p className="text-sm text-gray-500">Please read the policy carefully</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-full"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div
                    className="flex-1 overflow-y-auto p-8"
                    onScroll={handleScroll}
                    style={{ maxHeight: 'calc(92vh - 220px)' }}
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
                </div>

                {/* Footer - Simple with just Close button and default checked */}
                <div className="p-6 border-t border-gray-200 bg-gray-50/80 rounded-b-2xl">
                    <div className="flex items-start gap-3 mb-4">
                        <input
                            type="checkbox"
                            id="hrPolicyCheck"
                            checked={true}
                            disabled={true}
                            className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-not-allowed opacity-70"
                        />
                        <label htmlFor="hrPolicyCheck" className="text-sm text-gray-700">
                            I have read and understood the HR Policy. I agree to comply with all
                            the terms and conditions mentioned above.
                        </label>
                    </div>

                    <div className="flex justify-end">
                        <button
                            onClick={onClose}
                            className="px-6 py-2.5 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark shadow-lg shadow-primary/30 hover:shadow-xl transition-all transform hover:-translate-y-0.5"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PolicyModal;
