import { GoogleGenAI, Type } from "@google/genai";
import { GeminiResponse } from '../types';

export const processInvoice = async (base64Image: string): Promise<GeminiResponse> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const promptText = `Analyze this image of a product inventory sheet. Extract the data from the table into a JSON object.
The table has columns: '货号' (itemNo), '图片' (productImage), '品名规格' (productName), '件数' (pieces), '数量' (quantity), '总数量' (totalQuantity).

For each row in the table:
1. Extract the text for 'itemNo', 'productName', 'pieces', 'quantity', and 'totalQuantity'.
2. Provide a precise pixel bounding box (x, y, width, height) for the ENTIRE ROW, relative to the top-left corner of the uploaded image. This box should encompass all cells for that specific item.

The final output must be a JSON object that strictly validates against the provided schema, under a key named "items".
`;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: 'image/jpeg',
                            data: base64Image.split(',')[1], // remove the data URL prefix
                        },
                    },
                    { text: promptText },
                ],
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        items: {
                            type: Type.ARRAY,
                            description: "An array of items from the invoice table.",
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    itemNo: { type: Type.STRING, description: "Item Number, e.g., AL-1-6ML" },
                                    productName: { type: Type.STRING, description: "Product name and specifications" },
                                    pieces: { type: Type.STRING, description: "Number of pieces/packages" },
                                    quantity: { type: Type.STRING, description: "Quantity per piece/package" },
                                    totalQuantity: { type: Type.STRING, description: "Total quantity" },
                                    itemBbox: {
                                        type: Type.OBJECT,
                                        description: "Bounding box for the entire item row.",
                                        properties: {
                                            x: { type: Type.INTEGER },
                                            y: { type: Type.INTEGER },
                                            width: { type: Type.INTEGER },
                                            height: { type: Type.INTEGER }
                                        },
                                        required: ["x", "y", "width", "height"]
                                    },
                                },
                                required: ["itemNo", "productName", "pieces", "quantity", "totalQuantity", "itemBbox"]
                            }
                        }
                    },
                    required: ["items"]
                },
            },
        });
        
        const jsonText = response.text.trim();
        const parsedResponse = JSON.parse(jsonText) as GeminiResponse;

        if (!parsedResponse.items || !Array.isArray(parsedResponse.items)) {
            throw new Error("Invalid response format from Gemini API. 'items' array not found.");
        }
        return parsedResponse;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to get a valid response from the AI model.");
    }
};
