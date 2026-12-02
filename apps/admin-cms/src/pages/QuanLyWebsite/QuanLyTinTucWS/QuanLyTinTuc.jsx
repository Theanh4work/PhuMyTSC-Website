import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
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
  DatePicker,
  Divider,
  Drawer,
  Dropdown,
  Form,
  Image,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Progress,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
  Upload,
} from 'antd';
import dayjs from 'dayjs';
import { saveAs } from 'file-saver';
import { Database, Edit, Image as ImageIcon, Newspaper, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import InlineTokenImageCell from '../../../components/common/InlineTokenImageCell';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import ExcelImportResultViewer from '../../../services/ExcelImportResultViewer';
import { createExcelImportWorkflow } from '../../../services/excelImportService';
import ChiTietTinTuc from './ChiTietTinTuc';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text, Title } = Typography;

const TABLE_NAME = 'wb_lv0012';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;
const APPROVAL_FIELD = 'lv008';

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

const convertToSlug = (text) => {
  if (!text) return '';
  let slug = text.toLowerCase();
  slug = slug.replace(/[áàảãạăắằẳẵặâấầẩẫậ]/g, 'a');
  slug = slug.replace(/[éèẻẽẹêếềểễệ]/g, 'e');
  slug = slug.replace(/[íìỉĩị]/g, 'i');
  slug = slug.replace(/[óòỏõọôốồổỗộơớờởỡợ]/g, 'o');
  slug = slug.replace(/[úùủũụưứừửữự]/g, 'u');
  slug = slug.replace(/[ýỳỷỹỵ]/g, 'y');
  slug = slug.replace(/đ/g, 'd');
  slug = slug.replace(/[^a-z0-9 -]/g, '');
  slug = slug.replace(/\s+/g, '-');
  slug = slug.replace(/-+/g, '-');
  return slug.trim().replace(/^-+|-+$/g, '');
};

const isLockedNews = (item) => Number(item.lv008) === 1;

const getNewsRecordId = (record, fallback) => {
  const candidates = [fallback, record?.lv001, record?.key, record?.id];
  return candidates.find((value) => value !== undefined && value !== null && String(value).trim() !== '') || '';
};

const getNewsRecordTitle = (record) => record?.lv003 || record?.title || record?.lv001 || '';

const QuanLyTinTuc = ({ initialFilterStatus = null }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [lockedOnly, setLockedOnly] = useState(initialFilterStatus === 'locked');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState({});
  const [quickSaving, setQuickSaving] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [quickFileList, setQuickFileList] = useState([]);
  const [quickUploadingImage, setQuickUploadingImage] = useState(false);
  const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
  const [selectedNews, setSelectedNews] = useState(null);
  const [newsCategories, setNewsCategories] = useState([]);
  const [solutionTypes, setSolutionTypes] = useState([]);
  const [form] = Form.useForm();

  const openNewsDetail = useCallback((record, explicitId) => {
    const newsId = getNewsRecordId(record, explicitId);
    setSelectedNews({
      ...record,
      lv001: newsId,
      newsId,
      newsTitle: getNewsRecordTitle(record),
    });
    setDetailDrawerOpen(true);
  }, []);

  // States for Excel Import
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importingExcel, setImportingExcel] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [selectedExcelFile, setSelectedExcelFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [importResultOpen, setImportResultOpen] = useState(false);

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv006: record.lv006 != null ? Number(record.lv006) : 0,
      lv007: Number(record.lv007) === 1,
      lv008: Number(record.lv008) === 1,
      lv005: record.lv005 ? dayjs(record.lv005, ['YYYY-MM-DD', 'DD/MM/YYYY', 'YYYY-MM-DD HH:mm:ss']) : null,
    };
  };

  const serializeValues = (values) => {
    const { __lastAutoSlugTitle, ...submitValues } = values;
    return {
      ...submitValues,
      lv006: submitValues.lv006 != null ? Number(submitValues.lv006) : 0,
      lv007: submitValues.lv007 ? 1 : 0,
      lv008: submitValues.lv008 ? 1 : 0,
      lv020: submitValues.lv020 || '',
      lv005: submitValues.lv005 ? dayjs(submitValues.lv005).format('YYYY-MM-DD') : '',
    };
  };

  const loadData = useCallback(async (page, size) => {
    setLoading(true);
    try {
      const params = { prefTable: TABLE_PREF_KEY };
      if (page) params.curPage = page;
      if (size) params.maxRows = size;
      if (searchText) params.searchText = searchText;

      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', params);
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || result?.rows || []);
      setData(rows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index })));
      setSelectedRowKeys([]);
    } catch (error) {
      console.error(`Không thể tải ${TABLE_NAME}:`, error);
      message.error(error.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [searchText]);

  const loadNewsCategories = useCallback(async () => {
    try {
      let result;
      try {
        result = await lv_LoadDataAPI('wb_lv0003', 'listJSON', { searchText: '', curPage: 1, maxRows: 1000 });
      } catch (_error) {
        result = await lv_LoadDataAPI('wb_lv0003', 'loadWebsiteData', { searchText: '', curPage: 1, maxRows: 1000 });
      }
      if (result?.success === false) {
        throw new Error(result.message);
      }
      const rows = Array.isArray(result) ? result : (result?.rows || result?.data || []);
      setNewsCategories(rows);
    } catch (error) {
      console.error('Không thể tải danh mục tin tức:', error);
      setNewsCategories([]);
    }
  }, []);

  const loadSolutionTypes = useCallback(async () => {
    try {
      const result = await lv_LoadDataAPI('wb_lv0066', 'loadWebsiteData', { searchText: '' });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || result?.rows || []);
      setSolutionTypes(rows);
    } catch (error) {
      console.error('Không thể tải loại giải pháp:', error);
      setSolutionTypes([]);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadNewsCategories();
    loadSolutionTypes();
  }, [loadNewsCategories, loadSolutionTypes]);

  // ==================== EXPORT FUNCTIONS ====================
  const getDataForExport = useCallback(async () => {
    try {
      const exportResult = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { prefTable: TABLE_PREF_KEY, searchText });
      const rows = Array.isArray(exportResult) ? exportResult : (exportResult?.data || exportResult?.rows || []);
      const exportList = rows.length > 0 ? rows : data;
      return exportList.map((item, index) => ({
        STT: index + 1,
        'Mã tin': item.lv001 || '',
        'Danh mục': item.lv002_name || item.lv002 || '',
        'Loại giải pháp': item.lv020_name || item.lv020 || '',
        'Tiêu đề': item.lv003 || '',
        'Ngày đăng': item.lv005 ? dayjs(item.lv005).format('DD/MM/YYYY') : '',
        'Thứ tự': item.lv006 ?? '',
        'Tin mới': Number(item.lv007) === 1 ? 'Có' : 'Không',
        'Trạng thái': Number(item.lv008) === 1 ? 'Khóa' : 'Hoạt động',
      }));
    } catch (e) {
      return data.map((item, index) => ({
        STT: index + 1,
        'Mã tin': item.lv001 || '',
        'Danh mục': item.lv002_name || item.lv002 || '',
        'Loại giải pháp': item.lv020_name || item.lv020 || '',
        'Tiêu đề': item.lv003 || '',
        'Ngày đăng': item.lv005 ? dayjs(item.lv005).format('DD/MM/YYYY') : '',
        'Thứ tự': item.lv006 ?? '',
        'Tin mới': Number(item.lv007) === 1 ? 'Có' : 'Không',
        'Trạng thái': Number(item.lv008) === 1 ? 'Khóa' : 'Hoạt động',
      }));
    }
  }, [data, searchText]);

  const createHTMLTable = useCallback((exportData, title) => {
    if (!exportData || exportData.length === 0) return '';
    const headers = Object.keys(exportData[0]);
    let tableHTML = `
      <h2 style="text-align: center; color: #197dd3; margin-bottom: 20px;">${title}</h2>
      <table border="1" style="border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; font-size: 13px;">
        <thead>
          <tr style="background-color: #197dd3; color: white; font-weight: bold; text-align: center;">
            ${headers.map((h) => `<th style="padding: 10px; border: 1px solid #c1d9f3;">${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>`;
    exportData.forEach((row, idx) => {
      const bgColor = idx % 2 === 0 ? '#ffffff' : '#f4f8fc';
      tableHTML += `<tr style="background-color: ${bgColor};">`;
      headers.forEach((header) => {
        const align = header === 'STT' || header === 'Mã tin' || header === 'Ngày đăng' || header === 'Thứ tự' || header === 'Tin mới' || header === 'Trạng thái' ? 'center' : 'left';
        tableHTML += `<td style="padding: 8px 10px; border: 1px solid #ddd; text-align: ${align};">${row[header] ?? ''}</td>`;
      });
      tableHTML += '</tr>';
    });
    tableHTML += '</tbody></table>';
    return tableHTML;
  }, []);

  const exportToExcel = useCallback(async () => {
    const exportData = await getDataForExport();
    if (exportData.length === 0) { message.warning('Không có dữ liệu để xuất!'); return; }
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const keys = Object.keys(exportData[0]);
    worksheet['!cols'] = keys.map((key) => ({
      wch: Math.max(key.length, ...exportData.map((row) => (row[key] ? row[key].toString().length : 0))) + 4,
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachTinTuc');
    XLSX.writeFile(workbook, 'DanhSachTinTuc.xlsx');
    message.success('Đã xuất file Excel thành công!');
  }, [getDataForExport]);

  const exportToWord = useCallback(async () => {
    const exportData = await getDataForExport();
    if (exportData.length === 0) { message.warning('Không có dữ liệu để xuất!'); return; }
    const tableContent = createHTMLTable(exportData, 'DANH SÁCH TIN TỨC');
    const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Danh Sách Tin Tức</title></head>
      <body>${tableContent}</body></html>`;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    saveAs(blob, 'DanhSachTinTuc.doc');
    message.success('Đã xuất file Word thành công!');
  }, [createHTMLTable, getDataForExport]);

  const exportToWeb = useCallback(async () => {
    const exportData = await getDataForExport();
    if (exportData.length === 0) { message.warning('Không có dữ liệu để xuất!'); return; }
    const tableContent = createHTMLTable(exportData, 'DANH SÁCH TIN TỨC');
    const html = `<!DOCTYPE html><html><head><meta charset='utf-8'><title>Danh Sách Tin Tức</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;background:#f5f7fa;}table{width:100%;border-collapse:collapse;margin-top:20px;background:#fff;}
      th,td{border:1px solid #c1d9f3;padding:10px;text-align:left;}th{background-color:#197dd3;color:white;}
      tr:nth-child(even){background-color:#f8fafc;}tr:hover{background-color:#e6f7ff;}</style>
      </head><body>${tableContent}</body></html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.write(html);
      win.document.close();
      message.success('Đã mở báo cáo trên trang web mới!');
    } else {
      message.error('Trình duyệt đã chặn mở cửa sổ mới. Vui lòng cho phép popup!');
    }
  }, [createHTMLTable, getDataForExport]);

  const exportMenuItems = useMemo(() => [
    { key: 'excel', label: 'Tạo tập tin Excel', icon: <FileExcelOutlined />, onClick: exportToExcel },
    { key: 'word', label: 'Tạo tập tin Word', icon: <FileWordOutlined />, onClick: exportToWord },
    { key: 'html', label: 'Xem dạng Web (Tab mới)', icon: <IeOutlined />, onClick: exportToWeb },
  ], [exportToExcel, exportToWord, exportToWeb]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    setFileList([]);
    form.resetFields();
  };

  const openCreate = () => {
    setEditingRecord(null);
    setFileList([]);
    form.resetFields();
    form.setFieldsValue({ lv001: '', lv006: 0, lv007: false, lv008: true, lv020: '', lv005: dayjs(), __lastAutoSlugTitle: '' });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    setFileList(record.lv004 ? [{
      uid: '-1',
      name: 'news_image.png',
      status: 'done',
      url: getImageUrlFromToken(record.lv004),
    }] : []);
    form.setFieldsValue({ ...normalizeRecord(record), __lastAutoSlugTitle: record.lv003 || '' });
    setDrawerOpen(true);
  };

  const handleBatchEdit = () => {
    if (selectedRowKeys.length !== 1) {
      message.info('Vui lòng chọn duy nhất 1 dòng để sửa');
      return;
    }
    const record = data.find((item) => item[ROW_KEY] === selectedRowKeys[0]);
    if (record) openEdit(record);
  };

  const handleCustomUpload = async ({ file, onSuccess, onError }) => {
    setUploadingImage(true);
    try {
      const currentToken = form.getFieldValue('lv004') || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        form.setFieldsValue({ lv004: result.token });
        setFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success('Tải lên hình ảnh tin tức thành công!');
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
      setUploadingImage(false);
    }
  };

  const handleQuickUpload = async ({ file, onSuccess, onError }) => {
    setQuickUploadingImage(true);
    try {
      const currentToken = quickRowData.lv004 || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        updateQuickValue('lv004', result.token);
        setQuickFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success('Tải lên hình ảnh thành công!');
        onSuccess('ok');
      } else {
        message.error(result.message || 'Lỗi khi tải ảnh lên.');
        onError(new Error(result.message || 'Upload failed'));
      }
    } catch (error) {
      console.error('Quick upload error:', error);
      message.error('Có lỗi xảy ra khi tải ảnh lên.');
      onError(error);
    } finally {
      setQuickUploadingImage(false);
    }
  };

  const saveRecord = async (values) => {
    const executeSave = async (payload) => {
      setSaving(true);
      try {
        const action = editingRecord ? 'updateWebsiteRecord' : 'createWebsiteRecord';
        const result = await lv_LoadDataAPI(TABLE_NAME, action, payload);
        if (result !== true && result?.success !== true) {
          throw new Error(result?.message || 'Thao tác không thành công');
        }
        message.success(editingRecord ? 'Cập nhật thành công' : 'Thêm mới thành công');
        closeDrawer();
        await loadData();
      } catch (error) {
        message.error(error.message || 'Không thể lưu dữ liệu');
      } finally {
        setSaving(false);
      }
    };

    const payload = serializeValues(values);
    if (editingRecord) {
      payload[ROW_KEY] = editingRecord[ROW_KEY];
      if (Number(editingRecord.lv008) === 1) {
        Modal.confirm({
          title: 'Xác nhận mở khóa để cập nhật',
          content: 'Bản ghi này hiện đang bị Khóa. Bạn có đồng ý mở khóa để cập nhật dữ liệu không?',
          okText: 'Đồng ý',
          cancelText: 'Hủy',
          onOk: async () => {
            try {
              const unlockResult = await lv_LoadDataAPI(TABLE_NAME, 'unapproveWebsiteRecord', { ids: [editingRecord[ROW_KEY]] });
              if (unlockResult !== true && unlockResult?.success !== true) {
                throw new Error(unlockResult?.message || 'Không thể mở khóa bản ghi');
              }
              payload.lv008 = 0;
              await executeSave(payload);
            } catch (err) {
              message.error(err.message || 'Có lỗi xảy ra khi mở khóa');
            }
          }
        });
        return;
      }
    }
    await executeSave(payload);
  };

  const deleteRecords = async (keys) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteWebsiteRecord', { ids: keys });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể xóa dữ liệu');
      }
      message.success(`Đã xóa ${keys.length} bản ghi`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa dữ liệu');
    }
  };

  const changeApproval = async (target, approved) => {
    const action = approved ? 'approveWebsiteRecord' : 'unapproveWebsiteRecord';
    const ids = Array.isArray(target) ? target : [target[ROW_KEY]];
    try { 
      const result = await lv_LoadDataAPI(TABLE_NAME, action, { ids });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể cập nhật trạng thái duyệt');
      }
      message.success(approved ? 'Khóa thành công' : 'Mở khóa thành công');
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể cập nhật trạng thái duyệt');
    }
  };

  const changeCheckboxField = async (record, field, checked) => {
    const executeUpdate = async (payload) => {
      try {
        const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', payload);
        if (result !== true && result?.success !== true) {
          throw new Error(result?.message || 'Không thể cập nhật trạng thái');
        }
        message.success('Cập nhật trạng thái thành công');
        await loadData();
      } catch (error) {
        message.error(error.message || 'Không thể cập nhật trạng thái');
      }
    };

    const payload = {
      [ROW_KEY]: record[ROW_KEY],
      [field]: checked ? 1 : 0
    };

    if (Number(record.lv008) === 1) {
      Modal.confirm({
        title: 'Xác nhận mở khóa để cập nhật',
        content: 'Bản ghi này hiện đang bị Khóa. Bạn có đồng ý mở khóa để cập nhật dữ liệu không?',
        okText: 'Đồng ý',
        cancelText: 'Hủy',
        onOk: async () => {
          try {
            const unlockResult = await lv_LoadDataAPI(TABLE_NAME, 'unapproveWebsiteRecord', { ids: [record[ROW_KEY]] });
            if (unlockResult !== true && unlockResult?.success !== true) {
              throw new Error(unlockResult?.message || 'Không thể mở khóa bản ghi');
            }
            payload.lv008 = 0;
            await executeUpdate(payload);
          } catch (err) {
            message.error(err.message || 'Có lỗi xảy ra khi mở khóa');
          }
        }
      });
      return;
    }

    await executeUpdate(payload);
  };

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv002?.trim()) {
      message.warning('Vui lòng chọn danh mục tin tức');
      return;
    }
    if (!quickRowData.lv003?.trim()) {
      message.warning('Vui lòng nhập tiêu đề');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv006: 0,
        lv007: false,
        lv008: true,
        lv005: dayjs().format('YYYY-MM-DD'),
        ...quickRowData,
      });
      const result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData({});
      setQuickFileList([]);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
  };

  const renderQuickInput = (fieldName, label) => {
    const value = quickRowData[fieldName] || '';
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };
    if (fieldName === 'lv002') {
      return (
        <Select
          size="small"
          showSearch
          style={{ width: '100%' }}
          value={value || undefined}
          placeholder={label}
          optionFilterProp="label"
          onChange={(selectedValue) => updateQuickValue(fieldName, selectedValue)}
          onKeyDown={onEnter}
          options={newsCategories.map((item) => ({
            value: item.lv001,
            label: item.lv002 ? `${item.lv002} (${item.lv001})` : item.lv001,
          }))}
        />
      );
    }
    if (fieldName === 'lv020') {
      return (
        <Select size="small" allowClear showSearch style={{ width: '100%' }} value={value || undefined} placeholder={label} optionFilterProp="label" onChange={(selectedValue) => updateQuickValue(fieldName, selectedValue || '')} onKeyDown={onEnter} options={solutionTypes.map((item) => ({ value: item.lv002, label: item.lv003 ? `${item.lv003} (${item.lv002})` : item.lv002 }))} />
      );
    }
    if (fieldName === 'lv001') {
      return <Text type="secondary">Tự sinh</Text>;
    }
    return (
      <Input
        size="small"
        value={value}
        placeholder={label}
        onChange={(event) => updateQuickValue(fieldName, event.target.value)}
        onKeyDown={onEnter}
      />
    );
  };

  const saveInlineImageToken = async (record, token) => {
    const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
      ...record,
      lv004: token,
      [ROW_KEY]: record[ROW_KEY],
    });
    if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể cập nhật hình ảnh');
    setData((current) => current.map((item) => String(item[ROW_KEY]) === String(record[ROW_KEY]) ? { ...item, lv004: token } : item));
  };

  const columns = [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, record, index) => record.isQuickRow
        ? <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} loading={quickSaving} onClick={submitQuickInsert} title="Thêm nhanh" />
        : <div style={{ textAlign: 'center' }}>{currentPage === 1 ? index : (currentPage - 1) * pageSize + index}</div>,
    },
    {
      title: 'Mã tin',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 150,
      fixed: 'left',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv001', 'Mã tin');
        return (
          <span
            style={{ color: '#197dd3', fontWeight: 'bold', cursor: 'pointer' }}
            onClick={() => {
              openNewsDetail(record, value);
            }}
          >
            {value}
          </span>
        );
      },
    },
    {
      title: 'Danh mục',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 180,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv002', 'Danh mục');
        const name = record.lv002_name;
        if (name) {
          const display = value && String(value) !== String(name) ? `${name} (${value})` : name;
          return <Tooltip title={display}><span>{display}</span></Tooltip>;
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Loại giải pháp',
      dataIndex: 'lv020',
      key: 'lv020',
      width: 190,
      render: (value, record) => record.isQuickRow ? renderQuickInput('lv020', 'Loại giải pháp') : (record.lv020_name ? `${record.lv020_name} (${value})` : (value || <Text type="secondary">—</Text>)),
    },
    {
      title: 'Tiêu đề',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 250,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv003', 'Tiêu đề');
        return value ? (
          <span
            style={{ color: '#197dd3', fontWeight: 500, cursor: 'pointer' }}
            onClick={() => {
              openNewsDetail(record);
            }}
          >
            {value}
          </span>
        ) : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Đường dẫn SEO (Slug)',
      dataIndex: 'lv099',
      key: 'lv099',
      width: 200,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv099', 'Đường dẫn SEO');
        return value ? <Tag color="blue">{value}</Tag> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Hình ảnh',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 160,
      align: 'center',
      render: (value, record) => {
        if (!record.isQuickRow) {
          return <InlineTokenImageCell token={value} label="hình ảnh" onSaveToken={(token) => saveInlineImageToken(record, token)} />;
        }
        const renderContent = () => {
          if (record.isQuickRow) {
            return (
              <TokenImageUpload
                listType="picture"
                fileList={quickFileList}
                customRequest={handleQuickUpload}
                onRemove={() => {
                  updateQuickValue('lv004', '');
                  setQuickFileList([]);
                }}
                onTokenApply={(token) => {
                  updateQuickValue('lv004', token);
                  setQuickFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                }}
                buttonText="Tải ảnh"
                loading={quickUploadingImage}
                uploadButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
                tokenButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
                uploadProps={{ showUploadList: { showPreviewIcon: false } }}
              />
            );
          }

          if (!value) return <ImageIcon size={18} color="#bfbfbf" />;
          const imageUrl = getImageUrlFromToken(value);
          const handleCopyImage = () => copyImageToClipboard(value);
          const handleCopyLink = () => copyImageUrlToClipboard(value);
          const handleOpenLink = () => window.open(imageUrl, '_blank');

          const contextMenuItems = [
            { key: 'copy-img', label: 'Sao chép hình ảnh', icon: <CopyOutlined />, onClick: handleCopyImage },
            { key: 'copy-link', label: 'Sao chép địa chỉ hình ảnh', icon: <LinkOutlined />, onClick: handleCopyLink },
            { key: 'open-tab', label: 'Mở trong tab mới', icon: <ExportOutlined />, onClick: handleOpenLink },
          ];

          return (
            <>
              <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
                <div style={{ cursor: 'context-menu', display: 'inline-block' }}>
                  <Image width={48} height={48} src={imageUrl} style={{ borderRadius: '6px', objectFit: 'cover' }} />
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
            </>
          );
        };

        return (
          <div style={{ width: '100%', minHeight: '76px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            {renderContent()}
          </div>
        );
      },
    },
    {
      title: 'Ngày đăng',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 130,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Hôm nay</Text>;
        return value ? dayjs(value).format('DD/MM/YYYY') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Thứ tự',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 100,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv006', 'Thứ tự');
        return value != null ? value : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tin mới',
      dataIndex: 'lv007',
      key: 'lv007',
      width: 100,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <Checkbox
              checked={!!quickRowData.lv007}
              onChange={(e) => updateQuickValue('lv007', e.target.checked)}
            />
          );
        }
        return (
          <Checkbox
            checked={Number(value) === 1}
            onChange={(e) => changeCheckboxField(record, 'lv007', e.target.checked)}
          />
        );
      },
    },
    {
      title: 'Khóa/ Mở khóa',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 100,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return (
          <Checkbox
            checked={Number(value) === 1}
            onChange={(e) => changeApproval(record, e.target.checked)}
          />
        );
      },
    },
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: ['lv020'],
    onReload: loadData,
    pageSize,
    currentPage,
    hasQuickRow: true,
  });

  useEffect(() => {
    if (cmsTableColumns.meta?.maxRows) {
      setPageSize(cmsTableColumns.meta.maxRows);
    }
    if (cmsTableColumns.meta?.curPage) {
      setCurrentPage(cmsTableColumns.meta.curPage);
    }
  }, [cmsTableColumns.meta?.maxRows, cmsTableColumns.meta?.curPage]);

  const newsImportConfig = useMemo(() => ({
    tableName: TABLE_NAME,
    rightCode: 'Wb0012',
    primaryKey: ROW_KEY,
    chunkSize: 500,
    excludeFields: ['actions', 'stt'],
    headerRowIndex: 4,
    requiredFields: ['lv001', 'lv002', 'lv003'],
    uniqueFields: ['lv001'],
    imageFields: ['lv004'],
    defaults: {
      lv008: 1,
      lv005: dayjs().format('YYYY-MM-DD'),
      lv006: 0,
      lv007: 0,
    },
    lookupFields: {
      lv002: { key: 'danhMucTinTuc', table: 'wb_lv0003', valueField: 'lv001', labelField: 'lv002' },
    },
    fields: {
      lv001: { title: 'Mã tin tức', required: true, unique: true, maxLength: 50 },
      lv002: { title: 'Danh mục tin tức', type: 'lookup', required: true, lookupKey: 'danhMucTinTuc' },
      lv003: { title: 'Tiêu đề tin tức', required: true, maxLength: 255 },
      lv004: { title: 'Hình ảnh đại diện', image: true },
      lv005: { title: 'Ngày đăng' },
      lv006: { title: 'Thứ tự', type: 'integer', min: 0 },
      lv007: { title: 'Tin mới', type: 'boolean', options: ['Co', 'Khong'] },
      lv008: { title: 'Khóa/ Mở khóa', type: 'boolean', options: ['Co', 'Khong'] },
    },
  }), []);

  const workflow = useMemo(() => createExcelImportWorkflow({
    columns,
    importConfig: newsImportConfig
  }), [columns, newsImportConfig]);

  const handleDownloadTemplate = async () => {
    try {
      message.loading({ content: 'Đang tạo và tải file mẫu...', key: 'downloadTemplate' });
      await workflow.exportTemplate({ fileName: 'Mau_Import_Tin_Tuc.xlsx' });
      message.success({ content: 'Tải file mẫu thành công!', key: 'downloadTemplate' });
    } catch (err) {
      console.error('Download template error:', err);
      message.error({ content: err.message || 'Không thể tải file mẫu.', key: 'downloadTemplate' });
    }
  };

  const handleImport = async () => {
    if (!selectedExcelFile) {
      message.warning('Vui lòng chọn file Excel.');
      return;
    }
    setImportingExcel(true);
    setImportProgress(0);
    try {
      const parsedRows = await workflow.parseRows(selectedExcelFile);
      if (!parsedRows.length) {
        throw new Error('File Excel trống hoặc không có dòng dữ liệu hợp lệ.');
      }

      const res = await workflow.submit(parsedRows);
      setImportResult(res);
      setImportResultOpen(true);
      setImportModalOpen(false);

      if (res.success) {
        if (res.total_failed === 0) {
          message.success(`Đã nhập thành công ${res.total_success}/${res.total_processed} tin tức.`);
        } else {
          message.warning(`Import hoàn thành với lỗi: ${res.total_success} thành công, ${res.total_failed} thất bại.`);
        }
        loadData();
      } else {
        message.error(res.message || 'Import thất bại.');
      }
    } catch (err) {
      console.error('Import error:', err);
      message.error(err.message || 'Có lỗi xảy ra trong quá trình xử lý import.');
    } finally {
      setImportingExcel(false);
      setSelectedExcelFile(null);
    }
  };

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={styles.khoContainer}>
      {/* 1. COMPACT TOOLBAR */}
      <div className={styles.compactToolbar}>
        {/* Tiêu đề & Icon */}
        <div className={styles.toolbarTitle}>
          <Newspaper size={15} />
          <span>Quản lý Tin tức</span>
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
          onClick={openCreate}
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

        <Button
          size="small"
          icon={<CheckCircleOutlined style={{ fontSize: 12 }} />}
          disabled={!selectedCount}
          onClick={() => changeApproval(selectedRowKeys, true)}
          type="primary"
          
        >
          Khóa
        </Button>

        <Button
          size="small"
          icon={<CloseCircleOutlined style={{ fontSize: 12 }} />}
          disabled={!selectedCount}
          onClick={() => changeApproval(selectedRowKeys, false)}
          danger
          
        >
          Mở khóa
        </Button>

        <Popconfirm
          title="Xóa tin tức"
          description={`Xóa ${selectedCount} bản ghi đã chọn?`}
          onConfirm={() => deleteRecords(selectedRowKeys)}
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
            onClick={() => loadData()}
          >
            Làm mới
          </Button>
        </Tooltip>

        {/* Nhập Excel */}
        <Button
          size="small"
          icon={<UploadOutlined style={{ fontSize: 12 }} />}
          onClick={() => setImportModalOpen(true)}
        >
          Nhập Excel
        </Button>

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
        {/* PHẦN LỌC & TÌM KIẾM RIÊNG BIỆT */}
        <div className={styles.filterSection} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Input
            placeholder="Tìm theo tiêu đề, danh mục..."
            allowClear
            prefix={<Search size={14} />}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
          {lockedOnly && (
            <Tag color="purple" closable onClose={() => setLockedOnly(false)}>
              Đang lọc: Tin tức đang khóa
            </Tag>
          )}
        </div>

        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...(lockedOnly ? data.filter(isLockedNews) : data)]}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
          bordered
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          onRow={(record) => ({
            onDoubleClick: () => {
              if (!record.isQuickRow) openEdit(record);
            },
          })}
          pagination={{
            ...cmsTableColumns.paginationProps,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: () => `Tổng ${cmsTableColumns.totalRows || data.length} bản ghi`,
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={editingRecord ? 'Cập nhật tin tức' : 'Thêm tin tức'}
            onBack={() => {
              setIsDrawerExpanded(false);
              closeDrawer();
            }}
            isExpanded={isDrawerExpanded}
            onToggleExpand={() => setIsDrawerExpanded((current) => !current)}
            styles={styles}
          />
        )}
        open={drawerOpen}
        onClose={() => {
          setIsDrawerExpanded(false);
          closeDrawer();
        }}
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 700}
        placement="right"
        className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <Button size="large" onClick={closeDrawer}>Hủy</Button>
            <Button type="primary" size="large" loading={saving} onClick={() => form.submit()}>
              {editingRecord ? 'Cập nhật' : 'Đồng ý'}
            </Button>
          </div>
        )}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveRecord}
          className={styles.customForm}
          onValuesChange={(changedValues, allValues) => {
            if (!Object.prototype.hasOwnProperty.call(changedValues, 'lv003')) return;

            const nextTitle = changedValues.lv003 || '';
            const nextSlug = convertToSlug(nextTitle);
            const previousTitle = form.getFieldValue('__lastAutoSlugTitle') || '';
            const previousAutoSlug = convertToSlug(previousTitle);
            const currentSlug = allValues.lv099 || '';

            if (!currentSlug || currentSlug === previousAutoSlug) {
              form.setFieldsValue({
                lv099: nextSlug,
                __lastAutoSlugTitle: nextTitle,
              });
            }
          }}
        >
          <Card bordered className={styles.cardShadow}>
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHI TIẾT</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv001"
                  label="Mã tin tức"
                >
                  <Input placeholder="Tự sinh khi thêm mới" disabled />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Danh mục tin tức"
                  rules={[{ required: true, message: 'Vui lòng chọn danh mục tin tức' }]}
                >
                  <Select
                    showSearch
                    placeholder="Chọn danh mục tin tức..."
                    optionFilterProp="label"
                    options={newsCategories.map((item) => ({
                      value: item.lv001,
                      label: item.lv002 ? `${item.lv002} (${item.lv001})` : item.lv001,
                    }))}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Tiêu đề tin tức"
                  rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
                >
                  <Input placeholder="Nhập tiêu đề tin tức..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="lv020" label="Loại giải pháp">
                  <Select allowClear showSearch placeholder="Chọn loại giải pháp..." optionFilterProp="label" options={solutionTypes.map((item) => ({ value: item.lv002, label: item.lv003 ? `${item.lv003} (${item.lv002})` : item.lv002 }))} />
                </Form.Item>
              </Col>
              <Form.Item name="__lastAutoSlugTitle" hidden>
                <Input />
              </Form.Item>
              <Col span={24}>
                <Form.Item
                  name="lv099"
                  label="Đường dẫn SEO (Slug)"
                  extra="Tự sinh từ tiêu đề. Bạn có thể chỉnh sửa lại cho chuẩn SEO (Ví dụ: tin-tuc-khuyen-mai-elh)"
                >
                  <Input placeholder="Đường dẫn SEO (Slug)..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv005"
                  label="Ngày đăng"
                >
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv006"
                  label="Thứ tự hiển thị"
                >
                  <InputNumber style={{ width: '100%' }} placeholder="Nhập thứ tự..." min={0} />
                </Form.Item>
              </Col>
              <Col span={12} style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                <Form.Item
                  name="lv007"
                  label=""
                  valuePropName="checked"
                >
                  <Checkbox>
                    <span style={{ fontWeight: 600 }}>Tin mới</span>
                  </Checkbox>
                </Form.Item>
              </Col>
              <Col span={12} style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                <Form.Item
                  name="lv008"
                  label=""
                  valuePropName="checked"
                >
                  <Checkbox>
                    <span style={{ fontWeight: 600 }}>Cho phép hoạt động (Đã duyệt)</span>
                  </Checkbox>
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="lv004" hidden>
                  <Input />
                </Form.Item>
                <Form.Item label="Hình ảnh tin tức">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <TokenImageUpload
                      listType="picture"
                      fileList={fileList}
                      customRequest={handleCustomUpload}
                      onRemove={() => {
                        form.setFieldsValue({ lv004: '' });
                        setFileList([]);
                      }}
                      onTokenApply={(token) => {
                        form.setFieldsValue({ lv004: token });
                        setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                      }}
                      buttonText="Tải ảnh lên"
                      loading={uploadingImage}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Hình ảnh đại diện của tin tức. Tỷ lệ khuyên dùng 4:3 hoặc 16:9. Dung lượng dưới 1.5MB.
                    </Text>
                  </div>
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>

      {/* Drawer nested for News Details */}
      <Drawer
        title={null}
        open={detailDrawerOpen}
        onClose={() => setDetailDrawerOpen(false)}
        width="1200px"
        placement="right"
        destroyOnClose
        className={styles.khoDrawer}
      >
        <ChiTietTinTuc
          parentId={selectedNews?.newsId || selectedNews?.lv001}
          parentRecord={selectedNews}
          onCloseDrawer={() => setDetailDrawerOpen(false)}
        />
      </Drawer>

      {/* Modal nhập liệu từ Excel */}
      <Modal
        title="Nhập tin tức từ file Excel"
        open={importModalOpen}
        onCancel={() => {
          if (!importingExcel) {
            setImportModalOpen(false);
            setSelectedExcelFile(null);
          }
        }}
        footer={[
          <Button
            key="cancel"
            disabled={importingExcel}
            onClick={() => {
              setImportModalOpen(false);
              setSelectedExcelFile(null);
            }}
          >
            Hủy
          </Button>,
          <Button
            key="submit"
            type="primary"
            icon={<UploadOutlined />}
            loading={importingExcel}
            onClick={handleImport}
          >
            Bắt đầu Import
          </Button>
        ]}
      >
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="large">
          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>1. Tải file mẫu & nhập liệu:</div>
            <Text type="secondary">
              Để có thể sử dụng tính năng Nhập dữ liệu từ excel, Hệ thống yêu cầu phải sử dụng file excel chuẩn đã được thiết kế. Hãy chọn mục "Tải file mẫu" bên dưới để tải mẫu để nhập liệu sau đó import.
            </Text>
          </div>
          <Button
            key="download"
            icon={<DownloadOutlined />}
            onClick={handleDownloadTemplate}
            style={{ float: 'left' }}
          >
            Tải file mẫu
          </Button>

          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>2. Chọn file Excel dữ liệu:</div>
            <Upload
              beforeUpload={(file) => {
                setSelectedExcelFile(file);
                return false;
              }}
              fileList={selectedExcelFile ? [selectedExcelFile] : []}
              onRemove={() => setSelectedExcelFile(null)}
              maxCount={1}
              accept=".xlsx, .xls"
            >
              <Button icon={<UploadOutlined />}>Chọn file Excel (*.xlsx, *.xls)</Button>
            </Upload>
          </div>

          {importingExcel && (
            <div style={{ marginTop: 8 }}>
              <div style={{ marginBottom: 4 }}>Đang xử lý dữ liệu và tải lên Server...</div>
              <Progress percent={importProgress} status="active" />
            </div>
          )}
        </Space>
      </Modal>

      <ExcelImportResultViewer
        open={importResultOpen}
        onClose={() => setImportResultOpen(false)}
        result={importResult}
        schema={workflow.schema}
        onExportErrors={() => {
          if (importResult) {
            workflow.exportErrors(importResult, 'Loi_Import_Tin_Tuc.xlsx');
          }
        }}
        title="Kết quả nhập tin tức từ Excel"
      />
    </div>
  );
};

export default QuanLyTinTuc;
