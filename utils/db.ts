import { Invoice } from '../types';

const DB_NAME = 'SmartInventoryDB';
const DB_VERSION = 1;
const STORE_NAME = 'invoices';

let db: IDBDatabase;

export const initDB = (): Promise<boolean> => {
    return new Promise((resolve, reject) => {
        if (db) return resolve(true);

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('Error opening DB');
            reject(false);
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(true);
        };

        request.onupgradeneeded = (event) => {
            const dbInstance = (event.target as IDBOpenDBRequest).result;
            if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
                dbInstance.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
    });
};

export const getInvoicesFromDB = (): Promise<Invoice[]> => {
    return new Promise((resolve, reject) => {
        if (!db) return reject('DB not initialized');
        const transaction = db.transaction(STORE_NAME, 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result || []);
        };

        request.onerror = () => {
            console.error('Error getting invoices:', request.error);
            reject(request.error);
        };
    });
};

export const addInvoiceToDB = (invoice: Invoice): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!db) return reject('DB not initialized');
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.add(invoice);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Error adding invoice:', request.error);
            reject(request.error);
        };
    });
};

export const updateInvoiceInDB = (invoice: Invoice): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!db) return reject('DB not initialized');
        const transaction = db.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.put(invoice);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Error updating invoice:', request.error);
            reject(request.error);
        };
    });
};
