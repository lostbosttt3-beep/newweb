import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Invoice, InvoiceItem } from './types';
import { processInvoice } from './services/geminiService';
import { fileToBase64 } from './utils/imageUtils';
import { scanDocument } from './utils/docScanner';
import { initDB, getInvoicesFromDB, addInvoiceToDB } from './utils/db';
import Header from './components/Header';
import InvoiceUploader from './components/InvoiceUploader';
import InteractiveInvoiceViewer from './components/InteractiveInvoiceViewer';
import Loader from './components/Loader';
import { ErrorIcon, CheckCircleIcon } from './components/Icons';

const App: React.FC = () => {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [isScanning, setIsScanning] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [highlightedItems, setHighlightedItems] = useState<{ invoiceId: string; items: InvoiceItem[] } | null>(null);
    
    useEffect(() => {
        const loadData = async () => {
            await initDB();
            const storedInvoices = await getInvoicesFromDB();
            setInvoices(storedInvoices.sort((a, b) => b.id.localeCompare(a.id))); // Show newest first
            setIsLoading(false);
        };
        loadData();
    }, []);

    const handleFileUpload = useCallback(async (files: File[]) => {
        setIsProcessing(true);
        setError(null);
        setHighlightedItems(null);
        
        const newInvoices: Invoice[] = [];
        let processingError: string | null = null;

        for (const file of files) {
            try {
                const originalBase64 = await fileToBase64(file);

                setIsScanning(true);
                const scannedBase64 = await scanDocument(originalBase64);
                setIsScanning(false);
                
                const image = new Image();
                image.src = scannedBase64;
                await new Promise<void>((resolve, reject) => {
                    image.onload = () => resolve();
                    image.onerror = (err) => reject(new Error('Failed to load scanned image.'));
                });
                
                const geminiResult = await processInvoice(scannedBase64);
                
                const timestamp = Date.now();
                const processedItems = geminiResult.items.map((item, index) => ({
                    ...item,
                    id: `${timestamp}-${file.name}-${item.itemNo}-${index}`,
                }));

                const newInvoice: Invoice = {
                    id: `invoice-${timestamp}-${file.name}`,
                    fileName: file.name,
                    originalImage: {
                        url: scannedBase64,
                        width: image.naturalWidth,
                        height: image.naturalHeight,
                    },
                    items: processedItems,
                };

                await addInvoiceToDB(newInvoice);
                newInvoices.push(newInvoice);
            } catch (err) {
                console.error(`Processing failed for file: ${file.name}`, err);
                processingError = `Failed to process "${file.name}". The document might be unclear or not a valid invoice.`;
                break; // Stop on the first error
            }
        }
        
        setInvoices(prev => [...newInvoices, ...prev]);

        if (processingError) {
            setError(processingError);
        }

        setIsProcessing(false);
        setIsScanning(false);
    }, []);

    const allItems = useMemo(() => 
        invoices.flatMap(inv => inv.items.map(item => ({ id: item.id, itemNo: item.itemNo }))), 
    [invoices]);

    const handleSearch = useCallback((itemNo: string) => {
        if (!itemNo) {
            setHighlightedItems(null);
            return;
        }

        for (const invoice of invoices) {
            const foundItems = invoice.items.filter(item => item.itemNo.toLowerCase() === itemNo.toLowerCase());
            if (foundItems.length > 0) {
                setHighlightedItems({ invoiceId: invoice.id, items: foundItems });
                return;
            }
        }
        setHighlightedItems(null); // Clear if no items found
    }, [invoices]);

    const handleClear = useCallback(() => {
        setHighlightedItems(null);
        setSearchTerm('');
    }, []);
    
    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-800 flex flex-col">
            <Header 
                allItems={allItems} 
                onSearch={handleSearch}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onClear={handleClear}
            />
            <main className="container mx-auto p-4 md:p-8 flex-grow">
                <InvoiceUploader onFileUpload={handleFileUpload} disabled={isProcessing} />

                {isLoading && <Loader message="Loading app..." />}
                {isScanning && <Loader message="Cleaning up image... Applying document scanner." />}
                {isProcessing && !isScanning && !isLoading && <Loader message="AI is analyzing your document(s)... Please wait." />}
                
                {error && (
                    <div className="mt-8 flex items-center justify-center gap-3 rounded-lg bg-red-100 p-4 text-center text-red-700">
                       <ErrorIcon className="h-6 w-6"/> <span>{error}</span>
                    </div>
                )}

                {invoices.length > 0 && !isProcessing && !isLoading && !error && (
                     <div className="mt-8 flex items-center justify-center gap-3 rounded-lg bg-green-100 p-4 text-center text-green-700">
                        <CheckCircleIcon className="h-6 w-6"/>
                        <span>Processing successful! Use the search bar to find items on your invoice.</span>
                    </div>
                )}

                <div className="mt-8 space-y-12">
                    {invoices.map(invoice => (
                        <div key={invoice.id} className="overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-gray-900/5">
                            <div className="p-4 bg-slate-100 border-b border-slate-200">
                                <h2 className="text-lg font-semibold text-gray-800">Invoice: <span className="font-normal text-gray-600">{invoice.fileName}</span></h2>
                            </div>
                            <InteractiveInvoiceViewer
                                invoice={invoice}
                                highlightedItems={highlightedItems?.invoiceId === invoice.id ? highlightedItems.items : null}
                            />
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
};

export default App;