// src/utils/hashId.ts
import Hashids from 'hashids';

const hashids = new Hashids('your-salt-key-here-change-this-in-production', 10);

export const encodeId = (id: number): string => {
    return hashids.encode(id);
};

export const decodeId = (hashId: string): number | null => {
    try {
        const decoded = hashids.decode(hashId);
        if (decoded && decoded.length > 0) {
            return Number(decoded[0]);
        }
        return null;
    } catch (error) {
        console.error('Error decoding ID:', error);
        return null;
    }
};
