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
    Statistic,
    Table,
    Tooltip,
    Upload,
} from 'antd';
import { saveAs } from 'file-saver';
import { ArrowLeft, Edit, Image as ImageIcon, Maximize2, Minimize2, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import InlineTokenImageCell from '../../../components/common/InlineTokenImageCell';
import { getImageFallbackUrlFromToken, getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import styles from './QLWeb.module.css';

const exportTitle = 'DanhSachBanner';
const TABLE_NAME = 'wb_lv0031';
const TABLE_PREF_KEY = TABLE_NAME;
const ROW_KEY = 'lv001';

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

const QuanLyBanner = ({ initialFilterStatus = null }) => {
    const [bannerList, setBannerList] = useState([]);
    const [bannerPositionOptions, setBannerPositionOptions] = useState([]);
    const [searchInput, setSearchInput] = useState('');
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState(initialFilterStatus === 'inactive' ? '0' : 'all');
    const [loading, setLoading] = useState(false);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [fileList, setFileList] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(15);
    const [bannerForm] = Form.useForm();

    const [quickRowData, setQuickRowData] = useState({
        lv002: '',
        lv003: '',
        lv004: '', // token
        lv005: '',
        lv006: 0,
        lv007: true,
        lv010: '',
    });
    const [quickFileList, setQuickFileList] = useState([]);
    const [quickLoading, setQuickLoading] = useState(false);
    const loadRequestId = useRef(0);

    const loadData = useCallback(async () => {
        const requestId = ++loadRequestId.current;
        setLoading(true);
        try {
            // loadData returns the full banner list; search and pagination stay client-side.
            const bannerResponse = await lv_LoadDataAPI(TABLE_NAME, 'loadData');
            if (requestId !== loadRequestId.current) return;
            const rows = Array.isArray(bannerResponse)
                ? bannerResponse
                : (bannerResponse?.rows || bannerResponse?.data || []);
            setBannerList(Array.isArray(rows) ? rows : []);
        } catch (error) {
            if (requestId !== loadRequestId.current) return;
            console.error('Error loading Banner list:', error);
            message.error('Không thể tải danh sách banner');
        } finally {
            if (requestId === loadRequestId.current) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            const nextSearchText = searchInput.trim();
            setCurrentPage(1);
            setSearchText(nextSearchText);
        }, 500);

        return () => window.clearTimeout(timeoutId);
    }, [searchInput]);

    useEffect(() => {
        let active = true;

        const loadBannerPositions = async () => {
            try {
                const menuData = await lv_LoadDataAPI('wb_lv0001', 'loadData');
                if (!active) return;
                setBannerPositionOptions(
                    (Array.isArray(menuData) ? menuData : [])
                        .filter((item) => item?.lv001 != null && String(item.lv003 || '').trim())
                        .map((item) => ({ value: String(item.lv001), label: String(item.lv003).trim() }))
                );
            } catch (error) {
                console.error('Error loading banner positions:', error);
            }
        };

        loadBannerPositions();
        return () => { active = false; };
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleQuickUpload = async ({ file, onSuccess, onError }) => {
        setQuickLoading(true);
        try {
            const currentToken = quickRowData.lv004 || '';
            const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
            if (result.success && result.token) {
                setQuickRowData(prev => ({ ...prev, lv004: result.token }));
                setQuickFileList([{
                    uid: file.uid,
                    name: file.name,
                    status: 'done',
                    url: getImageUrlFromToken(result.token),
                }]);
                message.success('Tải lên hình ảnh banner thành công!');
                onSuccess('ok');
            } else {
                message.error(result.message || 'Lỗi khi tải ảnh lên.');
                onError(new Error(result.message || 'Upload failed'));
            }
        } catch (error) {
            console.error('Upload error:', error);
            message.error('Có lỗi xảy ra khi tải ảnh lên.');
            onError(error);
        } finally {
            setQuickLoading(false);
        }
    };

    const handleQuickSubmit = async () => {
        if (!quickRowData.lv002?.trim()) {
            message.warning('Vui lòng nhập tiêu đề banner!');
            return;
        }
        if (!String(quickRowData.lv010 || '').trim()) {
            message.warning('Vui lòng chọn vị trí hiển thị!');
            return;
        }

        try {
            setLoading(true);
            const payload = {
                lv002: quickRowData.lv002.trim(),
                lv003: quickRowData.lv003.trim(),
                lv004: quickRowData.lv004,
                lv005: quickRowData.lv005.trim(),
                lv006: Number(quickRowData.lv006 || 0),
                lv007: quickRowData.lv007 ? 1 : 0,
                lv010: String(quickRowData.lv010 || '').trim(),
            };
            const result = await lv_LoadDataAPI('wb_lv0031', 'themBanner', payload);
            if (result) {
                message.success('Thêm nhanh banner thành công');
                setQuickRowData({
                    lv002: '',
                    lv003: '',
                    lv004: '',
                    lv005: '',
                    lv006: 0,
                    lv007: true,
                    lv010: '',
                });
                setQuickFileList([]);
                loadData();
            } else {
                message.error('Lỗi khi thêm nhanh banner');
            }
        } catch (error) {
            console.error('Error quick inserting banner:', error);
            message.error('Lỗi khi thêm nhanh banner');
        } finally {
            setLoading(false);
        }
    };

    const renderQuickInput = (field, placeholder, type = 'text') => {
        if (type === 'upload') {
            return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <TokenImageUpload
                        listType="picture"
                        fileList={quickFileList}
                        customRequest={handleQuickUpload}
                        onRemove={() => {
                            setQuickRowData(prev => ({ ...prev, lv004: '' }));
                            setQuickFileList([]);
                        }}
                        onTokenApply={(token) => {
                            setQuickRowData(prev => ({ ...prev, lv004: token }));
                            setQuickFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                        }}
                        buttonText="Tải ảnh"
                        loading={quickLoading}
                        uploadButtonProps={{ size: 'small' }}
                        tokenButtonProps={{ size: 'small' }}
                        uploadProps={{ showUploadList: { showRemoveIcon: true } }}
                    />
                </div>
            );
        }
        if (type === 'number') {
            return (
                <InputNumber
                    size="small"
                    min={0}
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
                    checked={Number(quickRowData[field]) === 1 || quickRowData[field] === true || quickRowData[field] === 'true'}
                    onChange={(e) => setQuickRowData(prev => ({ ...prev, [field]: e.target.checked }))}
                />
            );
        }
        if (type === 'select') {
            return (
                <Select
                    size="small"
                    value={quickRowData[field]}
                    onChange={(val) => setQuickRowData(prev => ({ ...prev, [field]: val }))}
                    options={bannerPositionOptions}
                    style={{ width: '100%', minWidth: '130px' }}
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

    const filteredList = useMemo(() => {
        const query = searchText.toLocaleLowerCase();

        return bannerList.filter((item) => {
            const isActive = Number(item.lv007) === 1 || item.lv007 === true || item.lv007 === 'true';
            if (statusFilter === '1' && !isActive) return false;
            if (statusFilter === '0' && isActive) return false;
            if (!query) return true;

            return [item.lv002, item.lv003, item.lv005]
                .some((value) => String(value || '').toLocaleLowerCase().includes(query));
        });
    }, [bannerList, searchText, statusFilter]);
    const visibleList = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;
        return filteredList.slice(startIndex, startIndex + pageSize);
    }, [currentPage, filteredList, pageSize]);

    const selectedRecord = useMemo(
        () => filteredList.find((item) => item.lv001 === selectedRowKeys[0]) || null,
        [filteredList, selectedRowKeys],
    );

    const getDataForExport = useCallback(() => {
        return bannerList.map((item, index) => ({
            STT: index + 1,
            Mã: item.lv001,
            'Tiêu đề Banner': item.lv002 || '',
            'Mô tả Banner': item.lv003 || '',
            'Token Hình ảnh': item.lv004 || '',
            'URL điều hướng': item.lv005 || '',
            'Thứ tự hiển thị': item.lv006 ?? 0,
            'Trạng thái': (Number(item.lv007) === 1 || item.lv007 === true || item.lv007 === 'true') ? 'Đang bật' : 'Đang tắt',
        }));
    }, [bannerList]);

    const createHTMLTable = useCallback((data, title) => {
        if (!data.length) return '';
        const headers = Object.keys(data[0]);
        let html = `<h2 style="text-align:center;color:#262626;margin-bottom:20px;">${title}</h2>
        <table border="1" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:12px;">
            <thead><tr style="background-color:#1890ff;color:white;font-weight:bold;text-align:center;">
                ${headers.map((header) => `<th style="padding:8px;border:1px solid #ddd;">${header}</th>`).join('')}
            </tr></thead><tbody>`;
        data.forEach((row, index) => {
            html += `<tr style="background-color:${index % 2 === 0 ? '#fff' : '#f9f9f9'};">`;
            headers.forEach((header) => {
                html += `<td style="padding:8px;border:1px solid #ddd;">${row[header] ?? ''}</td>`;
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
        tr:nth-child(even){background-color:#f2f2f2;}tr:hover{background-color:#e6f7ff;}</style>
        </head><body>${createHTMLTable(data, exportTitle.toUpperCase())}</body></html>`;
        saveAs(new Blob(['\ufeff', html], { type: 'text/html' }), `${exportTitle}.html`);
        message.success('Đã xuất file Web thành công!');
    }, [createHTMLTable, getDataForExport]);

    const exportMenuItems = useMemo(() => [
        { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
        { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
        { key: 'html', label: 'Tạo tập tin Web', icon: <IeOutlined />, onClick: exportToWeb },
    ], [exportToExcel, exportToWeb, exportToWord]);

    const openAddDrawer = () => {
        setEditingRecord(null);
        bannerForm.resetFields();
        bannerForm.setFieldsValue({ lv006: 0, lv007: true, lv010: bannerPositionOptions[0]?.value || undefined });
        setFileList([]);
        setIsDrawerVisible(true);
    };

    const openEditDrawer = (record) => {
        setEditingRecord(record);
        bannerForm.setFieldsValue({
            ...record,
            lv007: Number(record.lv007) === 1 || record.lv007 === true || record.lv007 === 'true',
        });
        setFileList(record.lv004 ? [{
            uid: '-1',
            name: 'banner_image.png',
            status: 'done',
            url: getImageUrlFromToken(record.lv004),
        }] : []);
        setIsDrawerVisible(true);
    };

    const closeDrawer = () => {
        setIsDrawerVisible(false);
        setEditingRecord(null);
        bannerForm.resetFields();
        setFileList([]);
    };

    const handleStatusChange = async (record, checked) => {
        const newValue = checked ? 1 : 0;
        try {
            setLoading(true);
            const result = await lv_LoadDataAPI('wb_lv0031', 'updateInlineField', {
                lv001: record.lv001,
                field: 'lv007',
                value: newValue,
            });
            if (result && (result.success || result === true || result === 1)) {
                message.success(`Đã ${checked ? 'bật' : 'tắt'} banner thành công`);
                setBannerList(prev => prev.map(item => item.lv001 === record.lv001 ? { ...item, lv007: newValue } : item));
            } else {
                message.error('Lỗi khi cập nhật trạng thái');
            }
        } catch (error) {
            console.error('Error updating status:', error);
            message.error('Không thể kết nối máy chủ để cập nhật trạng thái');
        } finally {
            setLoading(false);
        }
    };

    const handleCustomUpload = async ({ file, onSuccess, onError }) => {
        setLoading(true);
        try {
            const currentToken = bannerForm.getFieldValue('lv004') || '';
            const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
            if (result.success && result.token) {
                bannerForm.setFieldsValue({ lv004: result.token });
                setFileList([{
                    uid: file.uid,
                    name: file.name,
                    status: 'done',
                    url: getImageUrlFromToken(result.token),
                }]);
                message.success('Tải lên hình ảnh banner thành công!');
                onSuccess('ok');
            } else {
                message.error(result.message || 'Lỗi khi tải ảnh lên.');
                onError(new Error(result.message || 'Upload failed'));
            }
        } catch (error) {
            console.error('Upload error:', error);
            message.error('Có lỗi xảy ra khi tải ảnh lên.');
            onError(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (values) => {
        if (!values.lv004) {
            message.warning('Vui lòng chọn và tải ảnh banner lên!');
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                ...values,
                lv007: values.lv007 ? 1 : 0,
                lv010: String(values.lv010 || '').trim(),
            };
            if (editingRecord) payload.lv001 = editingRecord.lv001;

            const result = editingRecord
                ? await lv_LoadDataAPI('wb_lv0031', 'suaBanner', payload)
                : await lv_LoadDataAPI('wb_lv0031', 'themBanner', payload);

            if (result) {
                message.success(editingRecord ? 'Cập nhật banner thành công' : 'Thêm banner thành công');
                closeDrawer();
                setSelectedRowKeys([]);
                loadData();
            } else {
                message.error('Lỗi từ máy chủ khi lưu banner');
            }
        } catch (error) {
            console.error('Error submitting banner form:', error);
            message.error('Lỗi kết nối khi lưu banner');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (record) => {
        if (!record) return;
        try {
            const result = await lv_LoadDataAPI('wb_lv0031', 'xoaBanner', { lv001: record.lv001 });
            if (result) {
                message.success('Xóa banner thành công');
                setSelectedRowKeys([]);
                loadData();
            } else {
                message.error('Lỗi từ máy chủ khi xóa banner');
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
                await lv_LoadDataAPI('wb_lv0031', 'xoaBanner', { lv001: key });
            }
            message.success(`Đã xóa ${selectedRowKeys.length} banner thành công`);
            setSelectedRowKeys([]);
            loadData();
        } catch (error) {
            console.error('Error batch deleting banners:', error);
            message.error('Lỗi khi xóa hàng loạt banner');
        } finally {
            setLoading(false);
        }
    };

    const saveInlineImageToken = async (record, token) => {
        const result = await lv_LoadDataAPI('wb_lv0031', 'updateInlineField', {
            lv001: record.lv001,
            field: 'lv004',
            value: token,
        });
        if (!result || (!result.success && result !== true && result !== 1)) {
            throw new Error(result?.message || 'Không thể cập nhật hình ảnh banner');
        }
        setBannerList(prev => prev.map(item => String(item.lv001) === String(record.lv001) ? { ...item, lv004: token } : item));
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
            title: 'Hình ảnh',
            dataIndex: 'lv004',
            key: 'lv004',
            width: 160,
            align: 'center',
            render: (token, record) => {
                if (record.isQuickRow) return renderQuickInput('lv004', '', 'upload');

                if (!record.isQuickRow) {
                    return <InlineTokenImageCell token={token} label="ảnh banner" onSaveToken={(nextToken) => saveInlineImageToken(record, nextToken)} />;
                }
                if (!token) {
                    return (
                        <div
                            style={{
                                width: '90px',
                                height: '50px',
                                background: '#f0f0f0',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#999',
                                fontSize: '11px',
                            }}
                        >
                            Không có ảnh
                        </div>
                    );
                }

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
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                        <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
                            <div style={{ cursor: 'context-menu', display: 'inline-block' }}>
                                <img
                                    src={imageUrl}
                                    alt="Banner Preview"
                                    onError={(event) => {
                                        const fallbackUrl = getImageFallbackUrlFromToken(token);
                                        if (fallbackUrl && event.currentTarget.src !== fallbackUrl) {
                                            event.currentTarget.src = fallbackUrl;
                                        }
                                    }}
                                    style={{
                                        width: '90px',
                                        height: '50px',
                                        objectFit: 'cover',
                                        borderRadius: '6px',
                                        border: '1px solid #dcdcdc',
                                    }}
                                />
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
            title: 'Tiêu đề Banner',
            dataIndex: 'lv002',
            key: 'lv002',
            width: 200,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv002', 'Tiêu đề Banner...');
                return <span style={{ fontWeight: 600, color: '#197dd3' }}>{text}</span>;
            },
        },
        {
            title: 'Mô tả Banner',
            dataIndex: 'lv003',
            key: 'lv003',
            width: 200,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv003', 'Mô tả...');
                return text;
            },
        },
        {
            title: 'Vị trí hiển thị',
            dataIndex: 'lv010',
            key: 'lv010',
            width: 150,
            render: (value, record) => {
                if (record.isQuickRow) return renderQuickInput('lv010', '', 'select');
                const matched = bannerPositionOptions.find(t => String(t.value) === String(value));
                return matched ? matched.label : (value || '-');
            },
        },
        {
            title: 'URL điều hướng',
            dataIndex: 'lv005',
            key: 'lv005',
            width: 200,
            ellipsis: true,
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv005', 'Link điều hướng...');
                return text ? <a href={text} target="_blank" rel="noreferrer" style={{ color: '#597ef7' }}>{text}</a> : '-';
            },
        },
        {
            title: 'Thứ tự',
            dataIndex: 'lv006',
            key: 'lv006',
            width: 90,
            align: 'center',
            render: (text, record) => {
                if (record.isQuickRow) return renderQuickInput('lv006', 'Thứ tự', 'number');
                return <span style={{ fontWeight: 600 }}>{text}</span>;
            },
        },
        {
            title: 'Trạng thái hoạt động',
            dataIndex: 'lv007',
            key: 'lv007',
            width: 130,
            align: 'center',
            render: (value, record) => {
                if (record.isQuickRow) return renderQuickInput('lv007', '', 'checkbox');
                return (
                    <Checkbox
                        checked={Number(value) === 1 || value === true || value === 'true'}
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
                    <ImageIcon size={15} />
                    <span>Quản lý Banner</span>
                </div>
                <div className={styles.toolbarDivider} />
                <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
                    Thao tác:
                </span>
                <Button size="small" type="primary" icon={<Plus size={13} />} onClick={openAddDrawer}>
                    Thêm
                </Button>
                <Tooltip title={selectedRecord ? 'Chỉnh sửa banner đã chọn' : 'Chọn duy nhất 1 dòng để chỉnh sửa'}>
                    <Button
                        size="small"
                        type="primary"
                        icon={<Edit size={13} />}
                        disabled={selectedRowKeys.length !== 1}
                        onClick={() => {
                            const record = bannerList.find(item => item.lv001 === selectedRowKeys[0]);
                            if (record) openEditDrawer(record);
                        }}
                    >
                        Sửa
                    </Button>
                </Tooltip>
                <Popconfirm
                    title="Xóa Banner"
                    description={`Bạn có chắc chắn muốn xóa ${selectedRowKeys.length} banner đã chọn?`}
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
                        <Select.Option value="1">Đang hoạt động</Select.Option>
                        <Select.Option value="0">Tạm tắt</Select.Option>
                    </Select>
                    <Input
                        size="small"
                        placeholder="Tìm theo tiêu đề, mô tả, link..."
                        allowClear
                        prefix={<Search size={14} />}
                        value={searchInput}
                        onChange={(event) => {
                            setSearchInput(event.target.value || '');
                        }}
                        onPressEnter={() => {
                            setCurrentPage(1);
                            setSearchText(searchInput.trim());
                        }}
                        style={{ width: 320 }}
                    />
                </div>
                <Table
                    rowKey="lv001"
                    columns={cmsTableColumns.displayColumns}
                    dataSource={[{ isQuickRow: true, lv001: 'QUICK_INSERT', key: 'QUICK_INSERT' }, ...visibleList]}
                    loading={loading}
                    bordered={false}
                    size="middle"
                    scroll={{ x: 1000, y: 'calc(100vh - 350px)' }}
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
                    total={filteredList.length}
                    showSizeChanger
                    showQuickJumper
                    showTotal={(total) => `Tổng số: ${total} banner`}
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
                                {editingRecord ? `Cập nhật: ${editingRecord.lv002 || 'Sửa Banner'}` : 'Thêm Banner mới'}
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
                width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 700}
                placement="right"
                className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
                footer={
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                        <Button size="large" onClick={closeDrawer}>Hủy</Button>
                        <Button type="primary" size="large" loading={submitting} onClick={() => bannerForm.submit()}>
                            Đồng ý
                        </Button>
                    </div>
                }
            >
                <Form form={bannerForm} layout="vertical" onFinish={handleSubmit} className={styles.customForm}>
                    <Card bordered={false} className={styles.cardShadow}>
                        <Divider orientation="center" className={styles.dividerSolid}>
                            THÔNG TIN BANNER QUẢNG CÁO
                        </Divider>
                        <Row gutter={24}>
                            <Col span={24}>
                                <Form.Item
                                    name="lv002"
                                    label="Tiêu đề Banner"
                                    rules={[{ required: true, message: 'Vui lòng nhập tiêu đề banner!' }]}
                                >
                                    <Input placeholder="Nhập tiêu đề..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv003" label="Mô tả ngắn">
                                    <Input.TextArea rows={3} placeholder="Mô tả nội dung quảng cáo của banner..." />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv005" label="Link liên kết (URL điều hướng)">
                                    <Input placeholder="VD: /san-pham, https://example.com/khuyen-mai" />
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item
                                    name="lv010"
                                    label="Vị trí hiển thị (Loại banner)"
                                    rules={[{ required: true, message: 'Vui lòng chọn vị trí hiển thị!' }]}
                                >
                    <Select placeholder="Chọn vị trí hiển thị..." options={bannerPositionOptions} />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item
                                    name="lv006"
                                    label="Thứ tự hiển thị"
                                    rules={[{ required: true, message: 'Vui lòng nhập thứ tự hiển thị!' }]}
                                >
                                    <InputNumber style={{ width: '100%' }} placeholder="Nhập số thứ tự hiển thị..." min={0} />
                                </Form.Item>
                            </Col>
                            <Col span={12} style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                                <Form.Item name="lv007" valuePropName="checked">
                                    <Checkbox>
                                        <span style={{ fontWeight: 600 }}>Cho phép hoạt động (Bật)</span>
                                    </Checkbox>
                                </Form.Item>
                            </Col>
                            <Col span={24}>
                                <Form.Item name="lv004" hidden>
                                    <Input />
                                </Form.Item>
                                <Form.Item label="Hình ảnh Banner">
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <TokenImageUpload
                                                listType="picture"
                                                fileList={fileList}
                                                customRequest={handleCustomUpload}
                                                onRemove={() => {
                                                    bannerForm.setFieldsValue({ lv004: '' });
                                                    setFileList([]);
                                                }}
                                                onTokenApply={(token) => {
                                                    bannerForm.setFieldsValue({ lv004: token });
                                                    setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                                                }}
                                                buttonText="Tải ảnh lên"
                                            />
                                        <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                                            Khuyên dùng ảnh ngang (tỷ lệ 16:9 hoặc ảnh rộng banner trang chủ). Dung lượng tối đa 1.5MB.
                                        </div>
                                    </div>
                                </Form.Item>
                            </Col>
                        </Row>
                    </Card>
                </Form>
            </Drawer>
        </div>
    );
};

export default QuanLyBanner;
