import { useState, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';

export type UsePinnedRecordsOptions<T> = {
    storageKey: string;
    getId: (row: T) => string;
    labelSingular?: string;
    labelPlural?: string;
};

export function usePinnedRecords<T>({
    storageKey,
    getId,
    labelSingular = 'item',
    labelPlural = 'items',
}: UsePinnedRecordsOptions<T>) {
    const [pinnedIds, setPinnedIds] = useState<(string | number)[]>(() => {
        try {
            const raw = localStorage.getItem(storageKey);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    const [showPinnedOnly, setShowPinnedOnly] = useState(false);

    const handlePinnedChange = useCallback(
        (ids: (string | number)[]) => {
            const normalized = Array.from(new Set(ids.map((id) => String(id))));
            setPinnedIds(normalized);
            try {
                localStorage.setItem(storageKey, JSON.stringify(normalized));
            } catch (e) {
                console.error('Failed to persist pinned records:', e);
            }
            if (normalized.length === 0) {
                setShowPinnedOnly(false);
            }
        },
        [storageKey]
    );

    const pinnedSet = useMemo(() => new Set(pinnedIds.map((id) => String(id))), [pinnedIds]);

    const isPinned = useCallback(
        (row: T): boolean => {
            const id = getId(row);
            return Boolean(id && pinnedSet.has(String(id)));
        },
        [getId, pinnedSet]
    );

    const pinSelected = useCallback(
        (rows: T[]) => {
            if (!rows || rows.length === 0) return;
            const ids = rows.map(getId).filter(Boolean);
            const merged = Array.from(new Set([...ids, ...pinnedIds.map(String)]));
            handlePinnedChange(merged);
            Swal.fire({
                icon: 'success',
                title: `${ids.length} ${ids.length === 1 ? labelSingular : labelPlural} pinned`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 1800,
            });
        },
        [getId, pinnedIds, handlePinnedChange, labelSingular, labelPlural]
    );

    const unpinSelected = useCallback(
        (rows: T[]) => {
            if (!rows || rows.length === 0) return;
            const targetSet = new Set(rows.map(getId).filter(Boolean));
            const next = pinnedIds.filter((id) => !targetSet.has(String(id)));
            handlePinnedChange(next);
            Swal.fire({
                icon: 'info',
                title: `${targetSet.size} ${targetSet.size === 1 ? labelSingular : labelPlural} unpinned`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 1800,
            });
        },
        [getId, pinnedIds, handlePinnedChange, labelSingular, labelPlural]
    );

    const clearAllPins = useCallback(() => {
        handlePinnedChange([]);
        setShowPinnedOnly(false);
    }, [handlePinnedChange]);

    return {
        pinnedIds,
        pinnedSet,
        pinnedCount: pinnedIds.length,
        showPinnedOnly,
        setShowPinnedOnly,
        handlePinnedChange,
        isPinned,
        pinSelected,
        unpinSelected,
        clearAllPins,
    };
}

