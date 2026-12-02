import {
    DownloadOutlined,
    FileExcelOutlined,
    FileWordOutlined,
    IeOutlined,
    LinkOutlined,
    PlayCircleOutlined,
    ReloadOutlined,
} from '@ant-design/icons';
import {
    AutoComplete,
    Button,
    Card,
    Checkbox,
    Col,
    Divider,
    Drawer,
    Dropdown,
    Form,
    Input,
    InputNumber,
    message,
    Popconfirm,
    Pagination,
    Row,
    Select,
    Space,
    Statistic,
    Table,
    Tag,
    Tooltip,
} from 'antd';
import { saveAs } from 'file-saver';
import { ArrowLeft, Edit, Maximize2, Minimize2, Plus, Search, Trash2, Video } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from './QLWeb.module.css';

const exportTitle = 'DanhSachVideo';
const TABLE_NAME = 'wb_lv0501';
const TABLE_PREF_KEY = TABLE_NAME;
const ROW_KEY = 'lv001';

const allowedVideoHosts = [
    'youtube.com',
    'youtu.be',
    'tiktok.com',
    'vimeo.com',
    'dailymotion.com',
    'facebook.com',
    'fb.watch',
];

const blockedVideoKeywords = [
    '18+',
    'porn',
    'sex',
    'xxx',
    'adult',
    'xvideos',
    'xnxx',
    'pornhub',
    'redtube',
    'youjizz',
    'politic',
    'political',
    'election',
    'campaign',
    'vote',
    'party',
    'government',
];

const normalizeHost = (host) => host.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

const isAllowedVideoUrl = (value) => {
    const rawUrl = String(value || '').trim();
    if (!rawUrl) return false;

    try {
        const url = new URL(rawUrl);
        const host = normalizeHost(url.hostname);
        const textToScan = decodeURIComponent(`${host}${url.pathname}${url.search}`).toLowerCase();
        const hostAllowed = allowedVideoHosts.some((allowedHost) => host === allowedHost || host.endsWith(`.${allowedHost}`));
        const hasBlockedKeyword = blockedVideoKeywords.some((keyword) => textToScan.includes(keyword));

        return ['http:', 'https:'].includes(url.protocol) && hostAllowed && !hasBlockedKeyword;
    } catch {
        return false;
    }
};

const getVideoTypeMeta = (type) => ({
    value: type || '',
    label: type || 'Khác',
    color: 'default',
});

const formatDateTime = (value) => {
    if (!value) return '-';
    const normalized = String(value).replace(' ', 'T');
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return String(value);

    return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
};

const openStandaloneExport = (html, fileName) => {
    const blob = new Blob(['\ufeff', html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank', 'noopener,noreferrer');

    if (!opened) {
        saveAs(blob, fileName);
        message.warning('Trình duyệt đã chặn tab mới, file HTML đã được tải xuống.');
        return;
    }

    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
};

const QuanLyVideo = () => {
    const [videoList, setVideoList] = useState([]);
    const [productOptions, setProductOptions] = useState([]);
    const [menuRouteOptions, setMenuRouteOptions] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [loading, setLoading] = useState(false);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [totalRows, setTotalRows] = useState(0);
    const [videoForm] = Form.useForm();

    const [quickRowData, setQuickRowData] = useState({
        lv002: undefined,
        lv003: '',
        lv004: '',
        lv005: '',
        lv008: '',
        lv009: 0,
        lv007: null,
        lv010: true,
    });

    const loadProducts = useCallback(async () => {
        try {
            const data = await lv_LoadDataAPI('wb_lv0501', 'loadProducts');
            const rows = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
            setProductOptions(rows.map((item) => ({
                value: item.lv001,
                label: item.lv005 || item.lv002 || item.lv001,
            })));
        } catch (error) {
            console.error('Error loading product options:', error);
            message.error('Không thể tải danh sách sản phẩm');
        }
    }, []);

    const loadMenuRoutes = useCallback(async () => {
        try {
            const result = await lv_LoadDataAPI('wb_lv0008', 'loadWebsiteData', { searchText: '' });
            if (result?.success === false) throw new Error(result.message || 'Không thể tải route menu');
            const rows = Array.isArray(result) ? result : (result?.data || result?.rows || []);
            const seenRoutes = new Set();
            const options = rows.reduce((items, item) => {
                const route = String(item?.lv004 || '').trim();
                if (!route || seenRoutes.has(route)) return items;
                seenRoutes.add(route);
                const menuName = String(item?.lv002 || '').trim();
                items.push({ value: route, label: menuName ? `${menuName} — ${route}` : route });
                return items;
            }, []);
            setMenuRouteOptions(options);
        } catch (error) {
            console.error('Error loading website menu routes:', error);
            message.error('Không thể tải danh sách route menu');
        }
    }, []);

    const loadData = useCallback(async (page = currentPage, size = pageSize) => {
        setLoading(true);
        try {
            const response = await lv_LoadDataAPI(TABLE_NAME, 'listJSON', {
                prefTable: TABLE_PREF_KEY,
                curPage: page,
                maxRows: size,
                searchText,
                status: statusFilter === 'all' ? '' : statusFilter,
                videoType: typeFilter === 'all' ? '' : typeFilter,
            });
            const rows = Array.isArray(response)
                ? response
                : (response?.rows || response?.data || []);
            setVideoList(rows);
            setTotalRows(Number(response?.total) || 0);
            setCurrentPage(Number(response?.curPage) || page);
            setPageSize(Number(response?.maxRows) || size);
        } catch (error) {
            console.error('Error loading video list:', error);
            message.error('Không thể tải danh sách video');
        } finally {
            setLoading(false);
        }
    }, [currentPage, pageSize, searchText, statusFilter, typeFilter]);

    useEffect(() => {
        loadData();
        loadProducts();
        loadMenuRoutes();
    }, [loadData, loadProducts, loadMenuRoutes]);

    const handleQuickSubmit = async () => {
        if (!quickRowData.lv002) {
            message.warning('Vui lòng chọn sản phẩm!');
            return;
        }
        if (!quickRowData.lv003?.trim()) {
            message.warning('Vui lòng nhập tiêu đề video!');
            return;
        }
        if (!quickRowData.lv004?.trim()) {
            message.warning('Vui lòng nhập mô tả video!');
            return;
        }
        if (!quickRowData.lv005?.trim()) {
            message.warning('Vui lòng nhập link video!');
            return;
        }
        if (!quickRowData.lv008?.trim()) {
            message.warning('Vui lòng chọn hoặc nhập loại video!');
            return;
        }
        if (!isAllowedVideoUrl(quickRowData.lv005)) {
            message.warning('Link video không hợp lệ hoặc thuộc nguồn không được phép.');
            return;
        }

        try {
            setLoading(true);
            const payload = {
                lv002: quickRowData.lv002,
                lv003: quickRowData.lv003.trim(),
                lv004: quickRowData.lv004.trim(),
                lv005: quickRowData.lv005.trim(),
                lv008: quickRowData.lv008.trim(),
                lv009: Number(quickRowData.lv009 || 0),
                lv007: Number(quickRowData.lv007 || 0),
                lv010: quickRowData.lv010 ? 1 : 0,
            };
            const result = await lv_LoadDataAPI('wb_lv0501', 'themVideo', payload);
            if (result && (result.success || result === true)) {
                message.success('Thêm nhanh video thành công');
                setQuickRowData({
                    lv002: undefined,
                    lv003: '',
                    lv004: '',
                    lv005: '',
                    lv008: '',
                    lv009: 0,
                    lv007: null,
                    lv010: true,
                });
                loadData();
            } else {
                message.error(result?.message || 'Lỗi khi thêm nhanh video');
            }
        } catch (error) {
            console.error('Error quick inserting video:', error);
            message.error('Lỗi khi thêm nhanh video');
        } finally {
            setLoading(false);
        }
    };

    const renderQuickInput = (field, placeholder, type = 'text') => {
        if (type === 'select-product') {
            return (
                <Select
                    size="small"
                    showSearch
                    allowClear
                    placeholder={placeholder}
                    optionFilterProp="label"
                    options={productOptions}
                    value={quickRowData[field]}
                    onChange={(val) => setQuickRowData(prev => ({ ...prev, [field]: val }))}
                    style={{ width: '100%', minWidth: 150 }}
                />
            );
        }
        if (type === 'select-type') {
            return (
                <AutoComplete
                    size="small"
                    options={menuRouteOptions}
                    placeholder="Chọn route hoặc nhập loại"
                    value={quickRowData[field]}
                    onChange={(val) => setQuickRowData(prev => ({ ...prev, [field]: val }))}
                    style={{ width: '100%', minWidth: 150 }}
                    filterOption={(inputValue, option) =>
                        String(option?.label || option?.value || '').toLowerCase().includes(inputValue.toLowerCase())
                    }
                />
            );
        }
        if (type === 'number') {
            return (
                <InputNumber
                    size="small"
                    min={0}
                    max={99}
                    precision={0}
                    placeholder={placeholder}
                    value={quickRowData[field]}
                    onChange={(val) => setQuickRowData(prev => ({ ...prev, [field]: val }))}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') handleQuickSubmit();
                    }}
                    style={{ width: '100%' }}
                />
            );
        }
        if (type === 'checkbox') {
            return (
                <Checkbox
                    checked={quickRowData[field]}
                    onChange={(e) => setQuickRowData(prev => ({ ...prev, [field]: e.target.checked }))}
                />
            );
        }
        return (
            <Input
                size="small"
                placeholder={placeholder}
                value={quickRowData[field]}
                onChange={(e) => setQuickRowData(prev => ({ ...prev, [field]: e.target.value }))}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') handleQuickSubmit();
                }}
                style={{ borderRadius: '4px', width: '100%' }}
            />
        );
    };

    const filteredList = videoList;


    const getProductName = useCallback((record) => {
        if (record?.lv002_name || record?.productName) return record.lv002_name || record.productName;
        const found = productOptions.find((item) => item.value === record?.lv002);
        return found?.label || (record?.lv002 ? `Mã ${record.lv002}` : 'Trang chủ');
    }, [productOptions]);

    const getDataForExport = useCallback(() => {
        return filteredList.map((item, index) => ({
            STT: index + 1,
            Mã: item.lv001,
            'Sản phẩm': getProductName(item),
            'Tiêu đề video': item.lv003 || '',
            'Mô tả video': item.lv004 || '',
            'Link video': item.lv005 || '',
            'Loại video': getVideoTypeMeta(item.lv008).label,
            'Thứ tự hiển thị': item.lv009 ?? '',
            'Ngày tạo': formatDateTime(item.lv011),
            'Ngày thay đổi': formatDateTime(item.lv012),
            'Trạng thái': Number(item.lv010) === 1 ? 'Đang bật' : 'Đang tắt',
        }));
    }, [filteredList, getProductName]);

    const createHTMLTable = useCallback((data, title) => {
        if (!data.length) return '';
        const headers = Object.keys(data[0]);
        const escapeHtml = (value) => String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');

        let html = `<h2 style="text-align:center;color:#262626;margin-bottom:20px;">${escapeHtml(title)}</h2>
        <table border="1" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:12px;">
            <thead><tr style="background-color:#1890ff;color:white;font-weight:bold;text-align:center;">
                ${headers.map((header) => `<th style="padding:8px;border:1px solid #ddd;">${escapeHtml(header)}</th>`).join('')}
            </tr></thead><tbody>`;
        data.forEach((row, index) => {
            html += `<tr style="background-color:${index % 2 === 0 ? '#fff' : '#f9f9f9'};">`;
            headers.forEach((header) => {
                const value = row[header] ?? '';
                const isLink = header === 'Link video' && isAllowedVideoUrl(value);
                html += `<td style="padding:8px;border:1px solid #ddd;">${isLink ? `<a href="${escapeHtml(value)}" target="_blank" rel="noreferrer">${escapeHtml(value)}</a>` : escapeHtml(value)}</td>`;
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        return html;
    }, []);

    const exportToExcel = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const worksheet = XLSX.utils.json_to_sheet(data);
        worksheet['!cols'] = Object.keys(data[0]).map((key) => ({
            wch: Math.max(key.length, ...data.map((row) => (row[key] ? row[key].toString().length : 0))) + 2,
        }));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, exportTitle);
        XLSX.writeFile(workbook, `${exportTitle}.xlsx`);
        message.success('Đã xuất file Excel thành công!');
    }, [getDataForExport]);

    const exportToWord = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${exportTitle}</title></head>
        <body>${createHTMLTable(data, exportTitle.toUpperCase())}</body></html>`;
        saveAs(new Blob(['\ufeff', html], { type: 'application/msword' }), `${exportTitle}.doc`);
        message.success('Đã xuất file Word thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportToWeb = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const html = `<html><head><meta charset='utf-8'><title>${exportTitle}</title>
        <style>body{font-family:Arial,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}
        th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background-color:#007bff;color:white;}
        tr:nth-child(even){background-color:#f2f2f2;}tr:hover{background-color:#e6f7ff;}a{color:#1677ff;}</style>
        </head><body>${createHTMLTable(data, exportTitle.toUpperCase())}</body></html>`;
        openStandaloneExport(html, `${exportTitle}.html`);
        message.success('Đã mở bản xuất Web ở tab độc lập!');
    }, [createHTMLTable, getDataForExport]);

    const exportMenuItems = useMemo(() => [
        { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
        { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
        { key: 'html', label: 'Mở bản Web độc lập', icon: <IeOutlined />, onClick: exportToWeb },
    ], [exportToExcel, exportToWeb, exportToWord]);

    const openAddDrawer = () => {
        setEditingRecord(null);
        videoForm.resetFields();
        videoForm.setFieldsValue({ lv008: '', lv009: 0, lv010: true });
        setIsDrawerVisible(true);
    };

    const openEditDrawer = (record) => {
        setEditingRecord(record);
        videoForm.setFieldsValue({
            ...record,
            lv009: Number(record.lv009 || 0),
            lv010: Number(record.lv010) === 1,
        });
        setIsDrawerVisible(true);
    };

    const closeDrawer = () => {
        setIsDrawerVisible(false);
        setEditingRecord(null);
        videoForm.resetFields();
    };

    const handleStatusChange = async (record, checked) => {
        const newValue = checked ? 1 : 0;
        try {
            setLoading(true);
            const result = await lv_LoadDataAPI('wb_lv0501', 'updateInlineField', {
                lv001: record.lv001,
                field: 'lv010',
                value: newValue,
            });
            if (result && (result.success || result === true)) {
                message.success(`Đã ${checked ? 'bật' : 'tắt'} video thành công`);
                loadData();
            } else {
                message.error(result?.message || 'Lỗi khi cập nhật trạng thái');
            }
        } catch (error) {
            console.error('Error updating status:', error);
            message.error('Không thể kết nối máy chủ để cập nhật trạng thái');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (values) => {
        if (!isAllowedVideoUrl(values.lv005)) {
            message.warning('Link video không hợp lệ hoặc thuộc nguồn không được phép.');
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                ...values,
                lv008: String(values.lv008 || '').trim(),
                lv007: Number(values.lv007 || 0),
                lv009: Number(values.lv009 || 0),
                lv010: values.lv010 ? 1 : 0,
            };
            if (editingRecord) payload.lv001 = editingRecord.lv001;

            const result = editingRecord
                ? await lv_LoadDataAPI('wb_lv0501', 'suaVideo', payload)
                : await lv_LoadDataAPI('wb_lv0501', 'themVideo', payload);

            if (result && (result.success || result === true)) {
                message.success(editingRecord ? 'Cập nhật video thành công' : 'Thêm video thành công');
                closeDrawer();
                setSelectedRowKeys([]);
                loadData();
            } else {
                message.error(result?.message || 'Lỗi từ máy chủ khi lưu video');
            }
        } catch (error) {
            console.error('Error submitting video form:', error);
            message.error('Lỗi kết nối khi lưu video');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (record) => {
        if (!record) return;
        try {
            const result = await lv_LoadDataAPI('wb_lv0501', 'xoaVideo', { lv001: record.lv001 });
            if (result && (result.success || result === true)) {
                message.success('Xóa video thành công');
                setSelectedRowKeys([]);
                loadData();
            } else {
                message.error(result?.message || 'Lỗi từ máy chủ khi xóa video');
            }
        } catch (error) {
            console.error('Delete error:', error);
            message.error('Không thể kết nối máy chủ để xóa');
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) return;
        try {
            setLoading(true);
            for (const key of selectedRowKeys) {
                await lv_LoadDataAPI('wb_lv0501', 'xoaVideo', { lv001: key });
            }
            message.success(`Đã xóa ${selectedRowKeys.length} video thành công`);
            setSelectedRowKeys([]);
            loadData();
        } catch (error) {
            console.error('Error batch deleting videos:', error);
            message.error('Lỗi khi xóa hàng loạt video');
        } finally {
            setLoading(false);
        }
    };

    const columns = [
        {
            title: 'STT',
            key: 'stt',
            align: 'center',
            width: 60,
            render: (_, record, index) => {
                if (record.isQuickRow) return (
                    <Button
                        type='primary'
                        size='small'
                        shape='circle'
                        icon={<Plus size={14} />}
                        onClick={handleQuickSubmit}
                        title='Thêm nhanh (Enter)'
                    />
                );
                return (currentPage - 1) * pageSize + index;
            },
        },
        {
            title: 'Sản phẩm',
            dataIndex: 'lv002',
            key: 'lv002',
            width: 230,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv002', 'Chọn SP...', 'select-product');
                return <span style={{ fontWeight: 600, color: '#197dd3' }}>{getProductName(record)}</span>;
            },
        },
        {
            title: 'Tiêu đề video',
            dataIndex: 'lv003',
            key: 'lv003',
            width: 220,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv003', 'Tiêu đề video...');
                return <span style={{ fontWeight: 600 }}>{text || '-'}</span>;
            },
        },
        {
            title: 'Mô tả video',
            dataIndex: 'lv004',
            key: 'lv004',
            width: 180,

            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv004', 'Mô tả video...');
                return text;
            },
        },
        {
            title: 'Link video',
            dataIndex: 'lv005',
            key: 'lv005',
            width: 180,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv005', 'Link video...');
                return text ? (
                    <Space size={6}>
                        <LinkOutlined style={{ color: '#1677ff' }} />
                        <a href={text} target="_blank" rel="noreferrer" style={{ color: '#1677ff' }}>{text}</a>
                    </Space>
                ) : '-';
            },
        },
        {
            title: 'Loại',
            dataIndex: 'lv008',
            key: 'lv008',
            width: 105,
            align: 'center',
            render: (value, record) => {
                if (record.isQuickRow) return renderQuickInput('lv008', '', 'select-type');
                const meta = getVideoTypeMeta(value);
                return <Tag color={meta.color}>{meta.label}</Tag>;
            },
        },
        {
            title: 'Thứ tự',
            dataIndex: 'lv009',
            key: 'lv009',
            width: 90,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv009', 'Thứ tự', 'number');
                return <span style={{ fontWeight: 600 }}>{text ?? 0}</span>;
            },
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'lv011',
            key: 'lv011',
            width: 150,
            align: 'center',
            render: (value, record) => {
                if (record.isQuickRow) return null;
                return formatDateTime(value);
            },
        },
        {
            title: 'Ngày thay đổi',
            dataIndex: 'lv012',
            key: 'lv012',
            width: 160,
            align: 'center',
            render: (value, record) => {
                if (record.isQuickRow) return null;
                return formatDateTime(value);
            },
        },
        {
            title: 'Trạng thái hoạt động',
            dataIndex: 'lv010',
            key: 'lv010',
            width: 175,
            align: 'center',
            render: (value, record) => {
                if (record.isQuickRow) return renderQuickInput('lv010', '', 'checkbox');
                return (
                    <Checkbox
                        checked={Number(value) === 1}
                        onChange={(event) => handleStatusChange(record, event.target.checked)}
                    />
                );
            },
        },
    ];

    const cmsTableColumns = useCmsTableColumns({
        tableName: TABLE_NAME,
        prefTable: TABLE_PREF_KEY,
        columns,
        requiredKeys: [ROW_KEY],
        onReload: loadData,
    
        pageSize,
        currentPage: currentPage,
        normalizeSerialNumber: false,
    });

    return (
        <div className={styles.khoContainer}>
            <div className={styles.compactToolbar}>
                <div className={styles.toolbarTitle}>
                    <Video size={15} />
                    <span>Quản lý Video</span>
                </div>
                <div className={styles.toolbarDivider} />
                <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
                    Thao tác:
                </span>
                <Button size="small" type="primary" icon={<Plus size={13} />} onClick={openAddDrawer}>
                    Thêm
                </Button>
                <Tooltip title={selectedRowKeys.length === 1 ? 'Chỉnh sửa video đã chọn' : 'Chọn duy nhất 1 dòng để chỉnh sửa'}>
                    <Button
                        size="small"
                        type="primary"
                        icon={<Edit size={13} />}
                        disabled={selectedRowKeys.length !== 1}
                        onClick={() => {
                            const record = videoList.find(item => item.lv001 === selectedRowKeys[0]);
                            if (record) openEditDrawer(record);
                        }}
                    >
                        Sửa
                    </Button>
                </Tooltip>
                <Popconfirm
                    title="Xóa Video"
                    description={`Bạn có chắc chắn muốn xóa ${selectedRowKeys.length} video đã chọn?`}
                    onConfirm={handleBatchDelete}
                    okText="Đồng ý"
                    cancelText="Hủy"
                    disabled={selectedRowKeys.length === 0}
                >
                    <Button size="small" danger icon={<Trash2 size={13} />} disabled={selectedRowKeys.length === 0}>
                        Xóa
                    </Button>
                </Popconfirm>
                <Tooltip title="Làm mới dữ liệu">
                    <Button
                        size="small"
                        icon={<ReloadOutlined style={{ fontSize: 12 }} />}
                        onClick={() => {
                            loadData();
                            loadProducts();
                            message.success('Đã làm mới dữ liệu');
                        }}
                    >
                        Làm mới
                    </Button>
                </Tooltip>
                <Tooltip title="Xuất dữ liệu">
                    <Dropdown menu={{ items: exportMenuItems }} trigger={['click']} placement="bottomRight">
                        <Button size="small" icon={<DownloadOutlined style={{ fontSize: 12 }} />}>
                            Xuất file
                        </Button>
                    </Dropdown>
                </Tooltip>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {selectedRowKeys.length > 0 && (
                        <span style={{ fontSize: 12, color: '#8c8c8c' }}>
                            Đã chọn <b>{selectedRowKeys.length}</b> dòng
                        </span>
                    )}
                    {cmsTableColumns.selector}
                </div>
            </div>

            <Card className={styles.mainCard}>
                <div className={styles.filterSection}>
                    <Select
                        size="small"
                        style={{ width: 180 }}
                        value={statusFilter}
                        onChange={(value) => {
                            setStatusFilter(value);
                            setCurrentPage(1);
                        }}
                        placeholder="Trạng thái"
                    >
                        <Select.Option value="all">Tất cả trạng thái</Select.Option>
                        <Select.Option value="1">Đang hiển thị</Select.Option>
                        <Select.Option value="0">Tạm tắt</Select.Option>
                    </Select>
                    <Input
                        size="small"
                        placeholder="Tìm theo sản phẩm, tiêu đề, mô tả, link..."
                        allowClear
                        prefix={<Search size={14} />}
                        value={searchText}
                        onChange={(event) => {
                            setSearchText(event.target.value || '');
                            setCurrentPage(1);
                        }}
                        style={{ width: 320 }}
                    />
                </div>
                <Table
                    rowKey="lv001"
                    columns={cmsTableColumns.displayColumns}
                    dataSource={[{ isQuickRow: true, lv001: 'QUICK_INSERT', key: 'QUICK_INSERT' }, ...filteredList]}
                    loading={loading}
                    bordered={false}
                    size="middle"
                    scroll={{ x: 1450, y: 'calc(100vh - 350px)' }}
                    rowSelection={{
                        selectedRowKeys,
                        onChange: setSelectedRowKeys,
                        getCheckboxProps: (record) => ({
                            disabled: record.isQuickRow,
                        }),
                    }}
                    onRow={(record) => ({
                        onClick: (event) => {
                            if (record.isQuickRow) return;
                            if (
                                event.target.closest('.ant-table-selection-column') ||
                                event.target.closest('.ant-checkbox-wrapper') ||
                                event.target.closest('a') ||
                                event.target.type === 'checkbox'
                            ) {
                                return;
                            }
                            setSelectedRowKeys([record.lv001]);
                        },
                        onDoubleClick: (event) => {
                            if (record.isQuickRow) return;
                            if (
                                event.target.closest('.ant-table-selection-column') ||
                                event.target.closest('.ant-checkbox-wrapper') ||
                                event.target.closest('a') ||
                                event.target.type === 'checkbox'
                            ) {
                                return;
                            }
                            setSelectedRowKeys([record.lv001]);
                            openEditDrawer(record);
                        },
                        style: {
                            cursor: record.isQuickRow ? 'default' : 'pointer',
                            background: selectedRowKeys.includes(record.lv001) ? '#e6f4ff' : undefined,
                        },
                    })}
                    pagination={false}
                />
                <Pagination
                    current={currentPage}
                    pageSize={pageSize}
                    total={totalRows}
                    showSizeChanger
                    showQuickJumper
                    showTotal={(total) => `Tổng số: ${total} video`}
                    pageSizeOptions={['10', '20', '50', '100']}
                    onChange={(page, size) => {
                        const nextSize = Number(size) || pageSize;
                        setPageSize(nextSize);
                        setCurrentPage(nextSize !== pageSize ? 1 : page);
                    }}
                    style={{ marginTop: 16, justifyContent: 'flex-end' }}
                />
            </Card>

            <Drawer
                title={
                    <div className={styles.drawerHeaderTitle}>
                        <div className={styles.drawerHeaderLeft}>
                            <button
                                type="button"
                                className={styles.drawerHeaderBackButton}
                                onClick={closeDrawer}
                                aria-label="Quay lại"
                            >
                                <ArrowLeft size={22} />
                            </button>
                            <span className={styles.drawerHeaderLabel}>
                                {editingRecord ? `Cập nhật: ${editingRecord.lv003 || 'Sửa Video'}` : 'Thêm Video mới'}
                            </span>
                        </div>
                        <Button
                            type="text"
                            className={styles.drawerHeaderActionButton}
                            icon={isDrawerExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                            onClick={() => setIsDrawerExpanded((current) => !current)}
                        >
                            {isDrawerExpanded ? 'Thu nhỏ' : 'Mở rộng'}
                        </Button>
                    </div>
                }
                open={isDrawerVisible}
                onClose={() => {
                    setIsDrawerExpanded(false);
                    closeDrawer();
                }}
                width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 720}
                placement="right"
                className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
                footer={
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                        <Button size="large" onClick={closeDrawer}>Hủy</Button>
                        <Button type="primary" size="large" loading={submitting} onClick={() => videoForm.submit()}>
                            Đồng ý
                        </Button>
                    </div>
                }
            >
                <Form form={videoForm} layout="vertical" onFinish={handleSubmit} className={styles.customForm}>
                    <Card bordered={false} className={styles.cardShadow}>
                        <Divider orientation="center" className={styles.dividerSolid}>
                            THÔNG TIN VIDEO
                        </Divider>
                        <Row gutter={24}>
                            <Col span={24}>
                                <Form.Item
                                    name="lv002"
                                    label="Sản phẩm"
                                    rules={[{ required: true, message: 'Vui lòng chọn sản phẩm!' }]}
                                >
                                    <Select
                                        showSearch
                                        allowClear
                                        placeholder="Chọn sản phẩm hiển thị video"
                                        optionFilterProp="label"
                                        options={productOptions}
                                    />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name="lv003"
                                    label="Tiêu đề video"
                                    rules={[{ required: true, message: 'Vui lòng nhập tiêu đề video!' }]}
                                >
                                    <Input placeholder="Nhập tiêu đề video..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name="lv004"
                                    label="Mô tả video"
                                    rules={[{ required: true, message: 'Vui lòng nhập mô tả video!' }]}
                                >
                                    <Input.TextArea rows={4} placeholder="Nhập mô tả ngắn về nội dung video..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name="lv005"
                                    label="Link video"
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập link video!' },
                                        {
                                            validator: (_, value) => {
                                                if (!value || isAllowedVideoUrl(value)) return Promise.resolve();
                                                return Promise.reject(new Error('Chỉ chấp nhận link từ nguồn video hợp lệ và không chứa nội dung nhạy cảm.'));
                                            },
                                        },
                                    ]}
                                >
                                    <Input placeholder="VD: https://www.youtube.com/watch?v=..." />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item
                                    name="lv008"
                                    label="Loại video"
                                    rules={[{ required: true, message: 'Vui lòng chọn loại video!' }]}
                                >
                                    <AutoComplete
                                        options={menuRouteOptions}
                                        placeholder="Chọn route menu hoặc nhập loại tùy ý"
                                        filterOption={(inputValue, option) =>
                                            String(option?.label || option?.value || '').toLowerCase().includes(inputValue.toLowerCase())
                                        }
                                    />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item
                                    name="lv009"
                                    label="Thứ tự hiển thị"
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập thứ tự hiển thị!' },
                                        {
                                            validator: (_, value) => {
                                                const numberValue = Number(value);
                                                if (Number.isFinite(numberValue) && numberValue >= 0 && numberValue < 100) return Promise.resolve();
                                                return Promise.reject(new Error('Thứ tự hiển thị phải là số từ 0 đến 99.'));
                                            },
                                        },
                                    ]}
                                >
                                    <InputNumber style={{ width: '100%' }} min={0} max={99} precision={0} placeholder="Nhập số nhỏ hơn 100" />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item name="lv007" label="Thời lượng video">
                                    <InputNumber style={{ width: '100%' }} min={0} precision={0} placeholder="Nhập số nếu có" />
                                </Form.Item>
                            </Col>
                            <Col span={12} style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                                <Form.Item name="lv010" valuePropName="checked">
                                    <Checkbox>
                                        <span style={{ fontWeight: 600 }}>Cho phép hiển thị video</span>
                                    </Checkbox>
                                </Form.Item>
                            </Col>
                        </Row>
                    </Card>
                </Form>
            </Drawer>
        </div>
    );
};

export default QuanLyVideo;
