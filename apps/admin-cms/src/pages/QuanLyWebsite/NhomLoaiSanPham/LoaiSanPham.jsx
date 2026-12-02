import {
    CopyOutlined,
    DownloadOutlined,
    ExportOutlined,
    FileExcelOutlined,
    FileWordOutlined,
    IeOutlined,
    LinkOutlined,
    ReloadOutlined,
    UploadOutlined,
} from '@ant-design/icons';
import {
    Breadcrumb,
    Button,
    Card,
    Checkbox,
    Col,
    Divider,
    Drawer,
    Dropdown,
    Form,
    Image,
    Input,
    InputNumber,
    message,
    Popconfirm,
    Row,
    Select,
    Space,
    Statistic,
    Table,
    Tooltip,
    Typography,
    Upload,
} from 'antd';
import { saveAs } from 'file-saver';
import { Edit, Image as ImageIcon, Layers3, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import SelectLoaiSanPham from '../../../components/DropDown/SelectLoaiSanPham';
import SelectNhomLoaiSanPham from '../../../components/DropDown/SelectNhomLoaiSanPham';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import styles from './Style.module.css';

const exportTitle = 'DanhSachLoaiSanPham';
const TABLE_NAME = 'wb_lv0005';
const TABLE_PREF_KEY = TABLE_NAME;
const ROW_KEY = 'lv001';
const emptyQuickRow = { lv001: '', lv002: '', lv003: undefined, lv004: '', lv005: 0, lv006: 1, lv033: '', lv066: '' };

const copyImageUrlToClipboard = async (token) => {
    const imageUrl = getImageUrlFromToken(token);
    if (!imageUrl) return;
    try {
        await navigator.clipboard.writeText(imageUrl);
        message.success('Đã sao chép địa chỉ hình ảnh!');
    } catch (error) {
        console.error('Failed to copy URL:', error);
        message.error('Không thể sao chép địa chỉ hình ảnh.');
    }
};

const copyImageToClipboard = async (token) => {
    const imageUrl = getImageUrlFromToken(token);
    if (!imageUrl) return;

    try {
        const response = await fetch(imageUrl, { mode: 'cors' });
        const blob = await response.blob();
        const img = new Image();
        img.crossOrigin = 'anonymous';

        await new Promise((resolve, reject) => {
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth;
                    canvas.height = img.naturalHeight;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    canvas.toBlob(async (pngBlob) => {
                        if (pngBlob) {
                            try {
                                await navigator.clipboard.write([
                                    new ClipboardItem({ 'image/png': pngBlob })
                                ]);
                                message.success('Đã sao chép hình ảnh vào clipboard!');
                                resolve();
                            } catch (e) {
                                reject(e);
                            }
                        } else {
                            reject(new Error('Chuyển đổi ảnh sang PNG thất bại.'));
                        }
                    }, 'image/png');
                } catch (e) {
                    reject(e);
                }
            };
            img.onerror = () => reject(new Error('Không thể tải ảnh để sao chép.'));
            img.src = URL.createObjectURL(blob);
        });
    } catch (error) {
        console.warn('Direct image copy failed, trying alternative selector copy method...', error);
        try {
            const div = document.createElement('div');
            div.contentEditable = 'true';
            div.style.position = 'absolute';
            div.style.left = '-9999px';

            const img = document.createElement('img');
            img.src = imageUrl;
            img.style.width = 'auto';
            img.style.height = 'auto';

            div.appendChild(img);
            document.body.appendChild(div);

            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });

            const range = document.createRange();
            range.selectNode(img);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);

            const successful = document.execCommand('copy');
            selection.removeAllRanges();
            document.body.removeChild(div);

            if (successful) {
                message.success('Đã sao chép hình ảnh vào clipboard!');
            } else {
                throw new Error('execCommand returned false');
            }
        } catch (fallbackError) {
            console.error('Fallback image copy failed:', fallbackError);
            try {
                await navigator.clipboard.writeText(imageUrl);
                message.info('Không thể copy ảnh trực tiếp do giới hạn bảo mật (CORS). Đã sao chép địa chỉ hình ảnh thay thế!');
            } catch (clipErr) {
                message.error('Không thể sao chép hình ảnh hoặc đường dẫn.');
            }
        }
    }
};

const isSuccess = (result) => result === true || result?.success === true;

const LoaiSanPham = () => {
    const [loaiList, setLoaiList] = useState([]);
    const [filteredList, setFilteredList] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [groupFilter, setGroupFilter] = useState(undefined);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(11);
    const [quickRowData, setQuickRowData] = useState(emptyQuickRow);
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [fileList, setFileList] = useState([]);
    const [quickFileList, setQuickFileList] = useState([]);
    const [quickUploading, setQuickUploading] = useState(false);
    const [pendingRowImages, setPendingRowImages] = useState({});
    const [rowUploadingMap, setRowUploadingMap] = useState({});
    const [savingRowKeys, setSavingRowKeys] = useState([]);
    const [form] = Form.useForm();
    const renderEllipsisCell = (value, options = {}) => {
        const text = value === null || value === undefined || value === '' ? '-' : String(value);
        if (text === '-') return <span className="sof-table-cell-ellipsis">-</span>;
        return (
            <span
                className="sof-table-cell-ellipsis"
                style={options.style}
            >
                {text}
            </span>
        );
    };

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const data = await lv_LoadDataAPI('wb_lv0005', 'loadLoaiSanPham');
            const mapped = Array.isArray(data) ? data.map((item) => ({ ...item, key: item.lv001 })) : [];
            setLoaiList(mapped);
            setFilteredList(mapped);
        } catch (error) {
            console.error('Error loading loai san pham:', error);
            message.error('Không thể tải danh sách loại sản phẩm');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        const q = searchText.toLowerCase().trim();
        const nextList = loaiList.filter((item) => {
            const matchesKeyword = !q || [item.lv001, item.lv002, item.lv003, item.lv003_name, item.lv005, item.lv033, item.lv066, item.lv066_names]
                .some((value) => String(value || '').toLowerCase().includes(q));
            const matchesStatus = statusFilter === 'all' || Number(item.lv006) === Number(statusFilter);
            const matchesGroup = !groupFilter || item.lv003 === groupFilter;
            return matchesKeyword && matchesStatus && matchesGroup;
        });
        setCurrentPage(1);
        setFilteredList(nextList);
    }, [groupFilter, loaiList, searchText, statusFilter]);

    const getDataForExport = useCallback(() => loaiList.map((item, index) => ({
        STT: index + 1,
        'Mã loại': item.lv001 || '',
        'Tên loại sản phẩm': item.lv002 || '',
        'Nhóm phân loại': item.lv003_name || item.lv003 || '',
        'Token ảnh': item.lv004 || '',
        'Thứ tự hiển thị': item.lv005 ?? 0,
        'Mô tả': item.lv033 || '',
        'Trạng thái': Number(item.lv006) === 1 ? 'Hiện' : 'Ẩn',
        'Loại bán kèm': item.lv066_names || item.lv066 || '',
    })), [loaiList]);

    const createHTMLTable = useCallback((data, title) => {
        if (!data.length) return '';
        const headers = Object.keys(data[0]);
        let html = '<h2 style="text-align:center;color:#262626;margin-bottom:20px;">' + title + '</h2>';
        html += '<table border="1" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:12px;">';
        html += '<thead><tr style="background-color:#1890ff;color:white;font-weight:bold;text-align:center;">';
        html += headers.map((header) => '<th style="padding:8px;border:1px solid #ddd;">' + header + '</th>').join('');
        html += '</tr></thead><tbody>';
        data.forEach((row, index) => {
            html += '<tr style="background-color:' + (index % 2 === 0 ? '#fff' : '#f9f9f9') + ';">';
            headers.forEach((header) => {
                html += '<td style="padding:8px;border:1px solid #ddd;">' + (row[header] ?? '') + '</td>';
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
        XLSX.writeFile(workbook, exportTitle + '.xlsx');
        message.success('Đã xuất file Excel thành công!');
    }, [getDataForExport]);

    const exportToWord = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const html = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>" + exportTitle + '</title></head><body>' + createHTMLTable(data, 'DANH SÁCH LOẠI SẢN PHẨM') + '</body></html>';
        saveAs(new Blob(['\ufeff', html], { type: 'application/msword' }), exportTitle + '.doc');
        message.success('Đã xuất file Word thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportToWeb = useCallback(() => {
        const data = getDataForExport();
        if (!data.length) {
            message.warning('Không có dữ liệu để xuất!');
            return;
        }
        const stylesHtml = '<style>body{font-family:Arial,sans-serif;padding:20px;}table{width:100%;border-collapse:collapse;margin-top:20px;}th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background-color:#007bff;color:white;}tr:nth-child(even){background-color:#f2f2f2;}tr:hover{background-color:#e6f7ff;}</style>';
        const html = "<html><head><meta charset='utf-8'><title>" + exportTitle + '</title>' + stylesHtml + '</head><body>' + createHTMLTable(data, 'DANH SÁCH LOẠI SẢN PHẨM') + '</body></html>';
        saveAs(new Blob(['\ufeff', html], { type: 'text/html' }), exportTitle + '.html');
        message.success('Đã xuất file Web thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportMenuItems = useMemo(() => [
        { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
        { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
        { key: 'html', label: 'Tạo tập tin Web', icon: <IeOutlined />, onClick: exportToWeb },
    ], [exportToExcel, exportToWeb, exportToWord]);

    const closeDrawer = () => {
        setIsDrawerVisible(false);
        setEditingRecord(null);
        form.resetFields();
        setFileList([]);
    };

    const openAddDrawer = () => {
        setEditingRecord(null);
        form.resetFields();
        form.setFieldsValue({ lv005: 0, lv006: true, lv033: '', lv066: '' });
        setFileList([]);
        setIsDrawerVisible(true);
    };

    const openEditDrawer = (record) => {
        setEditingRecord(record);
        form.setFieldsValue({
            ...record,
            lv005: record.lv005 !== undefined && record.lv005 !== null && record.lv005 !== '' ? Number(record.lv005) : 0,
            lv006: Number(record.lv006) === 1,
            lv066: record.lv066 || '',
        });
        setFileList(record.lv004 ? [{
            uid: '-1',
            name: 'loai-san-pham.png',
            status: 'done',
            url: getImageUrlFromToken(record.lv004),
        }] : []);
        setIsDrawerVisible(true);
    };

    const handleCustomUpload = async ({ file, onSuccess, onError }) => {
        setLoading(true);
        try {
            const currentToken = form.getFieldValue('lv004') || '';
            const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
            if (result.success && result.token) {
                form.setFieldsValue({ lv004: result.token });
                setFileList([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
                message.success('Tải ảnh loại sản phẩm thành công!');
                onSuccess('ok');
            } else {
                const msg = result.message || 'Lỗi khi tải ảnh lên.';
                message.error(msg);
                onError(new Error(msg));
            }
        } catch (error) {
            message.error('Có lỗi xảy ra khi tải ảnh lên.');
            onError(error);
        } finally {
            setLoading(false);
        }
    };

    const handleQuickUpload = async ({ file, onSuccess, onError }) => {
        setQuickUploading(true);
        try {
            const currentToken = quickRowData.lv004 || '';
            const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
            if (result.success && result.token) {
                setQuickRowData((prev) => ({ ...prev, lv004: result.token }));
                setQuickFileList([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
                message.success('Tải ảnh loại sản phẩm thành công!');
                onSuccess('ok');
            } else {
                const msg = result.message || 'Lỗi khi tải ảnh lên.';
                message.error(msg);
                onError(new Error(msg));
            }
        } catch (error) {
            message.error('Có lỗi xảy ra khi tải ảnh lên.');
            onError(error);
        } finally {
            setQuickUploading(false);
        }
    };

    const handleRowImageUpload = async (record, { file, onSuccess, onError }) => {
        const rowId = record.lv001;
        setRowUploadingMap((prev) => ({ ...prev, [rowId]: true }));
        try {
            const currentToken = record.lv004 || '';
            const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
            if (result.success && result.token) {
                setPendingRowImages((prev) => ({ ...prev, [rowId]: result.token }));
                message.info('Đã tải ảnh lên! Bấm "Lưu" để xác nhận hoặc "Hủy" để bỏ qua.');
                onSuccess('ok');
            } else {
                const msg = result.message || 'Lỗi khi tải ảnh lên.';
                message.error(msg);
                onError(new Error(msg));
            }
        } catch (error) {
            message.error('Có lỗi xảy ra khi tải ảnh lên.');
            onError(error);
        } finally {
            setRowUploadingMap((prev) => ({ ...prev, [rowId]: false }));
        }
    };

    const handleSavePendingRowImage = async (record, pendingToken) => {
        const rowId = record.lv001;
        try {
            setSavingRowKeys((prev) => [...prev, rowId]);
            let result = await lv_LoadDataAPI('wb_lv0005', 'updateInlineField', {
                lv001: rowId,
                field: 'lv004',
                value: pendingToken,
            });
            if (!isSuccess(result)) {
                result = await lv_LoadDataAPI('wb_lv0005', 'suaLoaiSanPham', buildPayload({
                    ...record,
                    lv004: pendingToken,
                    lv006: Number(record.lv006) === 1,
                }));
            }
            if (!isSuccess(result)) {
                message.error(result?.message || 'Không thể lưu hình ảnh');
                return;
            }
            message.success('Đã lưu hình ảnh thành công!');
            setPendingRowImages((prev) => {
                const next = { ...prev };
                delete next[rowId];
                return next;
            });
            loadData();
        } catch (error) {
            console.error('Lỗi khi lưu hình ảnh:', error);
            message.error('Lỗi khi lưu hình ảnh');
        } finally {
            setSavingRowKeys((prev) => prev.filter((k) => k !== rowId));
        }
    };

    const handleCancelPendingRowImage = (record) => {
        const rowId = record.lv001;
        setPendingRowImages((prev) => {
            const next = { ...prev };
            delete next[rowId];
            return next;
        });
        message.info('Đã hủy thao tác lưu ảnh.');
    };

    const buildPayload = (values) => ({
        lv001: values.lv001?.trim() || '',
        lv002: values.lv002?.trim() || '',
        lv003: values.lv003 || '',
        lv004: values.lv004 || '',
        lv005: values.lv005 !== undefined && values.lv005 !== null && values.lv005 !== '' ? Number(values.lv005) : 0,
        lv006: values.lv006 ? 1 : 0,
        lv033: values.lv033 || '',
        lv066: values.lv066 || '',
    });

    const handleSubmit = async (values) => {
        try {
            setSubmitting(true);
            const payload = buildPayload(values);
            const result = editingRecord
                ? await lv_LoadDataAPI('wb_lv0005', 'suaLoaiSanPham', payload)
                : await lv_LoadDataAPI('wb_lv0005', 'themLoaiSanPham', payload);
            if (result === -2) {
                message.error('Mã loại sản phẩm đã tồn tại');
                return;
            }
            if (!isSuccess(result)) {
                message.error(result?.message || 'Không thể lưu loại sản phẩm');
                return;
            }
            message.success(editingRecord ? 'Cập nhật thành công' : 'Thêm thành công');
            closeDrawer();
            loadData();
        } catch (error) {
            message.error('Lỗi khi lưu loại sản phẩm');
        } finally {
            setSubmitting(false);
        }
    };

    const handleQuickSubmit = async () => {
        if (!quickRowData.lv001 || !quickRowData.lv002 || !quickRowData.lv003) {
            message.warning('Vui lòng nhập mã, tên và nhóm phân loại!');
            return;
        }
        try {
            setLoading(true);
            const result = await lv_LoadDataAPI('wb_lv0005', 'themLoaiSanPham', buildPayload({ ...quickRowData, lv006: Number(quickRowData.lv006) === 1 }));
            if (result === -2) {
                message.error('Mã loại sản phẩm đã tồn tại');
                return;
            }
            if (!isSuccess(result)) {
                message.error(result?.message || 'Không thể thêm nhanh');
                return;
            }
            message.success('Thêm nhanh thành công');
            setQuickRowData(emptyQuickRow);
            setQuickFileList([]);
            loadData();
        } catch (error) {
            message.error('Lỗi khi thêm nhanh');
        } finally {
            setLoading(false);
        }
    };

    const handleBatchDelete = async () => {
        if (!selectedRowKeys.length) return;
        try {
            setLoading(true);
            for (const key of selectedRowKeys) {
                await lv_LoadDataAPI('wb_lv0005', 'xoaLoaiSanPham', { lv001: key });
            }
            message.success('Đã xóa ' + selectedRowKeys.length + ' bản ghi');
            setSelectedRowKeys([]);
            loadData();
        } catch (error) {
            message.error('Lỗi khi xóa hàng loạt');
        } finally {
            setLoading(false);
        }
    };

    const handleBatchEdit = () => {
        if (selectedRowKeys.length !== 1) return;
        const record = loaiList.find((item) => item.lv001 === selectedRowKeys[0]);
        if (record) openEditDrawer(record);
    };

    const handleStatusChange = async (record, checked) => {
        try {
            const result = await lv_LoadDataAPI('wb_lv0005', 'updateInlineField', {
                lv001: record.lv001,
                field: 'lv006',
                value: checked ? 1 : 0,
            });
            if (!isSuccess(result)) {
                message.error(result?.message || 'Không thể cập nhật trạng thái');
                return;
            }
            message.success(checked ? 'Đã hiện loại sản phẩm' : 'Đã ẩn loại sản phẩm');
            loadData();
        } catch (error) {
            message.error('Không thể cập nhật trạng thái');
        }
    };

    const renderQuickInput = (field, placeholder) => (
        <Input
            size="small"
            placeholder={placeholder}
            value={quickRowData[field]}
            onChange={(event) => setQuickRowData({ ...quickRowData, [field]: event.target.value })}
            onKeyDown={(event) => {
                if (event.key === 'Enter') handleQuickSubmit();
            }}
        />
    );

    const columns = [
        {
            title: <div style={{ textAlign: 'center' }}>STT</div>,
            key: 'stt',
            width: 72,
            fixed: 'left',
            render: (text, record, index) => {
                if (record.isQuickRow) {
                    return <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} onClick={handleQuickSubmit} title="Thêm nhanh" />;
                }
                return <div style={{ textAlign: 'center' }}>{(currentPage - 1) * pageSize + index}</div>;
            },
        },
        {
            title: 'Mã loại',
            dataIndex: 'lv001',
            key: 'lv001',
            width: 140,
            fixed: 'left',
            render: (text, record) => record.isQuickRow ? renderQuickInput('lv001', 'Mã...') : <b style={{ color: '#197dd3' }}>{text}</b>,
        },
        {
            title: 'Tên loại sản phẩm',
            dataIndex: 'lv002',
            key: 'lv002',
            width: 220,
            render: (text, record) => record.isQuickRow ? renderQuickInput('lv002', 'Tên loại...') : renderEllipsisCell(text),
        },
        {
            title: 'Nhóm phân loại',
            dataIndex: 'lv003',
            key: 'lv003',
            width: 180,
            render: (text, record) => record.isQuickRow ? (
                <SelectNhomLoaiSanPham
                    size="small"
                    style={{ width: '100%' }}

                    placeholder="Chọn nhóm..."
                    value={quickRowData.lv003}
                    onChange={(value) => setQuickRowData({ ...quickRowData, lv003: value })}
                    popupMatchSelectWidth={false}

                />
            ) : renderEllipsisCell(record.lv003_name ? record.lv003_name + ' (' + text + ')' : text),
        },
        {
            title: 'Ảnh',
            dataIndex: 'lv004',
            key: 'lv004',
            width: 160,
            align: 'center',
            render: (token, record) => {
                const rowId = record.lv001;
                const cellContainerStyle = {
                    height: '76px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    boxSizing: 'border-box',
                };

                if (record.isQuickRow) {
                    return (
                        <div style={cellContainerStyle}>
                            <TokenImageUpload
                                listType="picture"
                                fileList={quickFileList}
                                customRequest={handleQuickUpload}
                                onRemove={() => {
                                    setQuickRowData((prev) => ({ ...prev, lv004: '' }));
                                    setQuickFileList([]);
                                }}
                                onTokenApply={(token) => {
                                    setQuickRowData((prev) => ({ ...prev, lv004: token }));
                                    setQuickFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                                }}
                                buttonText="Tải ảnh"
                                loading={quickUploading}
                                uploadButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
                                tokenButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
                                uploadProps={{ showUploadList: { showPreviewIcon: false } }}
                            />
                        </div>
                    );
                }

                // Chế độ đang chờ duyệt (Pending Save)
                const pendingToken = pendingRowImages[rowId];
                if (pendingToken) {
                    const pendingImageUrl = getImageUrlFromToken(pendingToken);
                    const isSaving = savingRowKeys.includes(rowId);
                    return (
                        <div style={cellContainerStyle}>
                            <div style={{ position: 'relative', display: 'inline-block' }}>
                                <Image width={44} height={44} src={pendingImageUrl} style={{ objectFit: 'cover', borderRadius: 6, border: '2px solid #fa8c16' }} />
                                <span style={{
                                    position: 'absolute',
                                    top: -6,
                                    right: -6,
                                    background: '#fa8c16',
                                    color: '#fff',
                                    fontSize: '9px',
                                    padding: '0 4px',
                                    borderRadius: '4px',
                                    fontWeight: 600,
                                    lineHeight: '14px',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                }}>
                                    Chờ lưu
                                </span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'row', gap: '6px', justifyContent: 'center' }}>
                                <Button
                                    size="small"
                                    danger
                                    disabled={isSaving}
                                    style={{ fontSize: '11px', height: '22px', padding: '0 8px', lineHeight: '20px' }}
                                    onClick={() => handleCancelPendingRowImage(record)}
                                >
                                    Hủy
                                </Button>
                                <Button
                                    size="small"
                                    type="primary"
                                    loading={isSaving}
                                    style={{ fontSize: '11px', height: '22px', padding: '0 8px', lineHeight: '20px' }}
                                    onClick={() => handleSavePendingRowImage(record, pendingToken)}
                                >
                                    Lưu
                                </Button>
                            </div>
                        </div>
                    );
                }

                // Dòng dữ liệu chưa có ảnh
                if (!token) {
                    return (
                        <div style={cellContainerStyle}>
                            <TokenImageUpload
                                customRequest={(options) => handleRowImageUpload(record, options)}
                                onTokenApply={(nextToken) => {
                                    setPendingRowImages((prev) => ({ ...prev, [rowId]: nextToken }));
                                    message.info('Đã nhận token ảnh! Bấm "Lưu" để xác nhận hoặc "Hủy" để bỏ qua.');
                                }}
                                buttonText="Tải ảnh"
                                loading={!!rowUploadingMap[rowId]}
                                uploadButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
                                tokenButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
                                uploadProps={{ showUploadList: false }}
                            />
                        </div>
                    );
                }

                // Dòng dữ liệu đã có ảnh (đã lưu)
                const imageUrl = getImageUrlFromToken(token);
                const handleCopyImage = () => copyImageToClipboard(token);
                const handleCopyLink = () => copyImageUrlToClipboard(token);
                const handleOpenLink = () => window.open(imageUrl, '_blank');

                const contextMenuItems = [
                    { key: 'copy-img', label: 'Sao chép hình ảnh', icon: <CopyOutlined />, onClick: handleCopyImage },
                    { key: 'copy-link', label: 'Sao chép địa chỉ hình ảnh', icon: <LinkOutlined />, onClick: handleCopyLink },
                    { key: 'open-tab', label: 'Mở trong tab mới', icon: <ExportOutlined />, onClick: handleOpenLink },
                ];

                return (
                    <div style={cellContainerStyle}>
                        <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
                            <div style={{ cursor: 'context-menu', display: 'inline-block' }}>
                                <Image width={48} height={48} src={imageUrl} style={{ objectFit: 'cover', borderRadius: 6 }} />
                            </div>
                        </Dropdown>
                        <div style={{ display: 'flex', flexDirection: 'row', gap: '6px', justifyContent: 'center' }}>
                            <Tooltip title="Sao chép hình ảnh">
                                <Button
                                    type="text"
                                    size="small"
                                    style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                                    icon={<CopyOutlined style={{ fontSize: '12px', color: '#1890ff' }} />}
                                    onClick={handleCopyImage}
                                />
                            </Tooltip>
                            <Tooltip title="Sao chép địa chỉ hình ảnh">
                                <Button
                                    type="text"
                                    size="small"
                                    style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                                    icon={<LinkOutlined style={{ fontSize: '12px', color: '#52c41a' }} />}
                                    onClick={handleCopyLink}
                                />
                            </Tooltip>
                            <Tooltip title="Mở trong tab mới">
                                <Button
                                    type="text"
                                    size="small"
                                    style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                                    icon={<ExportOutlined style={{ fontSize: '12px', color: '#fa8c16' }} />}
                                    onClick={handleOpenLink}
                                />
                            </Tooltip>
                        </div>
                    </div>
                );
            },
        },
        {
            title: 'Thứ tự',
            dataIndex: 'lv005',
            key: 'lv005',
            width: 100,
            align: 'center',
            render: (val, record) => record.isQuickRow ? (
                <InputNumber
                    size="small"
                    style={{ width: '100%' }}
                    min={0}
                    placeholder="Thứ tự..."
                    value={quickRowData.lv005}
                    onChange={(value) => setQuickRowData({ ...quickRowData, lv005: value ?? 0 })}
                />
            ) : (val ?? 0),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'lv006',
            key: 'lv006',
            width: 110,
            align: 'center',
            render: (val, record) => record.isQuickRow ? (
                <Checkbox
                    checked={Number(quickRowData.lv006) === 1}
                    onChange={(e) => setQuickRowData({ ...quickRowData, lv006: e.target.checked ? 1 : 0 })}
                />
            ) : (
                <Checkbox
                    checked={Number(val) === 1}
                    onChange={(e) => handleStatusChange(record, e.target.checked)}
                >
                    {Number(val) === 1 ? 'Hiện' : 'Ẩn'}
                </Checkbox>
            ),
        },
        {
            title: 'Sản phẩm bán kèm',
            dataIndex: 'lv066_names',
            key: 'lv066',
            width: 280,
            render: (text, record) => {
                if (record.isQuickRow) {
                    const currentValues = quickRowData.lv066 ? String(quickRowData.lv066).split(',').filter(Boolean) : [];
                    return (
                        <SelectLoaiSanPham
                            size="small"
                            mode="multiple"
                            style={{ width: '100%' }}

                            placeholder="Bán kèm..."
                            value={currentValues}
                            onChange={(vals) => setQuickRowData({ ...quickRowData, lv066: Array.isArray(vals) ? vals.join(',') : '' })}
                            popupMatchSelectWidth={false}

                        />
                    );
                }
                const rawStr = record.lv066_names || record.lv066 || '';
                if (!rawStr) return '-';
                const items = String(rawStr).split(/,\s*/).filter(Boolean);
                return (
                    <div style={{ textAlign: 'left', fontSize: '12px', lineHeight: '1.5', whiteSpace: 'normal' }}>
                        {items.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '4px' }}>
                                <span style={{ color: '#1890ff', fontWeight: 'bold' }}>•</span>
                                <span>{item}</span>
                            </div>
                        ))}
                    </div>
                );
            },
        },
        {
            title: 'Mô tả',
            dataIndex: 'lv033',
            key: 'lv033',
            width: 220,
            render: (text, record) => record.isQuickRow ? renderQuickInput('lv033', 'Mô tả...') : (
                <div style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>{renderEllipsisCell(text)}</div>
            ),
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
                    <Layers3 size={15} />
                    <span>Loại sản phẩm</span>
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
                    onClick={openAddDrawer}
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
                    title={`Xóa ${selectedCount} loại sản phẩm đã chọn?`}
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
                        onClick={() => { loadData(); message.success('Đã làm mới dữ liệu'); }}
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
                    rowKey="lv001"
                    rowSelection={{ fixed: true, columnWidth: 42, selectedRowKeys, onChange: setSelectedRowKeys, getCheckboxProps: (record) => ({ disabled: record.isQuickRow }) }}
                    columns={cmsTableColumns.displayColumns}
                    dataSource={[{ isQuickRow: true, lv001: 'QUICK_INSERT', key: 'QUICK_INSERT' }, ...filteredList]}
                    loading={loading}
                    bordered
                    scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
                    tableLayout="fixed"
                    pagination={{
                        ...cmsTableColumns.paginationProps,
                        current: currentPage,
                        pageSize,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => 'Tổng ' + Math.max(total - 1, 0) + ' loại sản phẩm',
                        onChange: (page, size) => { setCurrentPage(page); setPageSize(size); },
                        pageSizeOptions: ['11', '21', '51', '101'],
                    }}
                    onRow={(record) => ({
                        onDoubleClick: () => { if (!record.isQuickRow) openEditDrawer(record); },
                    })}
                />
            </Card>

            <Drawer
                title={<div style={{ fontSize: 18, fontWeight: 700 }}>{editingRecord ? 'Cập nhật loại sản phẩm' : 'Thêm loại sản phẩm mới'}</div>}
                open={isDrawerVisible}
                onClose={closeDrawer}
                width={640}
                placement="right"
                className={styles.khoDrawer}
                footer={<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}><Button size="large" onClick={closeDrawer}>Hủy</Button><Button type="primary" size="large" loading={submitting} onClick={() => form.submit()}>{editingRecord ? 'Cập nhật' : 'Đồng ý'}</Button></div>}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit} className={styles.customForm}>
                    <Card bordered className={styles.cardShadow}>
                        <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN LOẠI SẢN PHẨM</Divider>
                        <Row gutter={24}>
                            <Col span={12}>
                                <Form.Item name="lv001" label="Mã loại" rules={[{ required: true, message: 'Vui lòng nhập mã loại!' }, { max: 64, message: 'Tối đa 64 ký tự!' }]}>
                                    <Input disabled={!!editingRecord} placeholder="VD: LSP001" maxLength={64} />
                                </Form.Item>
                            </Col>
                            <Col span={12} style={{ display: 'flex', alignItems: 'center', paddingTop: 24 }}>
                                <Form.Item name="lv006" valuePropName="checked"><Checkbox><b>Hiển thị trên website</b></Checkbox></Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv002" label="Tên loại sản phẩm" rules={[{ required: true, message: 'Vui lòng nhập tên loại sản phẩm!' }, { max: 255, message: 'Tối đa 255 ký tự!' }]}>
                                    <Input placeholder="Nhập tên loại sản phẩm..." maxLength={255} />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv003" label="Nhóm phân loại" rules={[{ required: true, message: 'Vui lòng chọn nhóm phân loại!' }]}>
                                    <SelectNhomLoaiSanPham placeholder="Chọn nhóm phân loại..." />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item name="lv005" label="Thứ tự hiển thị" rules={[{ type: 'number', min: 0, message: 'Vui lòng nhập số thứ tự hợp lệ!' }]}>
                                    <InputNumber min={0} style={{ width: '100%' }} placeholder="VD: 1, 2, 3..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv033" label="Mô tả">
                                    <Input.TextArea rows={3} placeholder="Nhập mô tả ngắn..." maxLength={500} showCount />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv066" label="Loại sản phẩm bán kèm">
                                    <SelectLoaiSanPham mode="multiple" exclude={editingRecord?.lv001} placeholder="Chọn các loại sản phẩm bán kèm..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv004" hidden><Input /></Form.Item>
                                <Form.Item label="Ảnh loại sản phẩm">
                                    <TokenImageUpload
                                        listType="picture"
                                        fileList={fileList}
                                        customRequest={handleCustomUpload}
                                        onRemove={() => { form.setFieldsValue({ lv004: '' }); setFileList([]); }}
                                        onTokenApply={(token) => {
                                            form.setFieldsValue({ lv004: token });
                                            setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                                        }}
                                        buttonText="Tải ảnh lên"
                                    />
                                </Form.Item>
                            </Col>
                        </Row>
                    </Card>
                </Form>
            </Drawer>
        </div>
    );
};

export default LoaiSanPham;
