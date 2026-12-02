import {
    DownloadOutlined,
    FileExcelOutlined,
    FileWordOutlined,
    IeOutlined,
    ReloadOutlined,
} from '@ant-design/icons';
import {
    Breadcrumb,
    Button,
    Card,
    Col,
    Divider,
    Drawer,
    Dropdown,
    Form,
    Input,
    message,
    Popconfirm,
    Row,
    Space,
    Statistic,
    Table,
    Tooltip,
    Typography,
} from 'antd';
import { saveAs } from 'file-saver';
import { Edit, FileText, Plus, Search, Trash2, ArrowLeft, Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import LegacyHtmlEditor from '../../../components/LegacyHtmlEditor/LegacyHtmlEditor';
import StructuredJsonEditor from '../../../components/StructuredJsonEditor/StructuredJsonEditor';
import { useAuth } from '../../../contexts/AuthContext';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from './QLWeb.module.css';
import SelectNoiDungWebsite from '../../../components/DropDown/SelectNoiDungWebsite';
import SelectNgonNguWebsite from '../../../components/DropDown/SelectNgonNguWebsite';

// Helper: lấy ngày hiện tại dạng YYYY-MM-DD
const getTodayStr = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isApiSuccess = (result) => result === true || result?.success === true;

const normalizeArticleDateForApi = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return getTodayStr();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const slashMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (slashMatch) {
        const [, day, month, year] = slashMatch;
        return `${year}-${month}-${day}`;
    }
    const date = new Date(raw);
    if (!Number.isNaN(date.getTime())) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    }
    return getTodayStr();
};

const NoiDungChiTiet = () => {
    const { hasFeature = () => false } = useAuth();
    // ==================== STATE MANAGEMENT ====================
    const [chiTietList, setChiTietList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);
    const [languagesList, setLanguagesList] = useState([]);

    // Selection (dùng cho toolbar hành động)
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);

    // Drawer / Form
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [articleForm] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);

    // Quick Insert inline
    const [quickRowData, setQuickRowData] = useState({
        lv002: '',
        lv003: '',
        lv004: '',
        lv005: '', // Rich text content (defaults to title)
        lv007: 'vi', // Language
        lv008: '', // SEO Description
        lv009: '', // SEO Keywords
    });
    const [quickLoading, setQuickLoading] = useState(false);

    // ==================== LOAD DATA ====================
    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [data, categories] = await Promise.all([
                lv_LoadDataAPI('wb_lv0002', 'loadData'),
                lv_LoadDataAPI('wb_lv0001', 'loadData'),
            ]);
            const categoryList = Array.isArray(categories) ? categories : [];
            if (data && Array.isArray(data)) {
                const mapped = data.map((item) => {
                    const parentCategory = categoryList.find((category) => category.lv001 === item.lv002);
                    return {
                        ...item,
                        actionLink: parentCategory?.lv002 || '',
                    };
                });
                setChiTietList(mapped);
                setFilteredList(mapped);
            } else {
                setChiTietList([]);
                setFilteredList([]);
            }
        } catch (error) {
            console.error('Error loading NoiDungChiTiet:', error);
            message.error('Không thể tải danh sách nội dung chi tiết');
        } finally {
            setLoading(false);
        }
    }, []);

    const loadLanguages = useCallback(async () => {
        try {
            const data = await lv_LoadDataAPI('wb_lv0018', 'loadLanguages');
            if (data && Array.isArray(data)) {
                setLanguagesList(data);
            }
        } catch (error) {
            setLanguagesList([
                { lv001: 'vi', lv002: 'Tiếng Việt' },
                { lv001: 'en', lv002: 'English' },
            ]);
        }
    }, []);

    useEffect(() => {
        loadData();
        loadLanguages();
    }, [loadData, loadLanguages]);

    // ==================== SEARCH ====================
    const handleSearch = useCallback(
        (val) => {
            const q = val?.toLowerCase().trim() || '';
            setCurrentPage(1);
            if (!q) { setFilteredList(chiTietList); return; }
            const match = (v) => v?.toString().toLowerCase().includes(q);
            setFilteredList(chiTietList.filter((item) =>
                match(item.lv002) || match(item.lv003) || match(item.lv004) || match(item.lv007) || match(item.actionLink)
            ));
        },
        [chiTietList]
    );

    useEffect(() => { handleSearch(searchText); }, [searchText, handleSearch]);

    // ==================== DERIVED ====================
    const selectedRecord = useMemo(
        () => filteredList.find((r) => r.lv001 === selectedRowKeys[0]) || null,
        [filteredList, selectedRowKeys]
    );

    // ==================== EXPORT ====================
    const exportTitle = 'DanhSachNoiDungChiTiet';
const TABLE_NAME = 'wb_lv0002';
const TABLE_PREF_KEY = TABLE_NAME;
const ROW_KEY = 'lv001';

    const getDataForExport = useCallback(() => {
        if (!chiTietList || chiTietList.length === 0) return [];
        return chiTietList.map((item, index) => ({
            STT: index + 1,
            'Mã danh mục': item.lv002 || '',
            'Tiêu đề': item.lv003 || '',
            'Hành động': item.actionLink || '',
            'Nội dung': item.lv005 || '',
            'Ngày tạo': item.lv006 || '',
            'Ngôn ngữ': item.lv007 || '',
            'SEO Description': item.lv008 || '',
            'SEO Keywords': item.lv009 || '',
        }));
    }, [chiTietList]);

    const createHTMLTable = useCallback((data, title) => {
        if (!data || data.length === 0) return '';
        const headers = Object.keys(data[0]);
        let html = `<h2 style="text-align:center;color:#262626;margin-bottom:20px;">${title}</h2>
        <table border="1" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:12px;">
            <thead><tr style="background-color:#1890ff;color:white;font-weight:bold;text-align:center;">
                ${headers.map((h) => `<th style="padding:8px;border:1px solid #ddd;">${h}</th>`).join('')}
            </tr></thead><tbody>`;
        data.forEach((row, idx) => {
            html += `<tr style="background-color:${idx % 2 === 0 ? '#fff' : '#f9f9f9'};">`;
            headers.forEach((h) => { html += `<td style="padding:8px;border:1px solid #ddd;">${row[h] ?? ''}</td>`; });
            html += '</tr>';
        });
        html += '</tbody></table>';
        return html;
    }, []);

    const exportToExcel = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) { message.warning('Không có dữ liệu để xuất!'); return; }
        const ws = XLSX.utils.json_to_sheet(data);
        ws['!cols'] = Object.keys(data[0]).map((k) => ({
            wch: Math.max(k.length, ...data.map((r) => (r[k] ? r[k].toString().length : 0))) + 2,
        }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, exportTitle);
        XLSX.writeFile(wb, `${exportTitle}.xlsx`);
        message.success('Đã xuất file Excel thành công!');
    }, [getDataForExport]);

    const exportToWord = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) { message.warning('Không có dữ liệu để xuất!'); return; }
        const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${exportTitle}</title></head>
        <body>${createHTMLTable(data, exportTitle.toUpperCase())}</body></html>`;
        saveAs(new Blob(['\ufeff', html], { type: 'application/msword' }), `${exportTitle}.doc`);
        message.success('Đã xuất file Word thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportToWeb = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) { message.warning('Không có dữ liệu để xuất!'); return; }
        const html = `<html><head><meta charset='utf-8'><title>${exportTitle}</title>
        <style>body{font-family:Arial,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}
        th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background-color:#007bff;color:white;}
        tr:nth-child(even){background-color:#f2f2f2;}tr:hover{background-color:#e6f7ff;}</style>
        </head><body>${createHTMLTable(data, exportTitle.toUpperCase())}</body></html>`;
        saveAs(new Blob(['\ufeff', html], { type: 'text/html' }), `${exportTitle}.html`);
        message.success('Đã xuất file Web thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportMenuItems = useMemo(() => [
        { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
        { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
        { key: 'html', label: 'Tạo tập tin Web', icon: <IeOutlined />, onClick: exportToWeb },
    ], [exportToExcel, exportToWord, exportToWeb]);

    // ==================== QUICK INSERT ====================
    const handleQuickSubmit = async () => {
        if (!quickRowData.lv002) {
            message.warning('Vui lòng chọn Mã danh mục!');
            return;
        }
        if (!quickRowData.lv007) {
            message.warning('Vui lòng chọn Ngôn ngữ!');
            return;
        }
        if (!quickRowData.lv003?.trim()) {
            message.warning('Vui lòng nhập Tiêu đề!');
            return;
        }
        try {
            setQuickLoading(true);
            const payload = {
                lv002: quickRowData.lv002.trim(),
                lv003: quickRowData.lv003.trim(),
                lv004: quickRowData.lv004.trim(),
                lv005: quickRowData.lv005 || quickRowData.lv003.trim(), // default to title if empty
                lv007: quickRowData.lv007,
                lv008: quickRowData.lv008.trim(),
                lv009: quickRowData.lv009.trim(),
                lv006: getTodayStr(),
            };
            const result = await lv_LoadDataAPI('wb_lv0002', 'themChiTiet', payload);
            if (isApiSuccess(result)) {
                message.success('Thêm nhanh bài viết thành công');
                setQuickRowData({
                    lv002: '',
                    lv003: '',
                    lv004: '',
                    lv005: '',
                    lv007: 'vi',
                    lv008: '',
                    lv009: '',
                });
                loadData();
            } else {
                message.error(result?.message || 'Lỗi khi thêm nhanh bài viết');
            }
        } catch (e) {
            console.error('Error quick inserting article:', e);
            message.error('Không thể kết nối');
        } finally {
            setQuickLoading(false);
        }
    };

    const renderQuickInput = (field, placeholder, type = 'text') => {
        if (type === 'select-danh-muc') {
            return (
                <SelectNoiDungWebsite
                    size="small"
                    placeholder="Mã danh mục"
                    value={quickRowData[field]}
                    onChange={(val) => setQuickRowData(prev => ({ ...prev, [field]: val }))}
                    style={{ width: '100%' }}
                />
            );
        }
        if (type === 'select-lang') {
            return (
                <SelectNgonNguWebsite
                    size="small"
                    placeholder="Ngôn ngữ"
                    value={quickRowData[field]}
                    onChange={(val) => setQuickRowData(prev => ({ ...prev, [field]: val }))}
                    style={{ width: '100%', minWidth: 90 }}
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
                style={{ borderRadius: 4, width: '100%' }}
            />
        );
    };

    // ==================== DRAWER ACTIONS ====================
    const openAddDrawer = () => {
        setEditingRecord(null);
        setIsDrawerExpanded(false);
        articleForm.resetFields();
        articleForm.setFieldsValue({ lv007: 'vi' });
        setIsDrawerVisible(true);
    };

    const openEditDrawer = (record) => {
        setEditingRecord(record);
        setIsDrawerExpanded(false);
        articleForm.setFieldsValue({ ...record });
        setIsDrawerVisible(true);
    };

    const closeDrawer = () => {
        setIsDrawerVisible(false);
        setIsDrawerExpanded(false);
        setEditingRecord(null);
        articleForm.resetFields();
    };

    const handleSubmit = async (values) => {
        try {
            setSubmitting(true);
            // lv006: khi thêm mới luôn dùng ngày hiện tại; khi sửa giữ nguyên nếu đã có
            const normalizedDate = normalizeArticleDateForApi(
                editingRecord ? (values.lv006 || editingRecord.lv006 || getTodayStr()) : getTodayStr()
            );
            const payload = {
                ...values,
                lv004: values.lv004 != null ? String(values.lv004) : '',
                lv005: values.lv005 != null ? String(values.lv005) : '',
                lv006: normalizedDate,
            };
            if (editingRecord) payload.lv001 = editingRecord.lv001;

            const result = editingRecord
                ? await lv_LoadDataAPI('wb_lv0002', 'suaChiTiet', payload)
                : await lv_LoadDataAPI('wb_lv0002', 'themChiTiet', payload);

            if (isApiSuccess(result)) {
                message.success(editingRecord ? 'Cập nhật bài viết thành công' : 'Thêm bài viết thành công');
                closeDrawer();
                setSelectedRowKeys([]);
                loadData();
            } else {
                message.error(result?.message || 'Lỗi khi lưu bài viết');
            }
        } catch (error) {
            console.error('Error submitting:', error);
            message.error('Lỗi khi lưu bài viết');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (record) => {
        if (!record) return;
        try {
            const res = await lv_LoadDataAPI('wb_lv0002', 'xoaChiTiet', { lv001: record.lv001 });
            if (res === true || res?.success === true) {
                message.success(res?.message || 'Xóa bài viết thành công');
                setSelectedRowKeys([]);
                await loadData();
            } else {
                message.error(res?.message || 'Lỗi khi xóa bài viết');
            }
        } catch (e) {
            message.error('Không thể kết nối');
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) return;
        try {
            setLoading(true);
            let successCount = 0;
            let failedCount = 0;
            for (const key of selectedRowKeys) {
                const res = await lv_LoadDataAPI('wb_lv0002', 'xoaChiTiet', { lv001: key });
                if (res === true || res?.success === true) {
                    successCount += 1;
                } else {
                    failedCount += 1;
                }
            }
            if (failedCount === 0) {
                message.success(`Đã xóa ${successCount} bài viết thành công`);
            } else if (successCount > 0) {
                message.warning(`Đã xóa ${successCount} bài viết, ${failedCount} bài viết không xóa được`);
            } else {
                message.error('Không thể xóa các bài viết đã chọn');
            }
            setSelectedRowKeys([]);
            await loadData();
        } catch (error) {
            console.error('Error batch deleting articles:', error);
            message.error('Lỗi khi xóa hàng loạt bài viết');
        } finally {
            setLoading(false);
        }
    };

    // ==================== TABLE COLUMNS ====================
    const columns = [
        {
            title: 'STT',
            key: 'stt',
            align: 'center',
            width: 60,
            render: (_, record, index) => {
                if (record.isQuickRow) return (
                    <Tooltip title="Thêm nhanh (Enter)">
                        <Button
                            type="primary"
                            size="small"
                            shape="circle"
                            icon={<Plus size={14} />}
                            loading={quickLoading}
                            onClick={handleQuickSubmit}
                        />
                    </Tooltip>
                );
                // The quick row exists only at the beginning of the full
                // AntD data source, so it consumes one slot on page 1 but not
                // on later pages.
                return (currentPage - 1) * pageSize + index + (currentPage === 1 ? 0 : 1);
            },
        },
        {
            title: 'Mã danh mục',
            dataIndex: 'lv002',
            key: 'lv002',
            width: 180,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv002', 'Mã danh mục...', 'select-danh-muc');
                return (
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            openEditDrawer(record);
                        }}
                        style={{
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            fontWeight: 600,
                            color: '#597ef7',
                            fontSize: 12,
                            cursor: 'pointer',
                        }}
                    >
                        {text}
                    </button>
                );
            },
        },
        {
            title: 'Tiêu đề bài viết',
            dataIndex: 'lv003',
            key: 'lv003',
            width: 220,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv003', 'Tiêu đề bài viết...');
                return (
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            openEditDrawer(record);
                        }}
                        style={{
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            fontWeight: 600,
                            color: '#197dd3',
                            cursor: 'pointer',
                            textAlign: 'left',
                        }}
                    >
                        {text}
                    </button>
                );
            },
        },
        {
            title: 'Hành động',
            dataIndex: 'actionLink',
            key: 'actionLink',
            width: 200,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return null;
                return text || '-';
            },
        },
        {
            title: 'Mô tả SEO',
            dataIndex: 'lv008',
            key: 'lv008',
            width: 160,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv008', 'Mô tả SEO...');
                return text;
            },
        },
        {
            title: 'Từ khóa SEO',
            dataIndex: 'lv009',
            key: 'lv009',
            width: 160,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv009', 'Từ khóa SEO...');
                return text;
            },
        },
        {
            title: 'Ngôn ngữ',
            dataIndex: 'lv007',
            key: 'lv007',
            width: 110,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv007', '', 'select-lang');
                const lang = languagesList.find((l) => l.lv001 === text);
                return (
                    <span style={{
                        fontSize: 11,
                        padding: '2px 8px',
                        borderRadius: 4,
                        backgroundColor: '#e6f7ff',
                        border: '1px solid #91d5ff',
                        color: '#1890ff',
                        whiteSpace: 'nowrap',
                    }}>
                        {lang ? lang.lv002 : (text || 'vi')}
                    </span>
                );
            },
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'lv006',
            key: 'lv006',
            width: 110,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return null;
                return text;
            },
        },
    ];

    const cmsTableColumns = useCmsTableColumns({
        tableName: TABLE_NAME,
        prefTable: TABLE_PREF_KEY,
        columns,
        requiredKeys: [],
        onReload: loadData,
    
        pageSize,
        currentPage: currentPage,
    });

    useEffect(() => {
        if (cmsTableColumns.meta?.maxRows) {
            setPageSize(cmsTableColumns.meta.maxRows);
        }
        if (cmsTableColumns.meta?.curPage) {
            setCurrentPage(cmsTableColumns.meta.curPage);
        }
    }, [cmsTableColumns.meta?.maxRows, cmsTableColumns.meta?.curPage]);


    // dataSource: quick row đứng đầu
    const tableDataSource = useMemo(() => [
        { isQuickRow: true, lv001: 'QUICK_INSERT', key: 'QUICK_INSERT' },
        ...filteredList,
    ], [filteredList]);


    // ==================== RENDER ====================
    return (
        <div className={styles.khoContainer}>
            <Breadcrumb className={styles.pageBreadcrumb}>
                <Breadcrumb.Item>Trang chủ</Breadcrumb.Item>
                <Breadcrumb.Item>Quản lý Website</Breadcrumb.Item>
                <Breadcrumb.Item>Nội dung chi tiết</Breadcrumb.Item>
            </Breadcrumb>

            {/* Header */}
            <div className={styles.khoHeader}>
                <div className={styles.khoTitle}>
                    <FileText size={28} />
                    <div>
                        <Typography.Title level={3} className={styles.khoTitleText}>
                            Nội dung chi tiết
                        </Typography.Title>
                        <Typography.Text type="secondary">
                            Quản lý toàn bộ bài viết chi tiết của các danh mục nội dung trên website.
                        </Typography.Text>
                    </div>
                </div>
                <Space className={styles.khoActions} wrap>
                    <Input
                        placeholder="Tìm theo mã danh mục, tiêu đề, ngôn ngữ..."
                        allowClear
                        prefix={<Search size={16} />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value || '')}
                        className={styles.khoSearch}
                    />
                    <Button
                        icon={<ReloadOutlined />}
                        onClick={() => { loadData(); message.success('Đã làm mới dữ liệu'); }}
                    >
                        Làm mới
                    </Button>
                    <Tooltip title="Xuất dữ liệu">
                        <Dropdown menu={{ items: exportMenuItems }} trigger={['click']} placement="bottomRight">
                            <Button icon={<DownloadOutlined />}>Xuất file</Button>
                        </Dropdown>
                    </Tooltip>
                    <Button type="primary" icon={<Plus size={16} />} onClick={openAddDrawer}>
                        Thêm nội dung chi tiết
                    </Button>
                </Space>
            </div>



            {/* Action Toolbar */}
            <div className={styles.batchActionBar}>
                <span style={{ fontWeight: 600, color: '#197dd3', marginRight: 8 }}>Hành động:</span>
                <Tooltip title={selectedRecord ? 'Chỉnh sửa bài viết đã chọn' : 'Chọn duy nhất 1 dòng để chỉnh sửa'}>
                    <Button
                        type="primary"
                        icon={<Edit size={15} />}
                        disabled={selectedRowKeys.length !== 1}
                        onClick={() => {
                            const record = filteredList.find(item => item.lv001 === selectedRowKeys[0]);
                            if (record) openEditDrawer(record);
                        }}
                    >
                        Chỉnh sửa
                    </Button>
                </Tooltip>
                <Popconfirm
                    title="Xóa bài viết"
                    description={`Bạn có chắc chắn muốn xóa ${selectedRowKeys.length} bài viết đã chọn?`}
                    onConfirm={handleBatchDelete}
                    okText="Đồng ý"
                    cancelText="Hủy"
                    disabled={selectedRowKeys.length === 0}
                >
                    <Button danger icon={<Trash2 size={15} />} disabled={selectedRowKeys.length === 0}>
                        Xóa đã chọn
                    </Button>
                </Popconfirm>
                {selectedRowKeys.length > 0 ? (
                    <span style={{ marginLeft: 'auto', color: '#1677ff', fontSize: 13 }}>
                        Đang chọn: <b>{selectedRowKeys.length}</b> bài viết
                    </span>
                ) : (
                    <span style={{ marginLeft: 'auto', color: '#bfbfbf', fontSize: 13 }}>
                        Tích chọn ô vuông để sử dụng hành động • Click vào dòng để mở chi tiết
                    </span>
                )}
                    {cmsTableColumns.selector}
</div>

            {/* Main Table */}
            <Card className={styles.mainCard}>
<Table
                    rowKey="lv001"
                    columns={cmsTableColumns.displayColumns}
                    dataSource={tableDataSource}
                    loading={loading}
                    bordered
                    size="small"
                    scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
                    rowSelection={{
                        selectedRowKeys,
                        onChange: setSelectedRowKeys,
                        getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
                    }}
                    onRow={(record) => ({
                        onClick: () => {
                            if (record.isQuickRow) return;
                            setSelectedRowKeys([record.lv001]);
                        },
                        style: {
                            cursor: record.isQuickRow ? 'default' : 'pointer',
                            background: selectedRowKeys.includes(record.lv001) ? '#e6f4ff' : undefined,
                        },
                    })}
                    pagination={{
            ...cmsTableColumns.paginationProps,
                        current: currentPage,
                        pageSize,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `Tổng ${total - 1} bài viết`,
                        onChange: (page, size) => { setCurrentPage(page); setPageSize(size); },
                        pageSizeOptions: ['15', '30', '50', '100'],
                    }}
                />
            </Card>

            {/* Drawer Thêm / Sửa bài viết */}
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
                                {editingRecord ? 'Cập nhật nội dung chi tiết' : 'Thêm nội dung chi tiết'}
                            </span>
                        </div>
                        <Button
                            type="text"
                            className={styles.drawerHeaderActionButton}
                            icon={isDrawerExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                            onClick={() => setIsDrawerExpanded((prev) => !prev)}
                        >
                            {isDrawerExpanded ? 'Thu nhỏ' : 'Mở rộng'}
                        </Button>
                    </div>
                }
                open={isDrawerVisible}
                onClose={closeDrawer}
                width={isDrawerExpanded ? "calc(100vw - var(--sidebar-width, 270px))" : 900}
                placement="right"
                className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
                footer={
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                        <Button size="large" onClick={closeDrawer}>Hủy</Button>
                        <Button
                            type="primary"
                            size="large"
                            loading={submitting}
                            onClick={() => articleForm.submit()}
                        >
                            Đồng ý
                        </Button>
                    </div>
                }
            >
                <Form
                    form={articleForm}
                    layout="vertical"
                    onFinish={handleSubmit}
                    className={styles.customForm}
                >
                    <Card bordered className={styles.cardShadow}>
                        <Divider orientation="center" className={styles.dividerSolid}>
                            NỘI DUNG CHI TIẾT BÀI VIẾT
                        </Divider>
                        <Row gutter={24}>
                            {/* Mã danh mục */}
                            <Col span={12}>
                                <Form.Item
                                    name="lv002"
                                    label="Mã danh mục nội dung"
                                    rules={[{ required: true, message: 'Vui lòng chọn mã danh mục!' }]}
                                >
                                    <SelectNoiDungWebsite
                                        placeholder="Chọn mã danh mục"
                                    />
                                </Form.Item>
                            </Col>
                            {/* Ngôn ngữ */}
                            <Col span={12}>
                                <Form.Item
                                    name="lv007"
                                    label="Ngôn ngữ"
                                    rules={[{ required: true, message: 'Vui lòng chọn ngôn ngữ!' }]}
                                >
                                    <SelectNgonNguWebsite
                                        placeholder="Chọn ngôn ngữ"
                                    />
                                </Form.Item>
                            </Col>
                            {/* Tiêu đề */}
                            <Col span={24}>
                                <Form.Item
                                    name="lv003"
                                    label="Tiêu đề / Chủ đề bài viết"
                                    rules={[{ required: true, message: 'Vui lòng nhập tiêu đề bài viết!' }]}
                                >
                                    <Input placeholder="Nhập tiêu đề..." />
                                </Form.Item>
                            </Col>
                            {/* Tóm tắt */}
                            <Col span={24}>
                                <Form.Item
                                        name="lv004"
                                        label="Tóm tắt / Nội dung ngắn"
                                        valuePropName="value"
                                    >
                                        <LegacyHtmlEditor
                                            placeholder="Mô tả ngắn gọn về bài viết bằng HTML..."
                                            minHeight="220px"
                                        />
                                    </Form.Item>
                            </Col>
                            {/* Nội dung chi tiết */}
                            <Col span={24}>
                                <Form.Item noStyle shouldUpdate={(prev, curr) => prev.lv005 !== curr.lv005 || prev.lv002 !== curr.lv002}>
                                    {({ getFieldValue, setFieldsValue }) => {
                                        const val = getFieldValue('lv005') || '';
                                        const catCode = getFieldValue('lv002');
                                        const isJson = (str) => {
                                            try {
                                                if (!str) return false;
                                                const trimmed = String(str).trim();
                                                return (trimmed.startsWith('{') || trimmed.startsWith('[')) && typeof JSON.parse(trimmed) === 'object';
                                            } catch (e) { return false; }
                                        };
                                        const showStructured = hasFeature('websiteStructuredContentEditor') && (isJson(val) || ['126', '127', '128', 126, 127, 128].includes(catCode));
                                        if (showStructured && !isJson(val) && !editingRecord) {
                                            let template = '{}';
                                            if (Number(catCode) === 126) template = JSON.stringify({ items: [{ value: '15+', label: 'Năm kinh nghiệm' }] }, null, 2);
                                            else if (Number(catCode) === 127) template = JSON.stringify({ tagline: '', titleMain: '', titleAccent: '', titleSuffix: '', description: '', primaryCta: '', secondaryCta: '', securityBadge: '', performanceBadge: '' }, null, 2);
                                            else if (Number(catCode) === 128) template = JSON.stringify({ title: '', subtitle: '', steps: [] }, null, 2);
                                            setTimeout(() => setFieldsValue({ lv005: template }), 0);
                                        }
                                        return (
                                            <Form.Item
                                                name="lv005"
                                                label="Nội dung chi tiết"
                                                valuePropName="value"
                                            >
                                                {showStructured ? (
                                                    <StructuredJsonEditor />
                                                ) : (
                                                    <LegacyHtmlEditor placeholder="Nhập nội dung đầy đủ bài viết bằng HTML..." minHeight="460px" />
                                                )}
                                            </Form.Item>
                                        );
                                    }}
                                </Form.Item>
                            </Col>
                            {/* SEO */}
                            <Col span={24}>
                                <Divider orientation="left" style={{ fontSize: 13, color: '#8c8c8c' }}>
                                    SEO CONFIGURATION
                                </Divider>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv008" label="Mô tả SEO (SEO Description)">
                                    <Input.TextArea rows={2} placeholder="SEO Description..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv009" label="Từ khóa SEO (SEO Keywords)">
                                    <Input.TextArea rows={2} placeholder="SEO Keywords, ngăn cách bởi dấu phẩy..." />
                                </Form.Item>
                            </Col>
                        </Row>
                    </Card>
                </Form>
            </Drawer>
        </div>
    );
};

export default NoiDungChiTiet;
