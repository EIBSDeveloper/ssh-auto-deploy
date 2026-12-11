import { useRef, useState } from "react";
import IconUpload from "./Icon/IconUpload";

interface Props {
    value: File | null;
    onChange: (file: File | null) => void;
    accept?: string;
    maxSize?: number;
    disabled?: boolean;
}

const FileDropzone = ({ value, onChange, accept = "*" }: Props) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleFile = (file: File | null) => {
        onChange(file);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];

            // Check file type if accept is provided
            if (accept && accept !== "*") {
                const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
                const acceptedTypes = accept.split(',').map(type => type.trim().toLowerCase());

                if (!acceptedTypes.includes(fileExtension)) {
                    alert(`Please upload files with these extensions: ${accept}`);
                    return;
                }
            }

            handleFile(file);
        }
    };

    const handleClick = () => {
        inputRef.current?.click();
    };

    return (
        <div
            onClick={handleClick}
            onDragOver={handleDragOver}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition
                ${isDragging
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:bg-gray-50'
                }
                ${value ? 'border-green-500 bg-green-50' : ''}
            `}
        >
            <input
                ref={inputRef}
                type="file"
                accept={accept}
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    handleFile(file);
                    e.target.value = ''; // Reset so same file can be uploaded again
                }}
            />

            <div className="flex flex-col items-center gap-2">
                <IconUpload />

                {!value ? (
                    <>
                        <p className="text-sm text-gray-600">
                            Drag & drop file here or click to upload
                        </p>
                        <span className="text-xs text-gray-400">
                            {accept !== "*" ? accept : "All files"} supported
                        </span>
                    </>
                ) : (
                    <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-green-600">
                            {value.name}
                        </span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleFile(null);
                                if (inputRef.current) {
                                    inputRef.current.value = '';
                                }
                            }}
                            className="text-red-500 hover:text-red-700 text-sm font-medium"
                        >
                            Remove
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FileDropzone;
