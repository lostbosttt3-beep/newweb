import React, { useEffect, useRef, useState } from 'react';
import { Invoice, InvoiceItem } from '../types';

interface InteractiveInvoiceViewerProps {
    invoice: Invoice;
    highlightedItems: InvoiceItem[] | null;
}

const style = document.createElement('style');
style.innerHTML = `
    @keyframes flash-highlight {
        0%, 100% {
            background-color: rgba(59, 130, 246, 0);
            border-color: rgba(59, 130, 246, 0);
        }
        25%, 75% {
            background-color: rgba(59, 130, 246, 0.4);
            border-color: #3B82F6; /* blue-500 */
        }
    }
    .flash-animation {
        animation: flash-highlight 1s ease-in-out 2; /* Run animation twice over 2 seconds */
    }
`;
document.head.appendChild(style);

const InteractiveInvoiceViewer: React.FC<InteractiveInvoiceViewerProps> = ({ invoice, highlightedItems }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const [flashingItems, setFlashingItems] = useState<InvoiceItem[] | null>(null);

    // Effect to manage the flashing animation
    useEffect(() => {
        if (highlightedItems && highlightedItems.length > 0) {
            setFlashingItems(highlightedItems);
            const timer = setTimeout(() => {
                setFlashingItems(null);
            }, 2000); // Highlight lasts for 2 seconds
            return () => clearTimeout(timer);
        }
    }, [highlightedItems]);

    // Effect to scroll to the highlighted item
    useEffect(() => {
        if (highlightedItems && highlightedItems.length > 0 && containerRef.current && imageRef.current) {
            const firstItem = highlightedItems[0];
            const imageRect = imageRef.current.getBoundingClientRect();
            
            const scale = imageRect.width / invoice.originalImage.width;
            
            const itemTopOnImage = firstItem.itemBbox.y * scale;
            const itemHeightOnImage = firstItem.itemBbox.height * scale;

            const containerTopAbsolute = containerRef.current.getBoundingClientRect().top + window.scrollY;
            
            const itemCenterAbsolute = containerTopAbsolute + itemTopOnImage + (itemHeightOnImage / 2);

            const targetScrollY = itemCenterAbsolute - (window.innerHeight / 2);

            window.scrollTo({
                top: targetScrollY,
                behavior: 'smooth',
            });
        }
    }, [highlightedItems, invoice.originalImage.width]);

    return (
        <div 
            ref={containerRef}
            className="relative w-full overflow-auto bg-slate-200 p-4 md:p-8"
        >
            <img
                ref={imageRef}
                src={invoice.originalImage.url}
                alt={`Invoice ${invoice.fileName}`}
                className="mx-auto h-auto max-w-full shadow-md"
            />
            {flashingItems && imageRef.current && (
                flashingItems.map(item => {
                    const imageRect = imageRef.current!.getBoundingClientRect();
                    const scale = imageRect.width / invoice.originalImage.width;
                    const style: React.CSSProperties = {
                        position: 'absolute',
                        top: `${item.itemBbox.y * scale}px`,
                        left: `${item.itemBbox.x * scale}px`,
                        width: `${item.itemBbox.width * scale}px`,
                        height: `${item.itemBbox.height * scale}px`,
                        pointerEvents: 'none',
                        borderRadius: '4px',
                    };
                    return <div key={item.id} style={style} className="flash-animation" />;
                })
            )}
        </div>
    );
};

export default InteractiveInvoiceViewer;