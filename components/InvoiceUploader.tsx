import React, { useCallback, useState } from 'react';
import { UploadIcon } from './Icons';

interface InvoiceUploaderProps {
    onFileUpload: (files: File[]) => void;
    disabled: boolean;
}

const InvoiceUploader: React.FC<InvoiceUploaderProps> = ({ onFileUpload, disabled }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            onFileUpload(Array.from(event.target.files));
            event.target.value = ''; // Reset input
        }
    };

    const handleDragEvents = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragging(true);
        } else if (e.type === 'dragleave') {
            setIsDragging(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFileUpload(Array.from(e.dataTransfer.files));
        }
    }, [onFileUpload]);

    return (
        <div className="mx-auto max-w-4xl rounded-xl border-2 border-dashed border-gray-300 bg-white p-8 text-center transition-all duration-300 hover:border-blue-500 hover:bg-blue-50">
            <label
                htmlFor="file-upload"
                onDragEnter={handleDragEvents}
                onDragOver={handleDragEvents}
                onDragLeave={handleDragEvents}
                onDrop={handleDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-lg p-6 transition-colors ${
                    isDragging ? 'bg-blue-100' : ''
                } ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
            >
                <UploadIcon className="h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-lg font-semibold text-gray-700">Drop your receipts here or click to browse</h3>
                <p className="mt-1 text-sm text-gray-500">Supports: JPG, PNG (You can select multiple files)</p>
                <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    className="sr-only"
                    onChange={handleFileChange}
                    accept="image/png, image/jpeg"
                    disabled={disabled}
                    multiple
                />
            </label>
        </div>
    );
};

export default InvoiceUploader;