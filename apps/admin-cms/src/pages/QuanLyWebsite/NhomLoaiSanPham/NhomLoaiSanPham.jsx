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
import { Edit, MapPin, Plus, Search, Trash2, UserCircle2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from './Style.module.css';

const TABLE_NAME = 'wb_lv0004';
const TABLE_PREF_KEY = TABLE_NAME;
const ROW_KEY = 'lv001';

const NhomLoaiSanPham = () => {
    const [nhomLoaiList, setNhomLoaiList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(false);
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [editingNhomLoai, setEditingNhomLoai] = useState(null);
    const [form] = Form.useForm();

    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(11);
    const [quickRowData, setQuickRowData] = useState({
        lv001: '',
        lv002: '',
        lv003: '',
        lv004: '',
    });

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const data = await lv_LoadDataAPI('wb_lv0004', 'loadNhomLoai');
            if (data && Array.isArray(data)) {
                const mapped = data.map((item) => ({
                    ...item,
                    key: item.lv001,
                }));
                setNhomLoaiList(mapped);
                setFilteredList(mapped);
            }
        } catch (error) {
            console.error('Error loading Nhóm loại sản phẩm:', error);
            message.error('Không thể tải danh sách Nhóm loại sản phẩm');
        } finally {
            setLoading(false);
        }
    }, []);

    const handleSearch = useCallback(
        (val) => {
            const searchLower = val?.toLowerCase().trim() || '';
            setCurrentPage(1);
            if (!searchLower) {
                setFilteredList(nhomLoaiList);
                return;
            }
            const match = (v) => v?.toString().toLowerCase().includes(searchLower);
            const filtered = nhomLoaiList.filter(
                (item) =>
                    match(item.lv001) ||
                    match(item.lv002) ||
                    match(item.lv003) ||
                    match(item.lv004)
            );
            setFilteredList(filtered);
        },
        [nhomLoaiList],
    );

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        handleSearch(searchText);
    }, [searchText, handleSearch]);

    // ==================== EXPORT FUNCTIONS ====================
    const getDataForExport = useCallback(() => {
        if (!nhomLoaiList || nhomLoaiList.length === 0) return [];
        return nhomLoaiList.map((item, index) => ({
            STT: index + 1,
            'Mã loại sản phẩm': item.lv001 || '',
            'Tên tiếng Việt': item.lv002 || '',
            'Tên tiếng Anh': item.lv003 || '',
            'Thứ tự': item.lv004 ?? '',
        }));
    }, [nhomLoaiList]);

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

    const exportToExcel = useCallback(() => {
        const data = getDataForExport();
        if (data.length === 0) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const worksheet = XLSX.utils.json_to_sheet(data);
        const keys = Object.keys(data[0]);
        worksheet['!cols'] = keys.map((key) => ({
            wch: Math.max(key.length, ...data.map((row) => (row[key] ? row[key].toString().length : 0))) + 2,
        }));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachNhomLoai');
        XLSX.writeFile(workbook, 'DanhSachNhomLoaiSanPham.xlsx');
        message.success('Đã xuất file Excel thành công!');
    }, [getDataForExport]);

    const exportToWord = useCallback(() => {
        const data = getDataForExport();
        if (data.length === 0) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const tableContent = createHTMLTable(data, 'DANH SÁCH NHÓM LOẠI SẢN PHẨM');
        const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>Danh Sách Nhóm loại sản phẩm</title></head>
        <body>${tableContent}</body></html>`;
        const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
        saveAs(blob, 'DanhSachNhomLoaiSanPham.doc');
        message.success('Đã xuất file Word thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportToWeb = useCallback(() => {
        const data = getDataForExport();
        if (data.length === 0) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const tableContent = createHTMLTable(data, 'DANH SÁCH NHÓM LOẠI SẢN PHẨM');
        const html = `<html><head><meta charset='utf-8'><title>Danh Sách Nhóm loại sản phẩm</title>
        <style>body{font-family:Arial,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}
        th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background-color:#007bff;color:white;}
        tr:nth-child(even){background-color:#f2f2f2;}tr:hover{background-color:#e6f7ff;}</style>
        </head><body>${tableContent}</body></html>`;
        const blob = new Blob(['\ufeff', html], { type: 'text/html' });
        saveAs(blob, 'DanhSachNhomLoaiSanPham.html');
        message.success('Đã xuất file Web thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportMenuItems = useMemo(
        () => [
            { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
            { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
            { key: 'html', label: 'Tạo tập tin Web', icon: <IeOutlined />, onClick: exportToWeb },
        ],
        [exportToExcel, exportToWord, exportToWeb],
    );

    const handleRefresh = useCallback(() => {
        loadData();
        message.success('Đã làm mới dữ liệu');
    }, [loadData]);

    const handleAdd = () => {
        setEditingNhomLoai(null);
        form.resetFields();
        setIsDrawerVisible(true);
    };

    const handleEdit = (record) => {
        setEditingNhomLoai(record);
        form.setFieldsValue({ ...record });
        setIsDrawerVisible(true);
    };

    const handleDelete = async (maNhomLoai) => {
        try {
            await lv_LoadDataAPI('wb_lv0004', 'xoaNhomLoai', { lv001: maNhomLoai });
            message.success('Xóa thành công');
            loadData();
        } catch (error) {
            message.error('Không thể xóa');
        }
    };

    const handleSubmit = async (values) => {
        try {
            const payload = {
                ...values,
                lv004: values.lv004 ? parseInt(values.lv004, 10) : 0,
            };
            const result = editingNhomLoai
                ? await lv_LoadDataAPI('wb_lv0004', 'suaNhomLoai', payload)
                : await lv_LoadDataAPI('wb_lv0004', 'themNhomLoai', payload);

            if (result === -2) {
                message.error('Mã đã tồn tại');
                return;
            }
            message.success(editingNhomLoai ? 'Cập nhật thành công' : 'Thêm thành công');
            setIsDrawerVisible(false);
            loadData();
        } catch (error) {
            message.error('Lỗi khi lưu');
        }
    };

    const handleQuickSubmit = async () => {
        if (!quickRowData.lv001 || !quickRowData.lv002) {
            message.warning('Vui lòng nhập mã và tên tiếng Việt!');
            return;
        }
        try {
            setLoading(true);
            const payload = {
                lv001: quickRowData.lv001,
                lv002: quickRowData.lv002,
                lv003: quickRowData.lv003 || '',
                lv004: quickRowData.lv004 ? parseInt(quickRowData.lv004, 10) : 0,
            };
            const result = await lv_LoadDataAPI('wb_lv0004', 'themNhomLoai', payload);
            if (result === -2) {
                message.error('Mã đã tồn tại');
                return;
            }
            message.success('Thêm nhanh thành công');
            setQuickRowData({ lv001: '', lv002: '', lv003: '', lv004: '' });
            loadData();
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
                await lv_LoadDataAPI('wb_lv0004', 'xoaNhomLoai', { lv001: key });
            }
            message.success(`Đã xóa ${selectedRowKeys.length} bản ghi`);
            setSelectedRowKeys([]);
            loadData();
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
        const record = nhomLoaiList.find((item) => item.lv001 === selectedRowKeys[0]);
        if (record) handleEdit(record);
    };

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

    const columns = [
        {
            title: <div style={{ textAlign: 'center' }}>STT</div>,
            key: 'stt',
            width: 80,
            fixed: 'left',
            render: (text, record, index) => {
                if (record.isQuickRow) return (
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <Button
                            type='primary'
                            size='small'
                            shape='circle'
                            icon={<Plus size={14} />}
                            onClick={handleQuickSubmit}
                            title='Thêm nhanh (Enter)'
                        />
                    </div>
                );
                return (
                    <div style={{ textAlign: 'center' }}>
                        {currentPage === 1 ? index : (currentPage - 1) * pageSize + index}
                    </div>
                );
            },
        },
        {
            title: <div style={{ textAlign: 'center' }}>Mã loại sản phẩm</div>,
            dataIndex: 'lv001',
            key: 'lv001',
            width: 180,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv001', 'Mã...');
                return (
                    <div >
                        <span style={{ fontWeight: 600, color: '#197dd3' }}>{text}</span>
                    </div>
                );
            },
        },
        {
            title: <div style={{ textAlign: 'center' }}>Tên tiếng Việt</div>,
            dataIndex: 'lv002',
            key: 'lv002',
            width: 250,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv002', 'Tên tiếng Việt...');
                return text;
            },
        },
        {
            title: <div style={{ textAlign: 'center' }}>Tên tiếng Anh</div>,
            dataIndex: 'lv003',
            key: 'lv003',
            width: 250,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv003', 'Tên tiếng Anh...');
                return text;
            },
        },
        {
            title: <div style={{ textAlign: 'center' }}>Thứ tự</div>,
            dataIndex: 'lv004',
            key: 'lv004',
            width: 120,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv004', 'Thứ tự...');
                return (
                    <div style={{ textAlign: 'center' }}>
                        {text}
                    </div>
                );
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
        currentPage,
    });

    useEffect(() => {
        if (cmsTableColumns.meta?.maxRows) {
            setPageSize(cmsTableColumns.meta.maxRows);
        }
        if (cmsTableColumns.meta?.curPage) {
            setCurrentPage(cmsTableColumns.meta.curPage);
        }
    }, [cmsTableColumns.meta?.maxRows, cmsTableColumns.meta?.curPage]);

    const selectedCount = selectedRowKeys.length;

    return (
        <div className={styles.khoContainer}>
            {/* 1. COMPACT TOOLBAR */}
            <div className={styles.compactToolbar}>
                {/* Tiêu đề & Icon */}
                <div className={styles.toolbarTitle}>
                    <MapPin size={15} />
                    <span>Nhóm loại sản phẩm</span>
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
                    disabled={selectedCount !== 1}
                    onClick={handleBatchEdit}
                    type="primary"
                >
                    Sửa
                </Button>

                <Popconfirm
                    title={`Xóa ${selectedCount} Nhóm loại sản phẩm đã chọn?`}
                    onConfirm={handleBatchDelete}
                    disabled={!selectedCount}
                >
                    <Button
                        size="small"
                        danger
                        icon={<Trash2 size={13} />}
                        disabled={!selectedCount}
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
                <Dropdown menu={{ items: exportMenuItems }} trigger={['click']} placement="bottomRight">
                    <Button size="small" icon={<DownloadOutlined style={{ fontSize: 12 }} />}>
                        Xuất file
                    </Button>
                </Dropdown>

                {/* Cố định góc bên phải: Đếm số dòng đã chọn & selector */}
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    {selectedCount > 0 && (
                        <span style={{ fontSize: 12, color: '#8c8c8c' }}>
                            Đã chọn <b>{selectedCount}</b> dòng
                        </span>
                    )}
                    {cmsTableColumns.selector}
                </div>
            </div>

            {/* 2. CARD CHỨA BỘ LỌC VÀ BẢNG DỮ LIỆU */}
            <Card className={styles.mainCard}>
                <div className={styles.filterSection}>
                    <Input
                        allowClear
                        prefix={<Search size={14} />}
                        placeholder="Tìm theo mã, tên..."
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value || '')}
                        style={{ maxWidth: 320 }}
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
                    columns={cmsTableColumns.displayColumns}
                    dataSource={[{ isQuickRow: true, lv001: 'QUICK_INSERT', key: 'QUICK_INSERT' }, ...filteredList]}
                    loading={loading}
                    bordered
                    scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
                    pagination={{
            ...cmsTableColumns.paginationProps,
                        current: currentPage,
                        pageSize,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `Tổng ${total - 1} Nhóm loại sản phẩm`,
                        onChange: (page, size) => {
                            setCurrentPage(page);
                            setPageSize(size);
                        },
                        pageSizeOptions: ['11', '21', '51', '101'],
                    }}
                    onRow={(record) => ({
                        onDoubleClick: () => {
                            if (record.isQuickRow) return;
                            setEditingNhomLoai(record);
                            form.setFieldsValue(record);
                            setIsDrawerVisible(true);
                        },
                    })}
                />
            </Card>

            <Drawer
                title={
                    <div style={{ fontSize: '18px', fontWeight: 700 }}>
                        {editingNhomLoai ? 'Cập nhật Nhóm loại sản phẩm' : 'Thêm Nhóm loại sản phẩm mới'}
                    </div>
                }
                open={isDrawerVisible}
                onClose={() => {
                    setIsDrawerVisible(false);
                    form.resetFields();
                }}
                width={500}
                placement='right'
                className={styles.khoDrawer}
                footer={
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                        <Button size='large' onClick={() => { setIsDrawerVisible(false); form.resetFields(); }}>Hủy</Button>
                        <Button type='primary' size='large' onClick={() => form.submit()}>
                            {editingNhomLoai ? 'Cập nhật' : 'Đồng ý'}
                        </Button>
                    </div>
                }
            >
                <Form
                    form={form}
                    layout='vertical'
                    onFinish={handleSubmit}
                    className={styles.customForm}
                >
                    <Card bordered className={styles.cardShadow}>
                        <Divider orientation="center" className={styles.dividerSolid}>
                            THÔNG TIN Nhóm loại sản phẩm
                        </Divider>

                        <Row gutter={24}>
                            <Col span={24}>
                                <Form.Item
                                    name='lv001'
                                    label='Mã loại sản phẩm'
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập mã!' },
                                        { max: 64, message: 'Tối đa 64 ký tự!' },
                                    ]}
                                >
                                    <Input disabled={!!editingNhomLoai} placeholder='VD: L001, L002...' maxLength={64} />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name='lv002'
                                    label='Tên tiếng Việt'
                                    rules={[
                                        { required: true, message: 'Vui lòng nhập tên tiếng Việt!' },
                                        { max: 255, message: 'Tối đa 255 ký tự!' },
                                    ]}
                                >
                                    <Input placeholder='VD: Điện thoại, Laptop...' maxLength={255} />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name='lv003'
                                    label='Tên tiếng Anh'
                                    rules={[
                                        { max: 255, message: 'Tối đa 255 ký tự!' },
                                    ]}
                                >
                                    <Input placeholder='VD: Mobile, Laptop...' maxLength={255} />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name='lv004'
                                    label='Thứ tự'
                                    rules={[
                                        { pattern: /^[0-9]+$/, message: 'Vui lòng nhập số!' },
                                    ]}
                                >
                                    <Input placeholder='VD: 1, 2, 3...' />
                                </Form.Item>
                            </Col>
                        </Row>
                    </Card>
                </Form>
            </Drawer>
        </div>
    );
};

export default NhomLoaiSanPham;
