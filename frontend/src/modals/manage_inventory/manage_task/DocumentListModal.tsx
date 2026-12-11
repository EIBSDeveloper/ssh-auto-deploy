// DocumentListModal.tsx
import { useState } from 'react';
import Modal from "../../../components/Modals";
import { toast } from 'react-toastify';

interface Document {
    id: number;
    document_name: string;
    document_path: string;
    document_type: string;
    file_size: number;
    document_url: string;
    created_at: string;
    upload_type?: string;
}

interface Props {
    open: boolean;
    onClose: () => void;
    documents: Document[];
    taskName: string;
}

const DocumentListModal = ({ open, onClose, documents, taskName }: Props) => {
    const [downloading, setDownloading] = useState<number | null>(null);

    const formatFileSize = (bytes: number) => {
        if (!bytes || bytes === 0) return 'Unknown size';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const getFileIcon = (document: Document) => {
        const type = document.document_type?.toLowerCase() || '';
        if (type.includes('pdf')) return '📄';
        if (type.includes('doc') || type.includes('word')) return '📝';
        if (type.includes('xls') || type.includes('sheet')) return '📊';
        if (type.includes('ppt') || type.includes('powerpoint')) return '📽️';
        if (type.includes('jpg') || type.includes('jpeg') || type.includes('png') || type.includes('gif')) return '🖼️';
        return '📎';
    };

    const getFileColor = (document: Document) => {
        const type = document.document_type?.toLowerCase() || '';
        if (type.includes('pdf')) return 'border-red-200 bg-red-50';
        if (type.includes('doc') || type.includes('word')) return 'border-blue-200 bg-blue-50';
        if (type.includes('xls') || type.includes('sheet')) return 'border-green-200 bg-green-50';
        if (type.includes('ppt') || type.includes('powerpoint')) return 'border-orange-200 bg-orange-50';
        if (type.includes('jpg') || type.includes('jpeg') || type.includes('png') || type.includes('gif')) return 'border-purple-200 bg-purple-50';
        return 'border-gray-200 bg-gray-50';
    };

    const handleDownload = async (document: Document) => {
        setDownloading(document.id);
        try {
            // If document_url is available, open in new tab
            if (document.document_url) {
                window.open(document.document_url, '_blank');
            } else {
                toast.warning('Document URL not available');
            }
        } catch (error) {
            console.error('Error downloading document:', error);
            toast.error('Failed to download document');
        } finally {
            setDownloading(null);
        }
    };

    const getUploadTypeLabel = (type?: string) => {
        if (type === 'created') return 'Created by Admin';
        if (type === 'submitted') return 'Submitted by Staff';
        return 'Unknown';
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Documents - ${taskName}`}
            maxWidth="max-w-2xl"
            footer={
                <button
                    onClick={onClose}
                    className="btn btn-outline-secondary"
                    type="button"
                >
                    Close
                </button>
            }
        >
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">
                        {documents.length} document(s) attached
                    </p>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        Total: {documents.length}
                    </span>
                </div>

                <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                    {documents.map((doc) => (
                        <div
                            key={doc.id}
                            className={`flex items-center justify-between p-4 border rounded-lg mb-2 ${getFileColor(doc)}`}
                        >
                            <div className="flex items-center space-x-4 flex-1 min-w-0">
                                <div className="text-3xl flex-shrink-0">
                                    {getFileIcon(doc)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                        {doc.document_name}
                                    </p>
                                    <div className="flex items-center space-x-2 mt-1">
                                        <p className="text-xs text-gray-500">
                                            {formatFileSize(doc.file_size)}
                                        </p>
                                        <span className="text-xs text-gray-300">•</span>
                                        <p className="text-xs text-gray-500">
                                            {doc.document_type?.toUpperCase()}
                                        </p>
                                        {doc.upload_type && (
                                            <>
                                                <span className="text-xs text-gray-300">•</span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full ${
                                                    doc.upload_type === 'created'
                                                        ? 'bg-blue-100 text-blue-700'
                                                        : 'bg-green-100 text-green-700'
                                                }`}>
                                                    {getUploadTypeLabel(doc.upload_type)}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    {doc.created_at && (
                                        <p className="text-xs text-gray-400 mt-1">
                                            Uploaded: {new Date(doc.created_at).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={() => handleDownload(doc)}
                                disabled={downloading === doc.id}
                                className="ml-4 flex-shrink-0 px-3 py-2 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors flex items-center space-x-1 border border-blue-200"
                            >
                                {downloading === doc.id ? (
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                                ) : (
                                    <>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                        </svg>
                                        <span>Download</span>
                                    </>
                                )}
                            </button>
                        </div>
                    ))}
                </div>

                {documents.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                        <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="mt-2">No documents attached</p>
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default DocumentListModal;
