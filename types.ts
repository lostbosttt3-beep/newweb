// types.ts
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface InvoiceItem {
  id: string;
  itemNo: string;
  productName: string;
  pieces: string;
  quantity: string;
  totalQuantity: string;
  itemBbox: BoundingBox;
}

export interface Invoice {
  id: string;
  fileName: string;
  originalImage: {
      url: string;
      width: number;
      height: number;
  };
  items: InvoiceItem[];
}

export interface GeminiResponse {
  items: Omit<InvoiceItem, 'id'>[];
}
