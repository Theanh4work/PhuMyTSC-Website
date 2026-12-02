import {
    DownloadOutlined,
    FileExcelOutlined,
    FileWordOutlined,
    IeOutlined,
    ReloadOutlined,
    GlobalOutlined,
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
    Pagination,
    Row,
    Space,
    Statistic,
    Table,
    Tooltip,
    Typography,
    Switch,
    Select,
} from 'antd';
import { saveAs } from 'file-saver';
import { Edit, FolderOpen, Plus, Search, Trash2, UserCircle2, ArrowLeft, FileText, Maximize2, Minimize2, Lock, Unlock } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import LegacyHtmlEditor from '../../../components/LegacyHtmlEditor/LegacyHtmlEditor';
import StructuredJsonEditor from '../../../components/StructuredJsonEditor/StructuredJsonEditor';
import { useAuth } from '../../../contexts/AuthContext';
import { getCmsListJsonMeta, lv_LoadDataAPI, saveLocalCmsTablePreferences } from '../../../services/apiServices';
import styles from './QLWeb.module.css';
import { ColumnSelector } from '../../../components/common';
import useBackendColumnManager, { buildDisplayColumnsFromBackend } from '../../../hooks/useBackendColumnManager';

const TABLE_PREF_KEY = 'wb_lv0001';


const QuanLyNoiDung = () => {
    const { hasFeature = () => false } = useAuth();
    // ==================== STATE MANAGEMENT ====================
    const [danhMucList, setDanhMucList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
    const [drawerMode, setDrawerMode] = useState('danhmuc'); // 'danhmuc' | 'chitiet' | 'them_sua_chitiet'
    const [editingDanhMuc, setEditingDanhMuc] = useState(null);
    const [categoryForm] = Form.useForm();

    // Table Selection & Pagination
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(11);
    const [totalRows, setTotalRows] = useState(0);
    const [backendColumns, setBackendColumns] = useState([]);
    const [backendSortNum, setBackendSortNum] = useState(0);
    const [backendOrderList, setBackendOrderList] = useState('');

    const [quickRowData, setQuickRowData] = useState({
        lv003: '',
        lv002: '',
        lv005: 1,
        lv006: 1,
        lv007: 0,
    });

    // Detail Articles State (wb_lv0002)
    const [activeDanhMucCode, setActiveDanhMucCode] = useState(null);
    const [activeDanhMucTitle, setActiveDanhMucTitle] = useState(null);
    const [chiTietList, setChiTietList] = useState([]);
    const [filteredArticleList, setFilteredArticleList] = useState([]);
    const [articleSearchText, setArticleSearchText] = useState('');
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [editingChiTiet, setEditingChiTiet] = useState(null);
    const [articleForm] = Form.useForm();
    const [languagesList, setLanguagesList] = useState([]);
    const [selectedArticleKey, setSelectedArticleKey] = useState(null);

    // ==================== LOAD DATA ====================
    const loadDanhMucData = useCallback(async (page = currentPage, size = pageSize, search = searchText) => {
        setLoading(true);
        try {
            const res = await lv_LoadDataAPI('wb_lv0001', 'loadData', {
                prefTable: 'wb_lv0001',
                curPage: page,
                maxRows: size,
                searchText: search,
            });
            const meta = getCmsListJsonMeta('wb_lv0001', 'wb_lv0001');
            const rows = Array.isArray(res) ? res : (res?.data || res?.rows || []);
            if (rows.length > 0) {
                const mapped = rows.map((item) => ({
                    ...item,
                    key: item.lv001,
                }));
                setDanhMucList(mapped);
                setFilteredList(mapped);
                setTotalRows(Number(res?.total) || Number(meta?.total) || rows.length || 0);
                setBackendColumns(meta?.columns || []);
                setBackendSortNum(meta?.sortNum || 0);
                setBackendOrderList(meta?.orderList || '');
                // `meta` is cached for column preferences and may still contain
                // the previous page. The requested page is the source of truth
                // for this load; stale metadata must not send the table back to
                // page 1 after a successful page change.
                setCurrentPage(Number(res?.curPage) || page);
                setPageSize(Number(res?.maxRows) || size);
            } else {
                setDanhMucList([]);
                setFilteredList([]);
                setTotalRows(Number(res?.total) || Number(meta?.total) || 0);
                setBackendColumns(meta?.columns || []);
                setBackendSortNum(meta?.sortNum || 0);
                setBackendOrderList(meta?.orderList || '');
            }
        } catch (error) {
            console.error('Error loading Danh mục:', error);
            message.error('Không thể tải danh sách Danh mục');
        } finally {
            setLoading(false);
        }
    }, [currentPage, pageSize, searchText]);

    const loadLanguages = async () => {
        try {
            const data = await lv_LoadDataAPI('wb_lv0018', 'loadLanguages');
            if (data && Array.isArray(data)) {
                setLanguagesList(data);
            }
        } catch (error) {
            console.error('Error loading languages:', error);
            setLanguagesList([
                { lv001: 'vi', lv002: 'Tiếng Việt' },
                { lv001: 'en', lv002: 'English' }
            ]);
        }
    };

    const loadChiTietData = async (catCode) => {
        setLoadingDetail(true);
        try {
            const data = await lv_LoadDataAPI('wb_lv0002', 'loadData', { lv002: catCode });
            if (data && Array.isArray(data)) {
                const mapped = data.map((item) => {
                    const parentCategory = danhMucList.find((category) => category.lv001 === item.lv002);
                    return {
                        ...item,
                        actionLink: parentCategory?.lv002 || '',
                    };
                });
                setChiTietList(mapped);
                setFilteredArticleList(mapped);
            } else {
                setChiTietList([]);
                setFilteredArticleList([]);
            }
        } catch (error) {
            console.error('Error loading chi tiet:', error);
            message.error('Không thể tải danh sách bài viết');
        } finally {
            setLoadingDetail(false);
        }
    };

    useEffect(() => {
        loadDanhMucData(currentPage, pageSize, searchText);
    }, [currentPage, pageSize, searchText, loadDanhMucData]);

    useEffect(() => {
        loadLanguages();
    }, []);

    // ==================== SEARCH & FILTERS ====================
    const handleSearchChange = (val) => {
        setSearchText(val);
        setCurrentPage(1);
    };

    const handleArticleSearch = useCallback(
        (val) => {
            const searchLower = val?.toLowerCase().trim() || '';
            if (!searchLower) {
                setFilteredArticleList(chiTietList);
                return;
            }
            const match = (v) => v?.toString().toLowerCase().includes(searchLower);
            const filtered = chiTietList.filter((item) => match(item.lv003) || match(item.lv004) || match(item.lv005) || match(item.actionLink));
            setFilteredArticleList(filtered);
        },
        [chiTietList],
    );

    useEffect(() => {
        handleArticleSearch(articleSearchText);
    }, [articleSearchText, handleArticleSearch]);

    // ==================== EXPORT FUNCTIONS ====================
    const exportTitle = useMemo(() => {
        return (isDrawerVisible && drawerMode === 'chitiet')
            ? `DanhSachBaiViet_${activeDanhMucCode}`
            : 'DanhSachDanhMucNoiDung';
    }, [isDrawerVisible, drawerMode, activeDanhMucCode]);

    const getDataForExport = useCallback(async () => {
        if (isDrawerVisible && drawerMode === 'chitiet') {
            if (!chiTietList || chiTietList.length === 0) return [];
            return chiTietList.map((item, index) => ({
                STT: index + 1,
                'Tiêu đề': item.lv003 || '',
                'Hành động': item.actionLink || '',
                'Nội dung': item.lv005 || '',
                'Ngày đăng': item.lv006 || '',
                'Ngôn ngữ': item.lv007 || '',
                'SEO Description': item.lv008 || '',
                'SEO Keywords': item.lv009 || '',
            }));
        }
        const exportResult = await lv_LoadDataAPI('wb_lv0001', 'loadWebsiteData', {
            prefTable: 'wb_lv0001',
            searchText,
        });
        const allRows = Array.isArray(exportResult) ? exportResult : (exportResult?.data || exportResult?.rows || []);
        return allRows.map((item, index) => ({
            STT: index + 1,
            'Mã nội dung': item.lv001 || '',
            'Hành động': item.lv002 || '',
            'Chủ đề': item.lv003 || '',
            'Ngày tạo': item.lv004 || '',
            'Hoạt động': item.lv005 === 1 ? 'Bật' : 'Tắt',
            'Hiện tiêu đề': item.lv006 === 1 ? 'Hiện' : 'Ẩn',
            'Khóa / Duyệt': item.lv007 === 1 ? 'Khóa' : 'Mở',
        }));
    }, [isDrawerVisible, drawerMode, chiTietList, searchText]);

    const createHTMLTable = useCallback((data, title) => {
        if (!data || data.length === 0) return '';
        const headers = Object.keys(data[0]);
        let tableHTML = `
        <h2 style="text-align: center; color: #262626; margin-bottom: 20px;">${title}</h2>
        <table border="1" style="border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 12px;">
            <thead>
                <tr style="background-color: #1890ff; color: white; font-weight: bold; text-align: center;">
                    ${headers.map((h) => `<th style="padding: 8px; border: 1px solid #ddd;">${h}</th>`).join('')}
                </tr>
            </thead>
            <tbody>`;
        data.forEach((row, idx) => {
            const bgColor = idx % 2 === 0 ? '#ffffff' : '#f9f9f9';
            tableHTML += `<tr style="background-color: ${bgColor};">`;
            headers.forEach((header) => {
                tableHTML += `<td style="padding: 8px; border: 1px solid #ddd;">${row[header] ?? ''}</td>`;
            });
            tableHTML += '</tr>';
        });
        tableHTML += '</tbody></table>';
        return tableHTML;
    }, []);

    const exportToExcel = useCallback(async () => {
        const data = await getDataForExport();
        if (data.length === 0) { message.warning('Không có dữ liệu để xuất!'); return; }
        const worksheet = XLSX.utils.json_to_sheet(data);
        const keys = Object.keys(data[0]);
        worksheet['!cols'] = keys.map((key) => ({
            wch: Math.max(key.length, ...data.map((row) => (row[key] ? row[key].toString().length : 0))) + 2,
        }));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, exportTitle);
        XLSX.writeFile(workbook, `${exportTitle}.xlsx`);
        message.success('Đã xuất file Excel thành công!');
    }, [getDataForExport, exportTitle]);

    const exportToWord = useCallback(async () => {
        const data = await getDataForExport();
        if (data.length === 0) { message.warning('Không có dữ liệu để xuất!'); return; }
        const tableContent = createHTMLTable(data, exportTitle.toUpperCase());
        const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>${exportTitle}</title></head>
        <body>${tableContent}</body></html>`;
        const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
        saveAs(blob, `${exportTitle}.doc`);
        message.success('Đã xuất file Word thành công!');
    }, [createHTMLTable, getDataForExport, exportTitle]);

    const exportToWeb = useCallback(async () => {
        const data = await getDataForExport();
        if (data.length === 0) { message.warning('Không có dữ liệu để xuất!'); return; }
        const tableContent = createHTMLTable(data, exportTitle.toUpperCase());
        const html = `<html><head><meta charset='utf-8'><title>${exportTitle}</title>
        <style>body{font-family:Arial,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}
        th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background-color:#007bff;color:white;}
        tr:nth-child(even){background-color:#f2f2f2;}tr:hover{background-color:#e6f7ff;}</style>
        </head><body>${tableContent}</body></html>`;
        const blob = new Blob(['\ufeff', html], { type: 'text/html' });
        saveAs(blob, `${exportTitle}.html`);
        message.success('Đã xuất file Web thành công!');
    }, [createHTMLTable, getDataForExport, exportTitle]);

    const exportMenuItems = useMemo(() => [
        { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
        { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
        { key: 'html', label: 'Tạo tập tin Web', icon: <IeOutlined />, onClick: exportToWeb },
    ], [exportToExcel, exportToWord, exportToWeb]);

    const handleRefresh = useCallback(() => {
        loadDanhMucData();
        message.success('Đã làm mới dữ liệu');
    }, [loadDanhMucData]);

    // ==================== INLINE ACTIONS (UPDATE SWITCH) ====================
    const handleUpdateInlineField = async (id, field, value) => {
        try {
            const res = await lv_LoadDataAPI('wb_lv0001', 'updateInlineField', { lv001: id, field, value });
            if (res && (res.success || res === true || res === 1)) {
                message.success('Cập nhật trạng thái thành công');
                const updateRow = (item) => (
                    String(item.lv001) === String(id)
                        ? { ...item, [field]: value }
                        : item
                );

                // The table renders `filteredList`, so keep it in sync with the
                // source list after a successful inline update. This makes the
                // controlled Switch receive the new value without a refresh.
                setDanhMucList(prev => prev.map(updateRow));
                setFilteredList(prev => prev.map(updateRow));
            } else {
                message.error('Không thể cập nhật trạng thái');
            }
        } catch (error) {
            console.error('Error updating inline field:', error);
            message.error('Lỗi khi cập nhật trạng thái');
        }
    };

    // ==================== CATEGORY ACTIONS (wb_lv0001) ====================
    const handleAdd = () => {
        setEditingDanhMuc(null);
        setDrawerMode('danhmuc');
        categoryForm.resetFields();
        categoryForm.setFieldsValue({
            lv005: 1,
            lv006: 1,
            lv007: 0
        });
        setIsDrawerVisible(true);
    };

    const handleEdit = (record) => {
        setEditingDanhMuc(record);
        setDrawerMode('danhmuc');
        categoryForm.setFieldsValue({ ...record });
        setIsDrawerVisible(true);
    };

    const handleDelete = async (catCode) => {
        try {
            const result = await lv_LoadDataAPI('wb_lv0001', 'xoaDanhMuc', { lv001: catCode });
            if (result === true || (result && result.success !== false)) {
                message.success('Xóa danh mục thành công');
                loadDanhMucData();
            } else {
                message.error(result?.message || 'Không thể xóa danh mục');
            }
        } catch (error) {
            message.error('Không thể xóa danh mục');
        }
    };

    const handleCategorySubmit = async (values) => {
        try {
            // `lv004` is the immutable creation date and is not part of the
            // edit form. Do not send an empty/undefined value on update,
            // otherwise the legacy API overwrites it with 01/01/1900.
            const payload = editingDanhMuc
                ? {
                    ...values,
                    lv001: editingDanhMuc.lv001,
                    lv004: editingDanhMuc.lv004,
                }
                : values;
            const result = editingDanhMuc
                ? await lv_LoadDataAPI('wb_lv0001', 'suaDanhMuc', payload)
                : await lv_LoadDataAPI('wb_lv0001', 'themDanhMuc', payload);

            if (result === -2) {
                message.error('Mã nội dung đã tồn tại');
                return;
            }
            if (result === true || (result && result.success !== false)) {
                message.success(editingDanhMuc ? 'Cập nhật danh mục thành công' : 'Thêm danh mục thành công');
            setIsDrawerVisible(false);
            loadDanhMucData();
            } else {
                message.error(result?.message || 'Lỗi khi lưu danh mục');
            }
        } catch (error) {
            message.error('Lỗi khi lưu danh mục');
        }
    };

    const handleQuickSubmit = async () => {
        if (!quickRowData.lv003) {
            message.warning('Vui lòng nhập tên chủ đề!');
            return;
        }
        try {
            setLoading(true);
            const payload = {
                lv003: quickRowData.lv003,
                lv002: quickRowData.lv002 || '',
                lv005: quickRowData.lv005 ?? 1,
                lv006: quickRowData.lv006 ?? 1,
                lv007: quickRowData.lv007 ?? 0,
            };
            const result = await lv_LoadDataAPI('wb_lv0001', 'themDanhMuc', payload);
            if (result === -2) {
                message.error('Mã đã tồn tại');
                return;
            }
            message.success('Thêm nhanh thành công');
            setQuickRowData({
                lv003: '',
                lv002: '',
                lv005: 1,
                lv006: 1,
                lv007: 0,
            });
            loadDanhMucData();
        } catch (error) {
            message.error('Lỗi khi thêm nhanh');
        } finally {
            setLoading(false);
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) return;
        try {
            setLoading(true);
            for (const key of selectedRowKeys) {
                await lv_LoadDataAPI('wb_lv0001', 'xoaDanhMuc', { lv001: key });
            }
            message.success(`Đã xóa ${selectedRowKeys.length} danh mục`);
            setSelectedRowKeys([]);
            loadDanhMucData();
        } catch (error) {
            message.error('Lỗi khi xóa hàng loạt');
        } finally {
            setLoading(false);
        }
    };

    const handleBatchEdit = () => {
        if (selectedRowKeys.length !== 1) {
            message.info('Chọn duy nhất 1 dòng để sửa');
            return;
        }
        const record = danhMucList.find((item) => item.lv001 === selectedRowKeys[0]);
        if (record) handleEdit(record);
    };

    // ==================== DETAIL / ARTICLE ACTIONS (wb_lv0002) ====================
    const handleOpenDetails = (record) => {
        setActiveDanhMucCode(record.lv001);
        setActiveDanhMucTitle(record.lv003);
        setDrawerMode('chitiet');
        setArticleSearchText('');
        setIsDrawerVisible(true);
        loadChiTietData(record.lv001);
    };

    const handleAddArticle = () => {
        setEditingChiTiet(null);
        articleForm.resetFields();
        articleForm.setFieldsValue({
            lv002: activeDanhMucCode,
            lv007: 'vi'
        });
        setDrawerMode('them_sua_chitiet');
    };

    const handleEditArticle = (record) => {
        setEditingChiTiet(record);
        articleForm.setFieldsValue({ ...record });
        setDrawerMode('them_sua_chitiet');
    };

    const handleArticleSubmit = async (values) => {
        try {
            setLoadingDetail(true);
            const payload = {
                ...values,
                lv002: activeDanhMucCode,
                lv004: values.lv004 != null ? String(values.lv004) : '',
                lv005: values.lv005 != null ? String(values.lv005) : '',
            };
            if (editingChiTiet) {
                payload.lv001 = editingChiTiet.lv001;
            }
            const result = editingChiTiet
                ? await lv_LoadDataAPI('wb_lv0002', 'suaChiTiet', payload)
                : await lv_LoadDataAPI('wb_lv0002', 'themChiTiet', payload);

            if (result) {
                message.success(editingChiTiet ? 'Cập nhật bài viết thành công' : 'Thêm bài viết thành công');
                setDrawerMode('chitiet');
                loadChiTietData(activeDanhMucCode);
            } else {
                message.error('Lỗi khi lưu bài viết');
            }
        } catch (error) {
            console.error('Error submitting article:', error);
            message.error('Lỗi khi lưu bài viết');
        } finally {
            setLoadingDetail(false);
        }
    };

    // ==================== RENDER INPUTS ====================
    const renderQuickInput = (field, placeholder) => {
        return (
            <Input
                size='small'
                placeholder={placeholder}
                value={quickRowData[field]}
                onChange={(e) => setQuickRowData({ ...quickRowData, [field]: e.target.value })}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') handleQuickSubmit();
                }}
                style={{ borderRadius: '4px' }}
            />
        );
    };

    // ==================== TABLE COLUMNS ====================
    const columns = [
        {
            title: 'STT',
            key: 'stt',
            align: 'center',
            width: 80,
            render: (text, record, index) => {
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
                return currentPage === 1 ? index : (currentPage - 1) * pageSize + index;
            },
        },
        {
            title: 'Mã nội dung',
            dataIndex: 'lv001',
            key: 'lv001',
            width: 160,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return <Typography.Text type='secondary'>Tự động</Typography.Text>;
                return (
                    <Button
                        type="link"
                        onClick={() => handleOpenDetails(record)}
                        style={{ fontWeight: 600, color: '#197dd3', padding: 0 }}
                    >
                        {text}
                    </Button>
                );
            },
        },
        {
            title: 'Chủ đề',
            dataIndex: 'lv003',
            key: 'lv003',
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv003', 'Tên chủ đề...');
                return (
                    <Typography.Text
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleOpenDetails(record)}
                    >
                        {text}
                    </Typography.Text>
                );
            },
        },
        {
            title: 'Hành động',
            dataIndex: 'lv002',
            key: 'lv002',
            width: 220,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv002', 'Hành động...');
                return text || '-';
            },
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'lv004',
            key: 'lv004',
            width: 140,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return null;
                return text;
            }
        },
        {
            title: 'Hoạt động',
            dataIndex: 'lv005',
            key: 'lv005',
            width: 120,
            align: 'center',
            render: (val, record) => {
                if (record.isQuickRow) {
                    return (
                        <Switch
                            size="small"
                            checked={quickRowData.lv005 === 1}
                            onChange={(checked) => setQuickRowData(prev => ({ ...prev, lv005: checked ? 1 : 0 }))}
                            checkedChildren="Bật"
                            unCheckedChildren="Tắt"
                        />
                    );
                }
                return (
                    <Switch
                        checked={Number(val) === 1}
                        onChange={(checked) => handleUpdateInlineField(record.lv001, 'lv005', checked ? 1 : 0)}
                        checkedChildren="Bật"
                        unCheckedChildren="Tắt"
                    />
                );
            }
        },
        {
            title: 'Hiện tiêu đề',
            dataIndex: 'lv006',
            key: 'lv006',
            width: 120,
            align: 'center',
            render: (val, record) => {
                if (record.isQuickRow) {
                    return (
                        <Switch
                            size="small"
                            checked={quickRowData.lv006 === 1}
                            onChange={(checked) => setQuickRowData(prev => ({ ...prev, lv006: checked ? 1 : 0 }))}
                            checkedChildren="Hiện"
                            unCheckedChildren="Ẩn"
                        />
                    );
                }
                return (
                    <Switch
                        checked={Number(val) === 1}
                        onChange={(checked) => handleUpdateInlineField(record.lv001, 'lv006', checked ? 1 : 0)}
                        checkedChildren="Hiện"
                        unCheckedChildren="Ẩn"
                    />
                );
            }
        },
        {
            title: 'Duyệt / Khóa',
            dataIndex: 'lv007',
            key: 'lv007',
            width: 120,
            align: 'center',
            render: (val, record) => {
                if (record.isQuickRow) {
                    return (
                        <Switch
                            size="small"
                            checked={quickRowData.lv007 === 1}
                            onChange={(checked) => setQuickRowData(prev => ({ ...prev, lv007: checked ? 1 : 0 }))}
                            checkedChildren="Khóa"
                            unCheckedChildren="Mở"
                            style={{ backgroundColor: quickRowData.lv007 === 1 ? '#ff4d4f' : undefined }}
                        />
                    );
                }
                return (
                    <Switch
                        checked={Number(val) === 1}
                        onChange={(checked) => handleUpdateInlineField(record.lv001, 'lv007', checked ? 1 : 0)}
                        checkedChildren="Khóa"
                        unCheckedChildren="Mở"
                        style={{ backgroundColor: Number(val) === 1 ? '#ff4d4f' : undefined }}
                    />
                );
            }
        },
    ];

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
        allColumns: columns,
        backendColumns,
        backendOrderList,
        backendSortNum,
        requiredKeys: [],
    });

    const displayColumns = useMemo(() => {
        return buildDisplayColumnsFromBackend(backendColumns, columns, ['stt']);
    }, [backendColumns, columns]);

    const applySettings = useCallback(async (
        newHiddenKeys,
        newSortOrder,
        nextColumnOrder = columnOrder,
        nextColumnOrderValues = columnOrderValues,
        nextSortFieldOrder = sortFieldOrder,
        nextMaxRows = pageSize,
    ) => {
        setLoading(true);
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
                maxRows: nextMaxRows,
                curPage: 1, // reset page to 1
            };

            const applyLocalPreferences = () => {
                const visibleFields = String(payload.fieldList || '')
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean);
                const columnMap = new Map(columns.map((column) => [column.key || column.dataIndex, column]));
                const nextBackendColumns = visibleFields
                    .map((field) => columnMap.get(field))
                    .filter(Boolean)
                    .map((column) => ({
                        key: column.key || column.dataIndex,
                        dataIndex: column.dataIndex || column.key,
                        title: column.title,
                    }));
                saveLocalCmsTablePreferences(TABLE_PREF_KEY, TABLE_PREF_KEY, nextPreferences);
                if (nextBackendColumns.length > 0) {
                    setBackendColumns(nextBackendColumns);
                }
                setBackendOrderList(payload.orderList || '');
                setBackendSortNum(Number(payload.sortNum || 0));
                setPageSize(nextMaxRows);
                setCurrentPage(1);
            };

            let res = null;
            try {
                res = await lv_LoadDataAPI(TABLE_PREF_KEY, 'savePrefs', {
                    lv003: TABLE_PREF_KEY,
                    ...nextPreferences,
                });
            } catch (error) {
                console.warn('Server cannot save content column preferences, using local fallback:', error);
                res = { success: false };
            }

            if (res && res.success) {
                applyLocalPreferences();
                message.success('Đã lưu cấu hình hiển thị cột');
                loadDanhMucData(1, nextMaxRows, searchText);
            } else {
                applyLocalPreferences();
                message.success('Đã lưu cấu hình hiển thị cột trên máy này');
                loadDanhMucData(1, nextMaxRows, searchText);
            }
        } catch (error) {
            console.error('Error applying column preferences:', error);
            message.error('Không thể lưu cấu hình hiển thị cột');
        } finally {
            setLoading(false);
        }
    }, [columns, createPreferencePayload, columnOrder, columnOrderValues, sortFieldOrder, pageSize, searchText, loadDanhMucData]);

    const selectedArticleRecord = filteredArticleList.find(r => r.lv001 === selectedArticleKey) || null;

    const handleDeleteArticle = async (record) => {
        if (!record) return;
        try {
            const res = await lv_LoadDataAPI('wb_lv0002', 'xoaChiTiet', { lv001: record.lv001 });
            if (res === true || res?.success === true) {
                message.success(res?.message || 'Xóa bài viết thành công');
                setSelectedArticleKey(null);
                await loadChiTietData(activeDanhMucCode);
            } else {
                message.error(res?.message || 'Lỗi khi xóa bài viết');
            }
        } catch (e) {
            message.error('Không thể kết nối');
        }
    };

    const articleColumns = [
        {
            title: 'STT',
            key: 'stt',
            align: 'center',
            width: 60,
            render: (text, record, index) => index + 1,
        },
                        {
            title: 'Tiêu đề bài viết',
            dataIndex: 'lv003',
            key: 'lv003',
            ellipsis: true,
            render: (text) => <span style={{ fontWeight: 600, color: '#197dd3' }}>{text}</span>,
        },
        {
            title: 'Hành động',
            dataIndex: 'actionLink',
            key: 'actionLink',
            ellipsis: true,
            render: (text) => text || '-',
        },
        {
            title: 'Mô tả SEO',
            dataIndex: 'lv008',
            key: 'lv008',
            ellipsis: true,
        },
        {
            title: 'Từ khóa SEO',
            dataIndex: 'lv009',
            key: 'lv009',
            ellipsis: true,
        },
        {
            title: 'Ngôn ngữ',
            dataIndex: 'lv007',
            key: 'lv007',
            width: 120,
            align: 'center',
            render: (text) => {
                const lang = languagesList.find(l => l.lv001 === text);
                return (
                    <span style={{
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor: '#e6f7ff',
                        border: '1px solid #91d5ff',
                        color: '#1890ff'
                    }}>
                        {lang ? lang.lv002 : (text || 'Tiếng Việt')}
                    </span>
                );
            }
        },
        {
            title: 'Ngày đăng',
            dataIndex: 'lv006',
            key: 'lv006',
            width: 130,
            align: 'center',
        },
    ];

    return (
        <div className={styles.khoContainer}>
            {/* 1. COMPACT TOOLBAR */}
            <div className={styles.compactToolbar}>
                {/* Tiêu đề & Icon */}
                <div className={styles.toolbarTitle}>
                    <FolderOpen size={15} />
                    <span>Danh mục Nội dung</span>
                </div>

                {/* Phân tách dọc */}
                <div className={styles.toolbarDivider} />

                {/* Nhóm Thao Tác */}
                <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
                    Thao tác:
                </span>

                <Button
                    size="small"
                    type="primary"
                    icon={<Plus size={13} />}
                    onClick={handleAdd}
                >
                    Thêm
                </Button>

                <Button
                    size="small"
                    icon={<Edit size={13} />}
                    disabled={selectedRowKeys.length !== 1}
                    onClick={handleBatchEdit}
                    type="primary"
                >
                    Sửa
                </Button>

                <Popconfirm
                    title="Xóa danh mục"
                    description={`Xóa ${selectedRowKeys.length} danh mục đã chọn?`}
                    onConfirm={handleBatchDelete}
                    disabled={selectedRowKeys.length === 0}
                >
                    <Button
                        size="small"
                        danger
                        icon={<Trash2 size={13} />}
                        disabled={selectedRowKeys.length === 0}
                    >
                        Xóa
                    </Button>
                </Popconfirm>

                {/* Làm mới dữ liệu */}
                <Tooltip title="Làm mới dữ liệu">
                    <Button
                        size="small"
                        icon={<ReloadOutlined style={{ fontSize: 12 }} />}
                        onClick={handleRefresh}
                    >
                        Làm mới
                    </Button>
                </Tooltip>

                {/* Xuất file */}
                <Tooltip title="Xuất dữ liệu">
                    <Dropdown menu={{ items: exportMenuItems }} trigger={['click']} placement="bottomRight">
                        <Button
                            size="small"
                            icon={<DownloadOutlined style={{ fontSize: 12 }} />}
                        >
                            Xuất file
                        </Button>
                    </Dropdown>
                </Tooltip>

                {/* Cố định góc bên phải: Đếm số dòng đã chọn & selector */}
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {selectedRowKeys.length > 0 && (
                        <span style={{ fontSize: 12, color: '#8c8c8c' }}>
                            Đã chọn <b>{selectedRowKeys.length}</b> dòng
                        </span>
                    )}
                    <ColumnSelector
                        allColumns={columns}
                        toggleableColumns={toggleableColumns}
                        hiddenKeys={hiddenKeys}
                        showSort={true}
                        sortOrder={sortOrder}
                        sortFieldOrder={sortFieldOrder}
                        sortFieldOptions={sortFieldOptions}
                        columnOrder={columnOrder}
                        columnOrderValues={columnOrderValues}
                        showColumnOrder={true}
                        maxRows={pageSize}
                        applySettings={applySettings}
                    />
                </div>
            </div>

            {/* 2. CARD CHỨA BỘ LỌC VÀ BẢNG DỮ LIỆU */}
            <Card className={styles.mainCard}>
                {/* PHẦN LỌC & TÌM KIẾM RIÊNG BIỆT */}
                <div className={styles.filterSection}>
                    <Input
                        size="small"
                        placeholder="Tìm theo mã, chủ đề..."
                        allowClear
                        prefix={<Search size={14} />}
                        value={searchText}
                        onChange={(e) => handleSearchChange(e.target.value || '')}
                        style={{ width: 320 }}
                    />
                </div>
                <Table
                    rowKey='lv001'
                    rowSelection={{
                        selectedRowKeys,
                        onChange: setSelectedRowKeys,
                        getCheckboxProps: (record) => ({
                            disabled: record.isQuickRow,
                        }),
                    }}
                    columns={displayColumns}
                    dataSource={[{ isQuickRow: true, lv001: 'QUICK_INSERT', key: 'QUICK_INSERT' }, ...filteredList]}
                    loading={loading}
                    bordered
                    scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
                    pagination={false}
                />
                <Pagination
                    current={currentPage}
                    pageSize={pageSize}
                    total={totalRows}
                    showSizeChanger
                    showQuickJumper
                    showTotal={(total) => `Tổng ${total} danh mục`}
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
                        {drawerMode === 'danhmuc' && (editingDanhMuc ? 'Cập nhật danh mục' : 'Thêm danh mục mới')}
                        {drawerMode === 'chitiet' && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <FileText size={20} />
                                <span>Chi tiết bài viết: {activeDanhMucTitle} ({activeDanhMucCode})</span>
                            </div>
                        )}
                        {drawerMode === 'them_sua_chitiet' && (
                            <div className={styles.drawerHeaderLeft}>
                                <button
                                    type="button"
                                    className={styles.drawerHeaderBackButton}
                                    onClick={() => setDrawerMode('chitiet')}
                                    aria-label="Quay lại"
                                >
                                    <ArrowLeft size={22} />
                                </button>
                                <span className={styles.drawerHeaderLabel}>
                                    {editingChiTiet ? 'Cập nhật bài viết' : 'Thêm bài viết mới'}
                                </span>
                            </div>
                        )}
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
                    setIsDrawerVisible(false);
                    setEditingDanhMuc(null);
                    setEditingChiTiet(null);
                    setActiveDanhMucCode(null);
                    setActiveDanhMucTitle(null);
                    categoryForm.resetFields();
                    articleForm.resetFields();
                }}
                width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 900}
                placement='right'
                className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
                footer={
                    drawerMode !== 'chitiet' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                            <Button
                                size='large'
                                onClick={() => {
                                    if (drawerMode === 'them_sua_chitiet') {
                                        setDrawerMode('chitiet');
                                    } else {
                                        setIsDrawerVisible(false);
                                    }
                                }}
                            >
                                Hủy
                            </Button>
                            <Button
                                type='primary'
                                size='large'
                                onClick={() => {
                                    if (drawerMode === 'danhmuc') categoryForm.submit();
                                    if (drawerMode === 'them_sua_chitiet') articleForm.submit();
                                }}
                            >
                                Đồng ý
                            </Button>
                        </div>
                    )
                }
            >
                {/* 1. Category Form View */}
                {drawerMode === 'danhmuc' && (
                    <Form
                        form={categoryForm}
                        layout='vertical'
                        onFinish={handleCategorySubmit}
                        className={styles.customForm}
                    >
                        <Card bordered className={styles.cardShadow}>
                            <Divider orientation="center" className={styles.dividerSolid}>
                                THÔNG TIN DANH MỤC
                            </Divider>

                            <Row gutter={24}>
                                {editingDanhMuc ? (
                                    <Col span={24}>
                                        <Form.Item label='Mã nội dung'>
                                            <Input value={editingDanhMuc.lv001} disabled />
                                        </Form.Item>
                                    </Col>
                                ) : (
                                    <Col span={24}>
                                        <Typography.Text type='secondary'>Mã nội dung được hệ thống tự động tạo.</Typography.Text>
                                    </Col>
                                )}
                                <Col span={24}>
                                    <Form.Item
                                        name='lv003'
                                        label='Chủ đề / Tên danh mục'
                                        rules={[
                                            { required: true, message: 'Vui lòng nhập tên chủ đề!' },
                                            { max: 255, message: 'Tối đa 255 ký tự!' },
                                        ]}
                                    >
                                        <Input placeholder='VD: Tin tức nổi bật, Sự kiện...' maxLength={255} />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name='lv002'
                                        label='Hành động (Action Link)'
                                    >
                                        <Input placeholder='Đường dẫn liên kết hoặc lệnh...' />
                                    </Form.Item>
                                </Col>
                                <Col span={8}>
                                    <Form.Item name="lv005" label={"Ho\u1ea1t \u0111\u1ed9ng"} valuePropName="checked" getValueProps={(val) => ({ checked: val === 1 })} getValueFromEvent={(val) => (val ? 1 : 0)}>
                                        <Switch checkedChildren={"B\u1eadt"} unCheckedChildren={"T\u1eaft"} />
                                    </Form.Item>
                                </Col>
                                <Col span={8}>
                                    <Form.Item name="lv006" label="Hiện tiêu đề" valuePropName="checked" getValueProps={(val) => ({ checked: val === 1 })} getValueFromEvent={(val) => (val ? 1 : 0)}>
                                        <Switch checkedChildren="Hiện" unCheckedChildren="Ẩn" />
                                    </Form.Item>
                                </Col>
                                <Col span={8}>
                                    <Form.Item name="lv007" label="Duyệt / Khóa" valuePropName="checked" getValueProps={(val) => ({ checked: val === 1 })} getValueFromEvent={(val) => (val ? 1 : 0)}>
                                        <Switch checkedChildren="Khóa" unCheckedChildren="Mở" />
                                    </Form.Item>
                                </Col>
                            </Row>
                        </Card>
                    </Form>
                )}

                {/* 2. Sub-list Articles View */}
                {drawerMode === 'chitiet' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {/* Toolbar tìm kiếm + Thêm bài viết */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <Input
                                placeholder="Tìm kiếm bài viết..."
                                allowClear
                                prefix={<Search size={16} />}
                                value={articleSearchText}
                                onChange={(e) => setArticleSearchText(e.target.value || '')}
                                style={{ width: 280 }}
                            />
                            <Button
                                type="primary"
                                icon={<Plus size={16} />}
                                onClick={handleAddArticle}
                            >
                                Thêm bài viết
                            </Button>
                        </div>

                        {/* Toolbar hành động dùng chung (hiện khi có dòng đang chọn) */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '8px 12px',
                            background: selectedArticleRecord ? '#f0f7ff' : '#fafafa',
                            border: `1px solid ${selectedArticleRecord ? '#91caff' : '#f0f0f0'}`,
                            borderRadius: 6,
                            transition: 'all 0.2s',
                            minHeight: 42,
                        }}>
                            <span style={{ fontWeight: 600, color: '#595959', marginRight: 4, fontSize: 13 }}>
                                Hành động:
                            </span>
                            <Tooltip title={selectedArticleRecord ? 'Chỉnh sửa bài viết đã chọn' : 'Chọn một dòng để chỉnh sửa'}>
                                <Button
                                    type="primary"
                                    icon={<Edit size={15} />}
                                    disabled={!selectedArticleRecord}
                                    onClick={() => selectedArticleRecord && handleEditArticle(selectedArticleRecord)}
                                >
                                    Chỉnh sửa
                                </Button>
                            </Tooltip>
                            <Popconfirm
                                title="Xóa bài viết"
                                description={selectedArticleRecord ? `Xóa bài viết "${selectedArticleRecord.lv003}" khỏi danh mục?` : ''}
                                onConfirm={() => handleDeleteArticle(selectedArticleRecord)}
                                okText="Đồng ý"
                                cancelText="Hủy"
                                disabled={!selectedArticleRecord}
                            >
                                <Button
                                    danger
                                    icon={<Trash2 size={15} />}
                                    disabled={!selectedArticleRecord}
                                >
                                    Xóa
                                </Button>
                            </Popconfirm>
                            {selectedArticleRecord ? (
                                <span style={{ marginLeft: 8, color: '#1677ff', fontSize: 13 }}>
                                    Đang chọn: <b>{selectedArticleRecord.lv003}</b>
                                </span>
                            ) : (
                                <span style={{ color: '#bfbfbf', fontSize: 13 }}>Chưa chọn dòng nào</span>
                            )}
                        </div>

                        <Table
                            rowKey="lv001"
                            columns={articleColumns}
                            dataSource={filteredArticleList}
                            loading={loadingDetail}
                            bordered
                            size="small"
                            rowSelection={{
                                type: 'radio',
                                selectedRowKeys: selectedArticleKey ? [selectedArticleKey] : [],
                                onChange: (keys) => setSelectedArticleKey(keys[0] ?? null),
                            }}
                            onRow={(record) => ({
                                onClick: () => setSelectedArticleKey(prev => prev === record.lv001 ? null : record.lv001),
                                style: { cursor: 'pointer', background: selectedArticleKey === record.lv001 ? '#e6f4ff' : undefined },
                            })}
                            pagination={{
                                pageSize: 10,
                                showTotal: (total) => `Tổng ${total} bài viết`,
                            }}
                            expandable={{
                                expandedRowRender: (record) => (
                                    <div
                                        style={{
                                            padding: '16px',
                                            background: '#fafafa',
                                            border: '1px solid #f0f0f0',
                                            borderRadius: '6px',
                                            maxHeight: '400px',
                                            overflowY: 'auto'
                                        }}
                                        dangerouslySetInnerHTML={{ __html: record.lv005 }}
                                    />
                                ),
                                rowExpandable: (record) => !!record.lv005,
                            }}
                        />
                    </div>
                )}

                {/* 3. Add/Edit Article Form View */}
                {drawerMode === 'them_sua_chitiet' && (
                    <Form
                        form={articleForm}
                        layout="vertical"
                        onFinish={handleArticleSubmit}
                        className={styles.customForm}
                    >
                        <Card bordered className={styles.cardShadow}>
                            <Divider orientation="center" className={styles.dividerSolid}>
                                NỘI DUNG CHI TIẾT BÀI VIẾT
                            </Divider>
                            <Row gutter={24}>
                                <Col span={24}>
                                    <Form.Item
                                        name="lv002"
                                        label="Mã danh mục nội dung"
                                    >
                                        <Input disabled />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name="lv003"
                                        label="Tiêu đề / Chủ đề bài viết"
                                        rules={[{ required: true, message: 'Vui lòng nhập tiêu đề bài viết!' }]}
                                    >
                                        <Input placeholder="Nhập tiêu đề..." />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name="lv004"
                                        label={"T\u00f3m t\u1eaft / N\u1ed9i dung ng\u1eafn"}
                                        valuePropName="value"
                                    >
                                        <LegacyHtmlEditor
                                            placeholder={"M\u00f4 t\u1ea3 ng\u1eafn g\u1ecdn v\u1ec1 b\u00e0i vi\u1ebft b\u1eb1ng HTML..."}
                                            minHeight="180px"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item noStyle shouldUpdate={(prev, curr) => prev.lv005 !== curr.lv005 || prev.lv002 !== curr.lv002}>
                                        {({ getFieldValue, setFieldsValue }) => {
                                            const val = getFieldValue('lv005') || '';
                                            const catCode = getFieldValue('lv002') || activeDanhMucCode;
                                            const isJson = (str) => {
                                                try {
                                                    if (!str) return false;
                                                    const trimmed = String(str).trim();
                                                    return (trimmed.startsWith('{') || trimmed.startsWith('[')) && typeof JSON.parse(trimmed) === 'object';
                                                } catch (e) { return false; }
                                            };
                                            const showStructured = hasFeature('websiteStructuredContentEditor') && (isJson(val) || ['126', '127', '128', 126, 127, 128].includes(catCode));
                                            if (showStructured && !isJson(val) && !editingChiTiet) {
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
                                                        <LegacyHtmlEditor placeholder="Nhập nội dung đầy đủ bài viết bằng HTML..." minHeight="320px" />
                                                    )}
                                                </Form.Item>
                                            );
                                        }}
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item
                                        name="lv007"
                                        label="Ngôn ngữ"
                                        rules={[{ required: true, message: 'Vui lòng chọn ngôn ngữ!' }]}
                                    >
                                        <Select placeholder="Chọn ngôn ngữ">
                                            {languagesList.map((lang) => (
                                                <Select.Option key={lang.lv001} value={lang.lv001}>
                                                    {lang.lv002}
                                                </Select.Option>
                                            ))}
                                        </Select>
                                    </Form.Item>
                                </Col>
                                <Col span={12}>
                                    <Form.Item
                                        name="lv006"
                                        label="Ngày đăng"
                                    >
                                        <Input placeholder="Tự động ghi nhận nếu trống" />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Divider orientation="left" style={{ fontSize: '13px', color: '#8c8c8c' }}>SEO CONFIGURATION</Divider>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name="lv008"
                                        label="Mô tả SEO (SEO Description)"
                                    >
                                        <Input.TextArea rows={2} placeholder="SEO Description..." />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name="lv009"
                                        label="Từ khóa SEO (SEO Keywords)"
                                    >
                                        <Input.TextArea rows={2} placeholder="SEO Keywords, ngăn cách bởi dấu phẩy..." />
                                    </Form.Item>
                                </Col>
                            </Row>
                        </Card>
                    </Form>
                )}
            </Drawer>
        </div>
    );
};

export default QuanLyNoiDung;
