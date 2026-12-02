import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import { ColumnSelector } from '../components/common';
import {
    getCmsListJsonMeta,
    lv_LoadDataAPI,
    saveLocalCmsTablePreferences,
    subscribeCmsListJsonMeta,
    setCmsActivePagination,
    updateCmsListJsonMetaPreferences,
} from '../services/apiServices';
import useBackendColumnManager, { buildDisplayColumnsFromBackend } from './useBackendColumnManager';

const getColumnKey = (column) => column?.key || column?.dataIndex;

export default function useCmsTableColumns({
    tableName,
    prefTable,
    columns,
    requiredKeys = ['lv001'],
    onReload,
    pageSize = 20,
    currentPage = 1,
    userID,
    hasQuickRow = true,
    normalizeSerialNumber = true,
    backendFieldList = null,
    reloadUseListJson = !String(tableName || '').startsWith('wb_'),
}) {
    const [meta, setMeta] = useState(() => getCmsListJsonMeta(tableName, prefTable || tableName));

    const [localPageSize, setLocalPageSize] = useState(pageSize);
    const [localCurrentPage, setLocalCurrentPage] = useState(currentPage);
    const requestedPaginationRef = useRef(null);

    useEffect(() => {
        const curPage = meta?.curPage || currentPage || 1;
        const maxRows = meta?.maxRows || pageSize || 20;
        const requested = requestedPaginationRef.current;
        if (
            requested &&
            (Number(requested.curPage) !== Number(curPage) || Number(requested.maxRows) !== Number(maxRows))
        ) {
            return;
        }
        requestedPaginationRef.current = null;
        setLocalCurrentPage(curPage);
        setLocalPageSize(maxRows);
        setCmsActivePagination(tableName, prefTable || tableName, { curPage, maxRows });
    }, [meta, tableName, prefTable, currentPage, pageSize]);

    useEffect(() => {
        const refreshMeta = () => {
            setMeta(getCmsListJsonMeta(tableName, prefTable || tableName));
        };

        refreshMeta();
        return subscribeCmsListJsonMeta(refreshMeta);
    }, [prefTable, tableName]);

    const normalizedColumns = useMemo(
        () => columns.map((column, index) => ({ ...column, __sourceIndex: index })),
        [columns],
    );

    const sttColumn = useMemo(
        () => normalizedColumns.find((column) => getColumnKey(column) === 'stt'),
        [normalizedColumns],
    );

    const dataColumns = useMemo(
        () => normalizedColumns.filter((column) => getColumnKey(column) !== 'stt'),
        [normalizedColumns],
    );

    const activeFieldList = useMemo(() => {
        if (backendFieldList) return backendFieldList;
        return meta?.fieldList ? meta.fieldList.split(',').map((item) => item.trim()) : null;
    }, [backendFieldList, meta?.fieldList]);

    const {
        hiddenKeys,
        toggleableColumns,
        columnOrder,
        columnOrderValues,
        sortOrder,
        sortFieldOrder,
        sortFieldOptions,
        createPreferencePayload,
    } = useBackendColumnManager({
        allColumns: dataColumns,
        backendColumns: meta?.columns || [],
        backendOrderList: meta?.orderList || '',
        backendSortNum: meta?.sortNum || 0,
        requiredKeys,
        backendFieldList: activeFieldList,
    });

    const displayColumns = useMemo(() => {
        const backendColumns = meta?.columns?.length
            ? meta.columns
            : dataColumns.map((column) => ({
                key: getColumnKey(column),
                dataIndex: column.dataIndex || getColumnKey(column),
                title: column.title,
            }));
        const mappedColumns = buildDisplayColumnsFromBackend(backendColumns, dataColumns, requiredKeys);
        if (!sttColumn || !normalizeSerialNumber) return sttColumn ? [sttColumn, ...mappedColumns] : mappedColumns;

        // Ant Design's render index is page-local. Most CMS tables prepend a
        // quick-insert row, so using that index directly makes page 2 start at
        // 0 or repeat the previous page's numbering. Keep the original
        // renderer for the quick row, but normalize every data row here so all
        // CMS screens use one continuous STT rule.
        const originalRender = sttColumn.render;
        const normalizedSttColumn = {
            ...sttColumn,
            render: (value, record, index, ...rest) => {
                if (record?.isQuickRow) {
                    return typeof originalRender === 'function'
                        ? originalRender(value, record, index, ...rest)
                        : null;
                }
                const actualPageSize = Number(localPageSize || pageSize || 20);
                const pageOffset = (Number(localCurrentPage || 1) - 1) * actualPageSize;
                const quickRowOffset = hasQuickRow && Number(localCurrentPage || 1) === 1 ? 1 : 0;
                return Math.max(1, pageOffset + index - quickRowOffset + 1);
            },
        };
        return [normalizedSttColumn, ...mappedColumns];
    }, [dataColumns, hasQuickRow, localCurrentPage, localPageSize, meta, normalizeSerialNumber, pageSize, requiredKeys, sttColumn]);

    const applySettings = useCallback(async (
        newHiddenKeys,
        newSortOrder,
        nextColumnOrder = columnOrder,
        nextColumnOrderValues = columnOrderValues,
        nextSortFieldOrder = sortFieldOrder,
        nextMaxRows = localPageSize,
    ) => {
        try {
            const payload = createPreferencePayload(
                newHiddenKeys,
                newSortOrder,
                nextColumnOrder,
                nextColumnOrderValues,
                nextSortFieldOrder,
            );

            const nextPreferences = {
                ...payload,
                maxRows: Math.min(1000, Math.max(1, Number(nextMaxRows) || 1)),
                curPage: localCurrentPage,
            };

            const applyLocalPreferences = async (notice = 'Đã lưu cấu hình hiển thị cột') => {
                saveLocalCmsTablePreferences(tableName, prefTable || tableName, nextPreferences);
                updateCmsListJsonMetaPreferences(tableName, prefTable || tableName, {
                    ...nextPreferences,
                    columns: dataColumns,
                });
                message.success(notice);
                const boundedMaxRows = Math.min(1000, Math.max(1, Number(nextMaxRows) || 1));
                setLocalPageSize(boundedMaxRows);
                setCmsActivePagination(tableName, prefTable || tableName, { curPage: localCurrentPage, maxRows: boundedMaxRows });
                if (typeof onReload === 'function') {
                    await onReload(localCurrentPage, boundedMaxRows, { useListJson: reloadUseListJson });
                }
            };

            const result = await lv_LoadDataAPI(tableName, 'savePrefs', {
                lv003: prefTable || tableName,
                ...nextPreferences,
                ...(userID ? { userID } : {}),
            });

            if (result?.success !== false) {
                await applyLocalPreferences();
            } else {
                console.warn('Server cannot save CMS column preferences, using local fallback:', result);
                await applyLocalPreferences('Đã lưu cấu hình hiển thị cột trên máy này');
            }
        } catch (error) {
            console.error('Cannot save CMS column preferences:', error);
            try {
                const payload = createPreferencePayload(
                    newHiddenKeys,
                    newSortOrder,
                    nextColumnOrder,
                    nextColumnOrderValues,
                    nextSortFieldOrder,
                );
                const nextPreferences = {
                    ...payload,
                    maxRows: Math.min(1000, Math.max(1, Number(nextMaxRows) || 1)),
                    curPage: localCurrentPage,
                };
                saveLocalCmsTablePreferences(tableName, prefTable || tableName, nextPreferences);
                updateCmsListJsonMetaPreferences(tableName, prefTable || tableName, {
                    ...nextPreferences,
                    columns: dataColumns,
                });
                message.success('Đã lưu cấu hình hiển thị cột trên máy này');
                const boundedMaxRows = Math.min(1000, Math.max(1, Number(nextMaxRows) || 1));
                setLocalPageSize(boundedMaxRows);
                setCmsActivePagination(tableName, prefTable || tableName, { curPage: localCurrentPage, maxRows: boundedMaxRows });
                if (typeof onReload === 'function') {
                    await onReload(localCurrentPage, boundedMaxRows, { useListJson: reloadUseListJson });
                }
            } catch (fallbackError) {
                console.error('Cannot save local CMS column preferences:', fallbackError);
                message.error('Không thể lưu cấu hình hiển thị cột');
            }
        }
    }, [
        columnOrder,
        columnOrderValues,
        createPreferencePayload,
        dataColumns,
        localCurrentPage,
        onReload,
        localPageSize,
        prefTable,
        sortFieldOrder,
        tableName,
        userID,
        reloadUseListJson,
    ]);

    const selector = (
        <ColumnSelector
            allColumns={dataColumns}
            toggleableColumns={toggleableColumns}
            hiddenKeys={hiddenKeys}
            showSort
            sortOrder={sortOrder}
            sortFieldOrder={sortFieldOrder}
            sortFieldOptions={sortFieldOptions}
            columnOrder={columnOrder}
            columnOrderValues={columnOrderValues}
            showColumnOrder
            maxRows={localPageSize}
            applySettings={applySettings}
        />
    );

    const paginationProps = useMemo(() => {
        const actualTotal = meta?.total || 0;
        const actualPageSize = localPageSize || 20;
        const totalPages = Math.ceil(actualTotal / actualPageSize);
        return {
            current: localCurrentPage,
            pageSize: hasQuickRow ? actualPageSize + 1 : actualPageSize,
            total: hasQuickRow ? actualTotal + totalPages : actualTotal,
            // Quick-insert is rendered as an extra table row. Its effective
            // AntD page size is therefore +1, so do not expose that internal
            // size changer to users; use the Display control instead.
            showSizeChanger: !hasQuickRow,
            onChange: (page, size) => {
                const incomingSize = Math.min(1000, Math.max(1, Number(size || actualPageSize)));
                const renderedPageSize = hasQuickRow ? actualPageSize + 1 : actualPageSize;
                const adjustedSize = hasQuickRow && incomingSize === renderedPageSize ? actualPageSize : incomingSize;
                const nextPage = adjustedSize !== actualPageSize ? 1 : page;
                setLocalCurrentPage(nextPage);
                setLocalPageSize(adjustedSize);
                requestedPaginationRef.current = { curPage: nextPage, maxRows: adjustedSize };
                setCmsActivePagination(tableName, prefTable || tableName, { curPage: nextPage, maxRows: adjustedSize });
                if (typeof onReload === 'function') {
                    onReload(nextPage, adjustedSize);
                }
            },
        };
    }, [localCurrentPage, localPageSize, meta?.total, tableName, prefTable, onReload, hasQuickRow]);

    return {
        displayColumns,
        selector,
        totalRows: meta?.total || 0,
        meta,
        paginationProps,
    };
}
