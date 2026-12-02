import {
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  ExportOutlined,
  HistoryOutlined,
  LinkOutlined,
  LockOutlined,
  ReloadOutlined,
  UnlockOutlined,
  UndoOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import {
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
  Popover,
  Progress,
  Radio,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  Upload,
} from 'antd';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import { Database, Image as ImageIcon, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import {
  getImageUrlFromToken,
  lv_LoadDataAPI,
  previewWebsiteProductPricingLinks,
  restoreWebsiteProductPricingLinks,
  syncWebsiteProductPricingLinks,
  syncWebsiteStock,
  uploadImageToTokenSystem,
} from '../../../services/apiServices';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import ExcelImportResultViewer from '../../../services/ExcelImportResultViewer';
import { buildProductDetailRows, createExcelImportWorkflow, mergeProductDetailsIntoRows } from '../../../services/excelImportService';
import SelectDonViWebsite from '../../../components/DropDown/SelectDonViWebsite';
import SelectLoaiSanPham from '../../../components/DropDown/SelectLoaiSanPham';
import SelectNhaCungCapWebsite from '../../../components/DropDown/SelectNhaCungCapWebsite';
import { useAuth } from '../../../contexts/AuthContext';
import { useRestrictedModules } from '../../../contexts/RestrictedModulesContext';
import styles from '../QuanLyNoiDung/QLWeb.module.css';
import ChiTietSanPham from './ChiTietSanPham';
import QuanLyGiaChiNhanh from './QuanLyGiaChiNhanh';
import QuanLyHinhAnhSanPham from './QuanLyHinhAnhSanPham';
import GoiYSanPham from './GoiYSanPham';
import QuanLyHoiDap from '../DanhMucChungWS/QuanLyHoiDap';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0006';
const UNIT_TABLE_NAME = 'wb_lv0026';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;
const APPROVAL_FIELD = 'lv014';
const IMPORT_HISTORY_KEY = 'sof_cms_product_import_history';
const PRICING_LINK_BACKUP_KEY = 'sof_cms_product_pricing_link_backup_v1';
const PRICING_LINK_BACKUP_TTL = 60 * 60 * 1000;
const WEBSITE_CATEGORY_FIELDS = ['lv120', 'lv121', 'lv122', 'lv123', 'lv124'];
const PRODUCT_DETAIL_IMPORT_COLUMNS = [
  ['detail_lv003', 'Chi tiết - Chủ đề'],
  ['detail_lv004', 'Chi tiết - Thông tin nhanh'],
  ['detail_lv005', 'Chi tiết - Nội dung tab thông tin'],
  ['detail_lv006', 'Chi tiết - Ngày đăng'],
  ['detail_lv007', 'Chi tiết - Mã ngôn ngữ'],
  ['detail_lv008', 'Chi tiết - Mô tả SEO'],
  ['detail_lv009', 'Chi tiết - Từ khóa SEO'],
  ['detail_lv010', 'Chi tiết - Trạng thái'],
  ['detail_lv011', 'Chi tiết - Mã nội dung'],
  ['detail_lv012', 'Chi tiết - Điều kiện áp dụng'],
  ['detail_lv098', 'Chi tiết - Thông số kỹ thuật'],
  ['detail_lv099', 'Chi tiết - Tài liệu'],
  ['detail_lv100', 'Chi tiết - Video'],
];
const PRODUCT_IMPORT_MODE = {
  FULL: 'full',
  UPDATE: 'update',
};

const normalizeExcelHeader = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const normalizeProductCode = (value) =>
  String(value || '')
    .trim()
    .toUpperCase();

const getExcelValueByAliases = (row, aliases) => {
  const normalizedAliases = aliases.map(normalizeExcelHeader);
  const matchedKey = Object.keys(row || {}).find((key) =>
    normalizedAliases.includes(normalizeExcelHeader(key)),
  );
  return matchedKey ? row[matchedKey] : undefined;
};

const parseImportPrice = (value) => {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    // File bao gia ELH hay ghi 808.000; neu Excel doc thanh 808 thi hieu la 808 nghin.
    return Math.round(value > 0 && value < 10000 ? value * 1000 : value);
  }

  let text = String(value)
    .trim()
    .replace(/\s/g, '')
    .replace(/vnd|vnđ|đ/gi, '');

  if (!text) return null;

  const hasComma = text.includes(',');
  const hasDot = text.includes('.');

  if (hasDot && hasComma) {
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (hasDot) {
    text = text.replace(/\./g, '');
  } else if (hasComma) {
    text = text.replace(/,/g, '');
  }

  const numericValue = Number(text);
  if (!Number.isFinite(numericValue) || numericValue < 0) return null;
  return Math.round(numericValue);
};

const parsePriceUpdateExcelRows = async (file) => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];

  if (!worksheet) {
    return [];
  }

  const rows = XLSX.utils.sheet_to_json(worksheet, {
    defval: '',
    raw: false,
  });

  return rows.map((row, index) => {
    const code = normalizeProductCode(getExcelValueByAliases(row, [
      'Product ID',
      'ProductID',
      'Mã sản phẩm',
      'Ma san pham',
      'Mã hàng',
      'Ma hang',
      'SKU',
      'lv002',
    ]));
    const price = parseImportPrice(getExcelValueByAliases(row, [
      'Base Price w/o VAT, VND',
      'Base Price without VAT VND',
      'Base Price',
      'Giá bán',
      'Gia ban',
      'Giá',
      'Gia',
      'lv007',
    ]));

    return {
      rowNumber: index + 2,
      code,
      price,
    };
  });
};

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

const filterProductByMode = (item, mode) => {
  if (mode === 'missing_images') {
    return !item.lv010 && !item.lv011;
  }
  if (mode === 'missing_price') {
    return Number(item.lv007 || 0) <= 0;
  }
  if (mode === 'seo_pending') {
    return !item.lv008 || !item.lv009 || !item.lv005 || !item.lv002;
  }
  return true;
};

const readPricingLinkBackups = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(PRICING_LINK_BACKUP_KEY) || '[]');
    const records = Array.isArray(parsed) ? parsed : parsed?.records;
    return Array.isArray(records)
      ? records.filter((item) => item && item.recordId !== undefined && typeof item.newValue === 'string' && Number(item.expiresAt) > Date.now())
      : [];
  } catch (_error) {
    return [];
  }
};

const writePricingLinkBackups = (records) => {
  if (!records.length) {
    localStorage.removeItem(PRICING_LINK_BACKUP_KEY);
    return;
  }
  localStorage.setItem(PRICING_LINK_BACKUP_KEY, JSON.stringify(records));
};

const mergePricingLinkBackups = (existingRecords, previewRecords, now) => {
  const recordsById = new Map(
    existingRecords
      .filter((item) => Number(item.expiresAt) > now)
      .map((item) => [String(item.recordId), item]),
  );

  previewRecords.forEach((record) => {
    const key = String(record.recordId);
    const previous = recordsById.get(key);
    recordsById.set(key, {
      recordId: record.recordId,
      productCode: record.productCode || previous?.productCode || '',
      slug: record.slug || previous?.slug || '',
      oldValue: previous ? previous.oldValue : record.oldValue,
      newValue: record.newValue,
      expiresAt: previous ? previous.expiresAt : now + PRICING_LINK_BACKUP_TTL,
    });
  });

  return Array.from(recordsById.values());
};

const formatPricingBackupCountdown = (seconds) => {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;
  return [hours, minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':');
};

const QuanLySanPham = ({ initialFilterMode = null }) => {
  const { hasFeature = () => false, supportsColumn = () => false } = useAuth();
  const { canAccessRestrictedModules } = useRestrictedModules();
  const [data, setData] = useState([]);
  const [unitData, setUnitData] = useState([]);
  const [unitOptionsVersion, setUnitOptionsVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterMode, setFilterMode] = useState(initialFilterMode);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [drawerMode, setDrawerMode] = useState('sanpham'); // 'sanpham' | 'chitiet'
  const [activeProductCode, setActiveProductCode] = useState(null);
  const [activeProductName, setActiveProductName] = useState(null);
  const [activeProductRecord, setActiveProductRecord] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState('detail');
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [deleteDetailModalOpen, setDeleteDetailModalOpen] = useState(false);
  const [deleteDetailRows, setDeleteDetailRows] = useState([]);
  const [pendingDeleteKeys, setPendingDeleteKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState({});
  const [quickSaving, setQuickSaving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [syncingStock, setSyncingStock] = useState(false);
  const [syncingProductsToErp, setSyncingProductsToErp] = useState(false);
  const [pricingSyncBusy, setPricingSyncBusy] = useState(false);
  const [pricingPreviewOpen, setPricingPreviewOpen] = useState(false);
  const [pricingPreview, setPricingPreview] = useState(null);
  const [pricingBackups, setPricingBackups] = useState([]);
  const [pricingClockNow, setPricingClockNow] = useState(Date.now());
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [unitSaving, setUnitSaving] = useState(false);
  const [unitAddTarget, setUnitAddTarget] = useState(null);

  // States for images in drawer
  const [fileListMin, setFileListMin] = useState([]);
  const [fileListMax, setFileListMax] = useState([]);
  const [clearedImageFields, setClearedImageFields] = useState([]);
  const [uploadingImage, setUploadingImage] = useState('');

  // States for images in quick insert row
  const [quickFileListMin, setQuickFileListMin] = useState([]);
  const [quickFileListMax, setQuickFileListMax] = useState([]);
  const [quickUploadingImage, setQuickUploadingImage] = useState('');
  const [inlineUploadingImage, setInlineUploadingImage] = useState('');

  // Column visibility state
  const supportsWebsiteCategoryFields =
    hasFeature('websiteCategoryClassification') &&
    WEBSITE_CATEGORY_FIELDS.every((columnName) =>
      supportsColumn(TABLE_NAME, columnName),
    );

  const stripUnsupportedWebsiteCategoryFields = useCallback((payload) => {
    if (supportsWebsiteCategoryFields) {
      return payload;
    }

    const nextPayload = { ...payload };
    WEBSITE_CATEGORY_FIELDS.forEach((fieldName) => {
      delete nextPayload[fieldName];
    });
    return nextPayload;
  }, [supportsWebsiteCategoryFields]);

  const [form] = Form.useForm();
  const [unitForm] = Form.useForm();

  useEffect(() => {
    const savedBackups = readPricingLinkBackups();
    setPricingBackups(savedBackups);
    try {
      writePricingLinkBackups(savedBackups);
    } catch (_error) {
      // The in-memory backup remains available for this page session.
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setPricingClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setPricingBackups((current) => {
      const active = current.filter((item) => Number(item.expiresAt) > pricingClockNow);
      if (active.length === current.length) return current;
      try {
        writePricingLinkBackups(active);
      } catch (_error) {
        // Expired records are removed from the current view even if storage is unavailable.
      }
      return active;
    });
  }, [pricingClockNow]);
  const [importingExcel, setImportingExcel] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importResultOpen, setImportResultOpen] = useState(false);
  const [importHistoryOpen, setImportHistoryOpen] = useState(false);
  const [importHistory, setImportHistory] = useState([]);
  const [selectedImportZipFile, setSelectedImportZipFile] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedExcelFile, setSelectedExcelFile] = useState(null);
  const [importProgress, setImportProgress] = useState(0);
  const [importMode, setImportMode] = useState(PRODUCT_IMPORT_MODE.FULL);
  const [unitLanguage, setUnitLanguage] = useState('vi');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(IMPORT_HISTORY_KEY) || '[]');
      const limitedHistory = Array.isArray(saved) ? saved.slice(0, 5) : [];
      setImportHistory(limitedHistory);
      if (limitedHistory.length !== saved.length) {
        localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(limitedHistory));
      }
    } catch (error) {
      console.warn('Không thể đọc lịch sử nhập Excel:', error);
    }
  }, []);

  const productImportConfig = useMemo(() => ({
    tableName: TABLE_NAME,
    rightCode: 'Wb0006',
    primaryKey: ROW_KEY,
    chunkSize: 500,
    excludeFields: ['stt'],
    headerRowIndex: 4,
    requiredFields: ['lv002', 'lv005', 'lv004'],
    uniqueFields: ['lv002'],
    imageFields: ['lv010', 'lv011'],
    defaults: {
      lv012: 0,
      lv014: 0,
      lv013: dayjs().format('YYYY-MM-DD'),
      lv007: 0,
      lv008: 0,
      lv015: 0,
      lv016: 0,
      lv017: 0,
      lv018: 0,
      lv025: 0,
      lv101: 0,
      lv103: 0,
    },
    lookupFields: {
      lv003: { key: 'nhaCungCap', table: 'wb_lv0014', valueField: 'lv001', labelField: 'lv002' },
      lv004: { key: 'loaiSanPham', table: 'wb_lv0005', valueField: 'lv001', labelField: 'lv002' },
      lv006: { key: 'donViTinh', table: UNIT_TABLE_NAME, valueField: 'lv002', labelField: 'lv004', where: `lv003='${unitLanguage}'` },
      lv009: { key: 'tienTe', table: 'wb_lv0011', valueField: 'lv001', labelField: 'lv002' },
    },
    fields: {
      lv001: { title: 'Mã định danh' },
      lv002: { title: 'Mã sản phẩm', required: true, unique: true, maxLength: 255 },
      lv005: { title: 'Tên sản phẩm', required: true, maxLength: 255 },
      lv007: { title: 'Giá bán', type: 'currency', min: 0 },
      lv018: { title: 'Giá gốc', type: 'currency', min: 0 },
      lv025: { title: 'VAT (%)', type: 'number', min: 0, max: 100 },
      lv025: { title: 'Thuế VAT (%)', type: 'number', min: 0, max: 100 },
      lv006: { title: 'Đơn vị tính', type: 'lookup', lookupKey: 'donViTinh' },
      lv003: { title: 'Nhà cung cấp', type: 'lookup', lookupKey: 'nhaCungCap' },
      lv004: { title: 'Nhóm sản phẩm', type: 'lookup', required: true, lookupKey: 'loaiSanPham' },
      lv009: { title: 'Đơn vị tiền tệ', type: 'lookup', lookupKey: 'tienTe' },
      lv008: { title: 'Số lượng tồn kho', type: 'integer', min: 0 },
      lv016: { title: 'Điểm tích lũy', type: 'integer', min: 0 },
      lv017: { title: 'Số lượt xem', type: 'integer', min: 0 },
      lv015: { title: 'Thứ tự hiển thị', type: 'integer', min: 0 },
      lv012: { title: 'Sản phẩm mới', type: 'boolean', options: ['Co', 'Khong'] },
      lv014: { title: 'Trạng thái hoạt động', type: 'boolean', options: ['Mo', 'Khoa'] },
      lv101: { title: 'Số ngày demo free', type: 'integer', min: 0 },
      lv103: { title: 'Số ngày demo phí', type: 'integer', min: 0 },
      lv102: { title: 'Link sản phẩm', maxLength: 500 },
      lv066: { title: 'Sản phẩm bán kèm' },
      lv010: { title: 'Hình nhỏ (Thumb)', image: true },
      lv011: { title: 'Hình lớn', image: true },
      lv013: { title: 'Ngày tạo' },
      detail_lv003: { title: 'Chi tiết - Chủ đề', allowNonLvField: true },
      detail_lv004: { title: 'Chi tiết - Thông tin nhanh', allowNonLvField: true },
      detail_lv005: { title: 'Chi tiết - Nội dung tab thông tin', allowNonLvField: true },
      detail_lv006: { title: 'Chi tiết - Ngày đăng', allowNonLvField: true },
      detail_lv007: { title: 'Chi tiết - Mã ngôn ngữ', allowNonLvField: true },
      detail_lv008: { title: 'Chi tiết - Mô tả SEO', allowNonLvField: true },
      detail_lv009: { title: 'Chi tiết - Từ khóa SEO', allowNonLvField: true },
      detail_lv010: { title: 'Chi tiết - Trạng thái', allowNonLvField: true },
      detail_lv011: { title: 'Chi tiết - Mã nội dung', allowNonLvField: true },
      detail_lv012: { title: 'Chi tiết - Điều kiện áp dụng', allowNonLvField: true },
      detail_lv098: { title: 'Chi tiết - Thông số kỹ thuật', allowNonLvField: true },
      detail_lv099: { title: 'Chi tiết - Tài liệu', allowNonLvField: true },
      detail_lv100: { title: 'Chi tiết - Video', allowNonLvField: true },
    },
  }), [unitLanguage]);


  // Options for multi-select product selection
  const productOptions = useMemo(() => {
    return data
      .filter((item) => !item.isQuickRow && item.lv001 && item.lv005)
      .map((item) => ({
        label: item.lv005,
        value: item.lv001,
      }));
  }, [data]);

  const unitLabelMap = useMemo(
    () => new Map(unitData.flatMap((unit) => {
      const code = String(unit.lv002 || '').trim();
      const label = String(unit.lv004 || unit.lv002 || '').trim();
      return [[code.toLowerCase(), label], [label.toLowerCase(), label]];
    })),
    [unitData],
  );

  const getProductNamesFromIds = useCallback((ids) => {
    if (!ids) return '—';
    const idArray = typeof ids === 'string' ? ids.split(',').map((s) => s.trim()) : ids;
    if (!Array.isArray(idArray) || idArray.length === 0) return '—';
    return idArray
      .map((id) => {
        const found = data.find((item) => String(item.lv001) === String(id));
        return found ? found.lv005 : id;
      })
      .join(', ');
  }, [data]);

  const normalizeRecord = (record) => {
    const normalizedRecord = {
      ...record,
      lv006: (() => {
        const value = String(record.lv006 ?? '').trim();
        const unit = unitData.find((item) => String(item.lv002 || '').trim().toLowerCase() === value.toLowerCase() || String(item.lv004 || '').trim().toLowerCase() === value.toLowerCase());
        return String(unit?.lv002 || value);
      })(),
      lv007: record.lv007 != null ? Number(record.lv007) : 0,
      lv008: record.lv008 != null ? Number(record.lv008) : 0,
      lv012: Number(record.lv012) === 1,
      lv013: record.lv013 ? dayjs(record.lv013, ['YYYY-MM-DD', 'DD/MM/YYYY', 'YYYY-MM-DD HH:mm:ss']) : null,
      lv014: Number(record.lv014) === 1,
      lv015: record.lv015 != null ? Number(record.lv015) : 0,
      lv016: record.lv016 != null ? Number(record.lv016) : 0,
      lv017: record.lv017 != null ? Number(record.lv017) : 0,
      lv018: record.lv018 != null ? Number(record.lv018) : 0,
      lv025: record.lv025 != null ? Number(record.lv025) : 0,
      lv066: record.lv066 ? record.lv066.split(',').map((id) => id.trim()).filter(Boolean) : [],
      lv101: record.lv101 != null ? Number(record.lv101) : 0,
      lv103: record.lv103 != null ? Number(record.lv103) : 0,
      lv102: record.lv102 || '',
      lv099: record.lv099 || '',
      lv100: record.lv100 != null ? Number(record.lv100) : 0,
      lv120: record.lv120 || '',
      lv121: record.lv121 || '',
      lv122: record.lv122 || '',
      lv123: record.lv123 || '',
      lv124: record.lv124 || '',
    };

    return stripUnsupportedWebsiteCategoryFields(normalizedRecord);
  };

  const serializeValues = (values) => {
    const serializedValues = {
      ...values,
      lv006: values.lv006 != null ? String(values.lv006) : '',
      lv007: values.lv007 != null ? Number(values.lv007) : 0,
      lv008: values.lv008 != null ? Number(values.lv008) : 0,
      lv012: values.lv012 ? 1 : 0,
      lv013: values.lv013 ? dayjs(values.lv013).format('YYYY-MM-DD') : '',
      lv014: values.lv014 ? 1 : 0,
      lv015: values.lv015 != null ? Number(values.lv015) : 0,
      lv016: values.lv016 != null ? Number(values.lv016) : 0,
      lv017: values.lv017 != null ? Number(values.lv017) : 0,
      lv018: values.lv018 != null ? Number(values.lv018) : 0,
      lv025: values.lv025 != null ? Number(values.lv025) : 0,
      lv066: Array.isArray(values.lv066) ? values.lv066.join(',') : (values.lv066 || ''),
      lv101: values.lv101 != null ? Number(values.lv101) : 0,
      lv103: values.lv103 != null ? Number(values.lv103) : 0,
      lv102: values.lv102 || '',
      lv099: values.lv099 || '',
      lv100: values.lv100 != null ? Number(values.lv100) : 0,
      lv120: values.lv120 || '',
      lv121: values.lv121 || '',
      lv122: values.lv122 || '',
      lv123: values.lv123 || '',
      lv124: values.lv124 || '',
    };

    return stripUnsupportedWebsiteCategoryFields(serializedValues);
  };

  const getChangedPayloadFields = (nextPayload) => {
    if (!editingRecord) return Object.keys(nextPayload);

    const currentPayload = serializeValues(normalizeRecord(editingRecord));
    return Object.keys(nextPayload).filter((fieldName) => {
      if (fieldName === ROW_KEY) return false;
      return String(nextPayload[fieldName] ?? '') !== String(currentPayload[fieldName] ?? '');
    });
  };

  const persistProductImageToken = async (rowId, fieldName, token) => {
    const imageToken = String(token ?? '').trim();
    const result = await lv_LoadDataAPI(TABLE_NAME, 'updateProductImageToken', {
      lv001: rowId,
      fieldName,
      token: imageToken,
    });
    if (result !== true && result?.success !== true) {
      throw new Error(result?.message || 'Không thể cập nhật ảnh sản phẩm');
    }
    return imageToken;
  };

  const saveImageTokenChanges = async (payload, changedFields) => {
    for (const fieldName of changedFields) {
      await persistProductImageToken(editingRecord[ROW_KEY], fieldName, payload[fieldName]);
    }
  };

  const saveTableImageToken = async (record, fieldName, token) => {
    const rowId = record?.[ROW_KEY];
    if (!rowId) {
      message.warning('Không xác định được dòng sản phẩm cần cập nhật ảnh.');
      return;
    }

    const uploadKey = `${rowId}-${fieldName}`;
    setInlineUploadingImage(uploadKey);
    try {
      const imageToken = await persistProductImageToken(rowId, fieldName, token);

      setData((current) =>
        current.map((item) =>
          String(item[ROW_KEY]) === String(rowId) ? { ...item, [fieldName]: imageToken } : item,
        ),
      );
      message.success(`Đã cập nhật ${fieldName === 'lv010' ? 'hình nhỏ' : 'hình lớn'} cho sản phẩm.`);
    } catch (error) {
      message.error(error.message || 'Không thể cập nhật ảnh sản phẩm');
      throw error;
    } finally {
      setInlineUploadingImage('');
    }
  };

  const handleInlineImageUpload = (record, fieldName) => async ({ file, onSuccess, onError }) => {
    const uploadKey = `${record?.[ROW_KEY]}-${fieldName}`;
    setInlineUploadingImage(uploadKey);
    try {
      const currentToken = record?.[fieldName] || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (!result.success || !result.token) {
        throw new Error(result.message || 'Lỗi khi tải ảnh lên.');
      }

      // Use only the TokenSOF returned by the upload service. The login token
      // is kept in auth headers and must never be used as the image token.
      const uploadedImageToken = String(result.token).trim();
      await saveTableImageToken(record, fieldName, uploadedImageToken);
      onSuccess?.('ok');
    } catch (error) {
      console.error('Inline table image upload error:', error);
      message.error(error.message || 'Có lỗi xảy ra khi tải ảnh lên.');
      onError?.(error);
    } finally {
      setInlineUploadingImage('');
    }
  };

  const renderEmptyTableImageUpload = (record, fieldName) => {
    const uploadKey = `${record?.[ROW_KEY]}-${fieldName}`;
    const isUploading = inlineUploadingImage === uploadKey;
    const label = fieldName === 'lv010' ? 'hình nhỏ' : 'hình lớn';

    const uploadTools = (
      <TokenImageUpload
        fileList={[]}
        customRequest={handleInlineImageUpload(record, fieldName)}
        onTokenApply={(token) => saveTableImageToken(record, fieldName, token)}
        buttonText={`Chọn file ${label}`}
        tokenButtonText="Dán token"
        loading={isUploading}
        uploadButtonProps={{ size: 'small' }}
        tokenButtonProps={{ size: 'small' }}
        uploadProps={{ showUploadList: false }}
      />
    );

    return (
      <Popover
        trigger="click"
        placement="right"
        title={`Cập nhật ${label}`}
        content={uploadTools}
      >
        <Tooltip title={`Bấm để tải ${label} hoặc dán token`}>
          <button
            type="button"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: 44,
              height: 44,
              border: '1px dashed #cbd5e1',
              borderRadius: 8,
              background: '#f8fafc',
              color: '#94a3b8',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <ImageIcon size={18} />
          </button>
        </Tooltip>
      </Popover>
    );
  };

  const renderTableImageReplace = (record, fieldName) => {
    const uploadKey = `${record?.[ROW_KEY]}-${fieldName}`;
    const isUploading = inlineUploadingImage === uploadKey;
    const label = fieldName === 'lv010' ? 'hình nhỏ' : 'hình lớn';

    return (
      <Popover
        trigger="click"
        placement="right"
        title={`Thay ${label}`}
        content={(
          <div onClick={(event) => event.stopPropagation()}>
            <TokenImageUpload
              fileList={[]}
              customRequest={handleInlineImageUpload(record, fieldName)}
              onTokenApply={(token) => saveTableImageToken(record, fieldName, token)}
              buttonText={`Thay ${label}`}
              tokenButtonText="Dán token"
              loading={isUploading}
              uploadButtonProps={{ size: 'small' }}
              tokenButtonProps={{ size: 'small' }}
              uploadProps={{ showUploadList: false }}
            />
          </div>
        )}
      >
        <Tooltip title={`Thay ${label}`}>
          <Button
            type="text"
            size="small"
            icon={<UploadOutlined style={{ fontSize: '12px', color: '#722ed1' }} />}
            title={`Thay ${label}`}
            onClick={(event) => event.stopPropagation()}
            style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
          />
        </Tooltip>
      </Popover>
    );
  };

  const loadUnitData = useCallback(async () => {
    try {
      const result = await lv_LoadDataAPI(UNIT_TABLE_NAME, 'loadWebsiteData', {
        searchText: '',
        curPage: 1,
        maxRows: 1000,
      });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || result?.rows || []);
      const normalizedRows = rows
        .filter((row) => String(row.lv003 || 'vi').toLowerCase() === 'vi')
        .map((row) => ({ ...row, lv002: String(row.lv002 || '').trim(), lv003: String(row.lv003 || 'vi').trim() }));
      setUnitData(normalizedRows);
      return normalizedRows;
    } catch (error) {
      console.error(`Không thể tải ${UNIT_TABLE_NAME}:`, error);
      setUnitData([]);
      return [];
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [result, units] = await Promise.all([
        lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText }),
        loadUnitData(),
      ]);
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || []);
      const unitMap = new Map();
      units.forEach((unit) => {
        const code = String(unit.lv002 || '').trim();
        const label = String(unit.lv004 || unit.lv002 || '').trim();
        if (code) unitMap.set(code.toLowerCase(), label);
        if (label) unitMap.set(label.toLowerCase(), label);
      });
      setData(rows.map((row, index) => ({
        ...row,
        lv006_name: unitMap.get(String(row.lv006 || '').trim().toLowerCase()) || row.lv006_name || row.lv006 || '',
        key: row[ROW_KEY] ?? index,
      })));
      setSelectedRowKeys([]);
    } catch (error) {
      console.error(`Không thể tải ${TABLE_NAME}:`, error);
      message.error(error.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [loadUnitData, searchText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    setFileListMin([]);
    setFileListMax([]);
    setClearedImageFields([]);
    form.resetFields();
    setDrawerMode('sanpham');
  };

  const openUnitCreate = (target) => {
    setUnitAddTarget(target);
    unitForm.resetFields();
    unitForm.setFieldsValue({ lv003: 'vi' });
    setUnitModalOpen(true);
  };

  const closeUnitModal = () => {
    if (unitSaving) return;
    setUnitModalOpen(false);
    setUnitAddTarget(null);
    unitForm.resetFields();
  };

  const saveUnit = async (values) => {
    setUnitSaving(true);
    try {
      const payload = {
        lv002: values.lv002.trim(),
        lv003: values.lv003.trim(),
        lv004: values.lv004.trim(),
      };
      const result = await lv_LoadDataAPI(UNIT_TABLE_NAME, 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm đơn vị tính');
      }

      const units = await loadUnitData();
      setUnitOptionsVersion((current) => current + 1);

      const resultRecord = result?.data?.record || result?.data;
      const createdId = resultRecord?.lv001 || result?.lv001;
      const createdUnit = units.find((unit) => (
        String(unit.lv002 || '').trim() === payload.lv002 &&
        String(unit.lv003 || '').trim() === payload.lv003 &&
        String(unit.lv004 || '').trim() === payload.lv004
      ));
      const selectedUnitId = String(createdUnit?.lv002 || payload.lv002 || '');

      if (unitAddTarget === 'quick') {
        updateQuickValue('lv006', selectedUnitId);
      } else {
        form.setFieldsValue({ lv006: selectedUnitId });
      }

      message.success('Thêm đơn vị tính thành công');
      setUnitModalOpen(false);
      setUnitAddTarget(null);
      unitForm.resetFields();
    } catch (error) {
      message.error(error.message || 'Không thể thêm đơn vị tính');
    } finally {
      setUnitSaving(false);
    }
  };

  const handleOpenDetails = (record) => {
    setActiveProductCode(record.lv001);
    setActiveProductName(record.lv005);
    setActiveProductRecord(record);
    setDrawerMode('chitiet');
    setActiveDetailTab('detail');
    setDrawerOpen(true);
  };

  // Upload handler dùng cho quick insert row (không dùng form)
  const handleQuickUpload = (fieldName, setFileList) => async ({ file, onSuccess, onError }) => {
    setQuickUploadingImage(fieldName);
    try {
      const currentToken = quickRowData[fieldName] || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        updateQuickValue(fieldName, result.token);
        setFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success(`Tải lên hình ảnh ${fieldName === 'lv010' ? 'nhỏ' : 'lớn'} thành công!`);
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
      setQuickUploadingImage('');
    }
  };

  const openCreate = () => {
    setDrawerMode('sanpham');
    setEditingRecord(null);
    setFileListMin([]);
    setFileListMax([]);
    setClearedImageFields([]);
    form.resetFields();
    form.setFieldsValue({
      lv006: '',
      lv007: 0,
      lv008: 0,
      lv009: 'VND',
      lv010: '',
      lv011: '',
      lv012: false,
      lv013: dayjs(),
      lv014: false,
      lv015: 0,
      lv016: 0,
      lv017: 0,
      lv018: 0,
      lv025: 0,
      lv066: [],
      lv101: 0,
      lv102: '',
      lv103: 0,
    });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setDrawerMode('sanpham');
    setEditingRecord(record);
    setFileListMin(record.lv010 ? [{
      uid: '-1',
      name: 'hinh_nho.png',
      status: 'done',
      url: getImageUrlFromToken(record.lv010),
    }] : []);
    setFileListMax(record.lv011 ? [{
      uid: '-1',
      name: 'hinh_lon.png',
      status: 'done',
      url: getImageUrlFromToken(record.lv011),
    }] : []);
    setClearedImageFields([]);
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
  };

  const handleCustomUpload = (fieldName, setFileList) => async ({ file, onSuccess, onError }) => {
    setUploadingImage(fieldName);
    try {
      const currentToken = form.getFieldValue(fieldName) || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        form.setFieldsValue({ [fieldName]: result.token });
        setClearedImageFields((current) => current.filter((name) => name !== fieldName));
        setFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success(`Tải lên hình ảnh ${fieldName === 'lv010' ? 'nhỏ' : 'lớn'} thành công!`);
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
      setUploadingImage('');
    }
  };

  // Hàm thực sự gọi API lưu sau khi đã xử lý khóa
  const doSaveRecord = async (values) => {
    setSaving(true);
    try {
      const payload = serializeValues(values);
      // Ant Design Upload is controlled separately from the hidden Form.Item.
      // Keep an explicit clear marker so removing an existing image cannot be
      // lost when the form is submitted.
      clearedImageFields.forEach((fieldName) => {
        payload[fieldName] = '';
      });
      if (editingRecord) {
        payload[ROW_KEY] = editingRecord[ROW_KEY];
      } else {
        payload.lv013 = dayjs().format('YYYY-MM-DD');
      }

      const changedFields = editingRecord ? getChangedPayloadFields(payload) : [];
      const imageOnlyFields = ['lv010', 'lv011'];
      if (
        editingRecord &&
        changedFields.length > 0 &&
        changedFields.every((fieldName) => imageOnlyFields.includes(fieldName))
      ) {
        await saveImageTokenChanges(payload, changedFields);
        message.success('Cập nhật hình ảnh thành công');
        closeDrawer();
        await loadData();
        return;
      }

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

  // Hàm saveRecord: kiểm tra trạng thái khóa rồi xử lý trước khi lưu
  const saveRecord = async (values) => {
    const isLocked = editingRecord && Number(editingRecord[APPROVAL_FIELD]) === 1;

    if (isLocked) {
      // Sản phẩm đang bị khóa → hỏi xác nhận mở khóa trước
      Modal.confirm({
        title: 'Sản phẩm đang bị khóa',
        icon: <LockOutlined style={{ color: '#faad14' }} />,
        content: (
          <div>
            <p>Sản phẩm <b>{editingRecord.lv005}</b> hiện đang bị khóa.</p>
            <p>Để lưu dữ liệu mới, hệ thống cần <b>mở khóa</b> sản phẩm này trước. Bạn có đồng ý không?</p>
          </div>
        ),
        okText: 'Mở khóa & Lưu',
        cancelText: 'Hủy bỏ',
        okButtonProps: { type: 'primary' },
        onOk: async () => {
          // Bước 1: Mở khóa
          try {
            const unlockResult = await lv_LoadDataAPI(TABLE_NAME, 'unapproveWebsiteRecord', { ids: [editingRecord[ROW_KEY]] });
            if (unlockResult !== true && unlockResult?.success !== true) {
              throw new Error(unlockResult?.message || 'Không thể mở khóa sản phẩm');
            }
            message.success('Mở khóa thành công. Đang lưu dữ liệu...');
          } catch (error) {
            message.error(error.message || 'Không thể mở khóa sản phẩm. Hủy lưu.');
            return; // Dừng nếu mở khóa thất bại
          }
          // Bước 2: Lưu dữ liệu
          await doSaveRecord(values);
        },
      });
    } else {
      // Không bị khóa → lưu trực tiếp
      await doSaveRecord(values);
    }
  };

  const deleteRecords = async (keys, confirmDelete = false) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteWebsiteRecord', {
        ids: keys,
        ...(confirmDelete ? { confirmDelete: 1 } : {}),
      });
      if (!confirmDelete && result?.hasDetails) {
        setPendingDeleteKeys(keys);
        setDeleteDetailRows(result.details || []);
        setDeleteDetailModalOpen(true);
        return;
      }
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể xóa dữ liệu');
      }
      setDeleteDetailModalOpen(false);
      setPendingDeleteKeys([]);
      message.success(`Đã xóa ${keys.length} bản ghi`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa dữ liệu');
    }
  };

  const confirmDeleteWithDetails = async () => {
    if (!pendingDeleteKeys.length) return;
    await deleteRecords(pendingDeleteKeys, true);
  };

  const changeApproval = async (record, approved) => {
    const action = approved ? 'approveWebsiteRecord' : 'unapproveWebsiteRecord';
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, action, { ids: [record[ROW_KEY]] });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể cập nhật trạng thái duyệt');
      }
      message.success(approved ? 'Kích hoạt thành công' : 'Tạm dừng hoạt động thành công');
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể cập nhật trạng thái duyệt');
    }
  };

  const changeNewProductStatus = async (record, isNew) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'updateInlineField', {
        [ROW_KEY]: record[ROW_KEY],
        field: 'lv012',
        value: isNew ? 1 : 0,
      });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể cập nhật trạng thái sản phẩm mới');
      }
      message.success(isNew ? 'Đánh dấu sản phẩm mới thành công' : 'Bỏ đánh dấu sản phẩm mới thành công');
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể cập nhật trạng thái');
    }
  };

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv002?.trim()) {
      message.warning('Vui lòng nhập mã sản phẩm');
      return;
    }
    if (!quickRowData.lv005?.trim()) {
      message.warning('Vui lòng nhập tên sản phẩm');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv006: '',
        lv007: 0,
        lv008: 0,
        lv009: 'VND',
        lv010: '',
        lv011: '',
        lv012: false,
        lv013: dayjs().format('YYYY-MM-DD'),
        lv014: false,
        lv015: 0,
        lv016: 0,
        lv017: 0,
        lv018: 0,
        lv025: 0,
        lv066: [],
        lv101: 0,
        lv102: '',
        lv103: 0,
        lv099: '',
        lv100: 0,
        lv120: '',
        lv121: '',
        lv122: '',
        lv123: '',
        lv124: '',
        ...quickRowData,
      });
      const result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData({});
      setQuickFileListMin([]);
      setQuickFileListMax([]);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
  };

  const renderQuickInput = (fieldName, label, type = 'text') => {
    const value = quickRowData[fieldName];
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };

    if (type === 'checkbox') {
      return (
        <Checkbox
          checked={!!value}
          onChange={(e) => updateQuickValue(fieldName, e.target.checked)}
        />
      );
    }

    if (type === 'number') {
      return (
        <InputNumber
          size="small"
          style={{ width: '100%' }}
          value={value != null ? Number(value) : undefined}
          placeholder={label}
          onChange={(val) => updateQuickValue(fieldName, val)}
          onKeyDown={onEnter}
        />
      );
    }

    if (type === 'select-products') {
      return (
        <Select
          size="small"
          mode="multiple"
          maxTagCount="responsive"
          placeholder={label}
          style={{ width: '100%', minWidth: 140 }}
          value={Array.isArray(value) ? value : []}
          onChange={(val) => updateQuickValue(fieldName, val)}
          options={productOptions}
        />
      );
    }

    if (type === 'currency') {
      return (
        <InputNumber
          size="small"
          style={{ width: '100%' }}
          value={value != null ? Number(value) : undefined}
          placeholder={label}
          formatter={(val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(val) => val.replace(/,*/g, '')}
          onChange={(val) => updateQuickValue(fieldName, val)}
          onKeyDown={onEnter}
        />
      );
    }

    if (type === 'select-ncc') {
      return (
        <SelectNhaCungCapWebsite
          size="small"
          style={{ width: '100%' }}
          value={value || undefined}
          placeholder={label}
          onChange={(val) => updateQuickValue(fieldName, val)}
        />
      );
    }

    if (type === 'select-loaisp') {
      return (
        <SelectLoaiSanPham
          size="small"
          style={{ width: '100%' }}
          value={value || undefined}
          placeholder={label}
          onChange={(val) => updateQuickValue(fieldName, val)}
        />
      );
    }

    if (type === 'select-donvi') {
      return (
        <SelectDonViWebsite
          size="small"
          style={{ width: '100%' }}
          value={value || undefined}
          placeholder={label}
          refreshKey={unitOptionsVersion}
          onAddNew={() => openUnitCreate('quick')}
          onChange={(val) => updateQuickValue(fieldName, val)}
        />
      );
    }

    return (
      <Input
        size="small"
        value={value || ''}
        placeholder={label}
        onChange={(event) => updateQuickValue(fieldName, event.target.value)}
        onKeyDown={onEnter}
      />
    );
  };

  const columns = useMemo(() => [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, record, index) => record.isQuickRow
        ? <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} loading={quickSaving} onClick={submitQuickInsert} title="Thêm nhanh" />
        : <div style={{ textAlign: 'center' }}>{((currentPage - 1) * pageSize) + index}</div>,
    },
    {
      title: 'Mã định danh',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 130,
      render: (value, record) => {
        if (record.isQuickRow) return <div style={{ fontSize: '12px', color: '#8c8c8c', textAlign: 'center' }}>Tự động</div>;
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Mã sản phẩm',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 160,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv002', 'Mã SP');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv005', 'Tên sản phẩm');
        return <span style={{ fontWeight: 600 }}>{value}</span>;
      },
    },
    {
      title: 'Hình nhỏ',
      dataIndex: 'lv010',
      key: 'lv010',
      width: 150,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <TokenImageUpload
              listType="picture"
              fileList={quickFileListMin}
              customRequest={handleQuickUpload('lv010', setQuickFileListMin)}
              onRemove={() => {
                updateQuickValue('lv010', '');
                setQuickFileListMin([]);
              }}
              onTokenApply={(token) => {
                updateQuickValue('lv010', token);
                setQuickFileListMin([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
              }}
              buttonText="Hình nhỏ"
              loading={quickUploadingImage === 'lv010'}
              uploadButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
              tokenButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
              uploadProps={{ showUploadList: { showPreviewIcon: false } }}
            />
          );
        }

        if (!value) return renderEmptyTableImageUpload(record, 'lv010');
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
          <div onClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
              <div style={{ cursor: 'context-menu', display: 'inline-block' }}>
                <Image width={50} height={50} src={imageUrl} style={{ borderRadius: '6px', objectFit: 'cover' }} />
              </div>
            </Dropdown>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '6px', justifyContent: 'center' }}>
              <Tooltip title="Sao chép hình ảnh">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<CopyOutlined style={{ fontSize: '12px', color: '#1890ff' }} />}
                  onClick={(event) => { event.stopPropagation(); handleCopyImage(); }}
                />
              </Tooltip>
              <Tooltip title="Sao chép địa chỉ hình ảnh">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<LinkOutlined style={{ fontSize: '12px', color: '#52c41a' }} />}
                  onClick={(event) => { event.stopPropagation(); handleCopyLink(); }}
                />
              </Tooltip>
              <Tooltip title="Mở trong tab mới">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<ExportOutlined style={{ fontSize: '12px', color: '#fa8c16' }} />}
                  onClick={(event) => { event.stopPropagation(); handleOpenLink(); }}
                />
              </Tooltip>
              {renderTableImageReplace(record, 'lv010')}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Hình lớn',
      dataIndex: 'lv011',
      key: 'lv011',
      width: 150,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <TokenImageUpload
              listType="picture"
              fileList={quickFileListMax}
              customRequest={handleQuickUpload('lv011', setQuickFileListMax)}
              onRemove={() => {
                updateQuickValue('lv011', '');
                setQuickFileListMax([]);
              }}
              onTokenApply={(token) => {
                updateQuickValue('lv011', token);
                setQuickFileListMax([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
              }}
              buttonText="Hình lớn"
              loading={quickUploadingImage === 'lv011'}
              uploadButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
              tokenButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
              uploadProps={{ showUploadList: { showPreviewIcon: false } }}
            />
          );
        }

        if (!value) return renderEmptyTableImageUpload(record, 'lv011');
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
          <div onClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
              <div style={{ cursor: 'context-menu', display: 'inline-block' }}>
                <Image width={50} height={50} src={imageUrl} style={{ borderRadius: '6px', objectFit: 'cover' }} />
              </div>
            </Dropdown>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '6px', justifyContent: 'center' }}>
              <Tooltip title="Sao chép hình ảnh">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<CopyOutlined style={{ fontSize: '12px', color: '#1890ff' }} />}
                  onClick={(event) => { event.stopPropagation(); handleCopyImage(); }}
                />
              </Tooltip>
              <Tooltip title="Sao chép địa chỉ hình ảnh">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<LinkOutlined style={{ fontSize: '12px', color: '#52c41a' }} />}
                  onClick={(event) => { event.stopPropagation(); handleCopyLink(); }}
                />
              </Tooltip>
              <Tooltip title="Mở trong tab mới">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<ExportOutlined style={{ fontSize: '12px', color: '#fa8c16' }} />}
                  onClick={(event) => { event.stopPropagation(); handleOpenLink(); }}
                />
              </Tooltip>
              {renderTableImageReplace(record, 'lv011')}
            </div>
          </div>
        );
      },
    },
    {
      title: 'Sản phẩm mới',
      dataIndex: 'lv012',
      key: 'lv012',
      width: 125,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv012', '', 'checkbox');
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={Number(value) === 1}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => changeNewProductStatus(record, e.target.checked)}
            />
          </div>
        );
      },
    },
    {
      title: 'Khóa/Mở',
      dataIndex: 'lv014',
      key: 'lv014',
      width: 110,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv014', '', 'checkbox');
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={Number(value) === 1}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => changeApproval(record, e.target.checked)}
            />
          </div>
        );
      },
    },
    {
      title: 'Giá bán',
      dataIndex: 'lv007',
      key: 'lv007',
      width: 130,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv007', 'Giá bán', 'currency');
        return value != null ? <span style={{ color: '#2e7d32', fontWeight: 600 }}>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Giá gốc',
      dataIndex: 'lv018',
      key: 'lv018',
      width: 130,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv018', 'Giá gốc', 'currency');
        return value != null ? <span style={{ color: '#722ed1', fontWeight: 600 }}>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'VAT (%)',
      dataIndex: 'lv025',
      key: 'lv025',
      width: 90,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv025', 'VAT (%)', 'number');
        return value != null ? `${Number(value)}%` : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Đơn vị tính',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 160,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv006', 'Đơn vị', 'select-donvi');
        const name = record.lv006_name || unitLabelMap.get(String(value));
        return name || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Số lượng tồn',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 120,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv008', 'Tồn kho', 'number');
        return value != null ? Number(value).toLocaleString('vi-VN') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Nhà cung cấp',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 180,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv003', 'Nhà CC', 'select-ncc');
        const name = record.lv003_name;
        return name || value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Nhóm sản phẩm',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 180,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv004', 'Nhóm SP', 'select-loaisp');
        const name = record.lv004_name;
        return name || value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Thứ tự',
      dataIndex: 'lv015',
      key: 'lv015',
      width: 100,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv015', 'Thứ tự', 'number');
        return value ?? <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Điểm tích lũy',
      dataIndex: 'lv016',
      key: 'lv016',
      width: 120,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv016', 'Điểm', 'number');
        return value != null ? Number(value).toLocaleString('vi-VN') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Số lượt xem',
      dataIndex: 'lv017',
      key: 'lv017',
      width: 120,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv017', 'Lượt xem', 'number');
        return value != null ? Number(value).toLocaleString('vi-VN') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Demo miễn phí',
      dataIndex: 'lv101',
      key: 'lv101',
      width: 130,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv101', 'Ngày free', 'number');
        return value != null ? `${value} ngày` : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Demo có phí',
      dataIndex: 'lv103',
      key: 'lv103',
      width: 130,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv103', 'Ngày phí', 'number');
        return value != null ? `${value} ngày` : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'lv013',
      key: 'lv013',
      width: 130,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <div style={{ fontSize: '12px', color: '#8c8c8c' }}>Tự động</div>;
        return value ? dayjs(value).format('DD/MM/YYYY') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tên F24 / Ghi chú',
      dataIndex: 'lv102',
      key: 'lv102',
      width: 160,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv102', 'Ghi chú đồng bộ');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Đường dẫn URL / Slug',
      dataIndex: 'lv099',
      key: 'lv099',
      width: 180,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv099', 'URL / Slug');
        return value ? (
          <a href={value} target="_blank" rel="noopener noreferrer" style={{ color: '#1890ff' }}>
            {value}
          </a>
        ) : (
          <Text type="secondary">—</Text>
        );
      },
    },
    {
      title: 'Xếp hạng (Sao)',
      dataIndex: 'lv100',
      key: 'lv100',
      width: 110,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv100', 'Số sao', 'number');
        return value != null ? `${value} ⭐` : <Text type="secondary">—</Text>;
      },
    },
    ...(supportsWebsiteCategoryFields ? [
      {
        title: 'Ngành hàng',
        dataIndex: 'lv120',
        key: 'lv120',
        width: 150,
        ellipsis: true,
        render: (value, record) => {
          if (record.isQuickRow) return renderQuickInput('lv120', 'Ngành hàng');
          return value || <Text type="secondary">—</Text>;
        },
      },
      {
        title: 'Nhóm hàng',
        dataIndex: 'lv121',
        key: 'lv121',
        width: 130,
        ellipsis: true,
        render: (value, record) => {
          if (record.isQuickRow) return renderQuickInput('lv121', 'Nhóm hàng');
          return value || <Text type="secondary">—</Text>;
        },
      },
      {
        title: 'Loại hàng',
        dataIndex: 'lv122',
        key: 'lv122',
        width: 130,
        ellipsis: true,
        render: (value, record) => {
          if (record.isQuickRow) return renderQuickInput('lv122', 'Loại hàng');
          return value || <Text type="secondary">—</Text>;
        },
      },
      {
        title: 'Phân loại',
        dataIndex: 'lv123',
        key: 'lv123',
        width: 130,
        ellipsis: true,
        render: (value, record) => {
          if (record.isQuickRow) return renderQuickInput('lv123', 'Phân loại');
          return value || <Text type="secondary">—</Text>;
        },
      },
      {
        title: 'Đường dẫn menu',
        dataIndex: 'lv124',
        key: 'lv124',
        width: 180,
        ellipsis: true,
        render: (value, record) => {
          if (record.isQuickRow) return renderQuickInput('lv124', 'Đường dẫn menu');
          return value || <Text type="secondary">—</Text>;
        },
      },
    ] : []),
    {
      title: 'Sản phẩm bán kèm',
      dataIndex: 'lv066',
      key: 'lv066',
      width: 300,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv066', 'Chọn SP', 'select-products');
        if (!value) return <Text type="secondary">—</Text>;
        const idArray = typeof value === 'string' ? value.split(',').map((s) => s.trim()).filter(Boolean) : value;
        if (!Array.isArray(idArray) || idArray.length === 0) return <Text type="secondary">—</Text>;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', lineHeight: '1.2' }}>
            {idArray.map((id) => {
              const found = data.find((item) => String(item.lv001) === String(id));
              const name = found ? found.lv005 : id;
              return (
                <div key={id} style={{ fontSize: '12px', color: '#595959' }}>
                  • {name}
                </div>
              );
            })}
          </div>
        );
      },
    },
  ], [currentPage, pageSize, quickSaving, quickRowData, productOptions, getProductNamesFromIds, quickFileListMin, quickFileListMax, quickUploadingImage, inlineUploadingImage, supportsWebsiteCategoryFields, unitLabelMap, unitOptionsVersion]);

  const excelImportColumns = useMemo(() => {
    const existing = new Set(columns.map((column) => column.dataIndex));
    const websiteColumns = [
      ['lv120', 'Ngành hàng'],
      ['lv121', 'Nhóm hàng'],
      ['lv122', 'Loại hàng'],
      ['lv123', 'Phân loại'],
      ['lv124', 'Đường dẫn menu'],
    ]
      .filter(([field]) => !existing.has(field))
      .map(([dataIndex, title]) => ({ dataIndex, key: dataIndex, title, importTitle: title }));
    // Khóa/Mở phải luôn có mặt trong schema Excel và nằm đúng vị trí sau
    // Sản phẩm mới, để dữ liệu xuất và file mẫu có cùng cấu trúc cột.
    const baseColumns = columns.some((column) => column.dataIndex === 'lv014')
      ? columns
      : [...columns];
    if (!columns.some((column) => column.dataIndex === 'lv014')) {
      const newProductIndex = columns.findIndex((column) => column.dataIndex === 'lv012');
      const approvalColumn = {
        dataIndex: 'lv014',
        key: 'lv014',
        title: 'Khóa/Mở',
        importTitle: 'Khóa/Mở',
        importType: 'boolean',
        importRules: { options: ['Mo', 'Khoa'] },
      };
      if (newProductIndex >= 0) baseColumns.splice(newProductIndex + 1, 0, approvalColumn);
      else baseColumns.push(approvalColumn);
    }
    const existingWithWebsite = new Set([...baseColumns, ...websiteColumns].map((column) => column.dataIndex));
    const detailColumns = PRODUCT_DETAIL_IMPORT_COLUMNS
      .filter(([field]) => !existingWithWebsite.has(field))
      .map(([dataIndex, title]) => ({ dataIndex, key: dataIndex, title, importTitle: title }));
    return [...baseColumns, ...websiteColumns, ...detailColumns];
  }, [columns]);

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [ROW_KEY],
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


  const workflow = useMemo(() => createExcelImportWorkflow({
    columns: excelImportColumns,
    importConfig: productImportConfig
  }), [excelImportColumns, productImportConfig]);

  const importProductDetails = async (rows, mode = PRODUCT_IMPORT_MODE.FULL) => {
    const detailRows = buildProductDetailRows(rows);
    if (!detailRows.length) return null;
    // Detail fields may contain long HTML/SEO content. Send small requests so
    // the web server's request-size limit is not hit when updating all products.
    const result = {
      success: true,
      total_processed: 0,
      total_success: 0,
      total_failed: 0,
      errors: [],
    };
    const batchSize = 10;
    for (let index = 0; index < detailRows.length; index += batchSize) {
      const batchResult = await lv_LoadDataAPI(TABLE_NAME, 'importProductDetails', {
        rows: detailRows.slice(index, index + batchSize),
        mode: mode === PRODUCT_IMPORT_MODE.UPDATE ? 'update' : 'insert',
      });
      if (batchResult?.success === false) {
        return { ...result, success: false, message: batchResult.message || 'Không thể import chi tiết sản phẩm.' };
      }
      result.total_processed += Number(batchResult?.total_processed || 0);
      result.total_success += Number(batchResult?.total_success || 0);
      result.total_failed += Number(batchResult?.total_failed || 0);
      result.errors.push(...(Array.isArray(batchResult?.errors) ? batchResult.errors : []));
    }
    return result;
  };

  const handleDownloadTemplate = async () => {
    try {
      message.loading({ content: 'Đang tạo và tải file mẫu...', key: 'downloadTemplate' });
      await workflow.exportTemplate({ fileName: 'Mau_Import_San_Pham.xlsx' });
      message.success({ content: 'Tải file mẫu thành công!', key: 'downloadTemplate' });
    } catch (err) {
      console.error('Download template error:', err);
      message.error({ content: err.message || 'Không thể tải file mẫu.', key: 'downloadTemplate' });
    }
  };

  const handleExportProductData = async () => {
    try {
      message.loading({ content: 'Đang tải toàn bộ dữ liệu sản phẩm...', key: 'exportProductData' });
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText: '' });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || []);
      const detailResult = await lv_LoadDataAPI('wb_lv0007', 'loadWebsiteData', { searchText: '' });
      const detailRows = Array.isArray(detailResult) ? detailResult : (detailResult?.data || []);
      const rowsWithDetails = mergeProductDetailsIntoRows(rows, detailRows);
      await workflow.exportData(rowsWithDetails, { fileName: 'Du_Lieu_San_Pham.xlsx' });
      message.success({ content: `Đã xuất ${rows.length} sản phẩm.`, key: 'exportProductData' });
    } catch (err) {
      console.error('Export product data error:', err);
      message.error({ content: err.message || 'Không thể xuất dữ liệu sản phẩm.', key: 'exportProductData' });
    }
  };

  const addWebsiteClassificationWarnings = (rows) => {
    const websiteFields = WEBSITE_CATEGORY_FIELDS.filter((field) =>
      workflow.schema.columns.some((column) => column.field === field),
    );
    if (!websiteFields.length) return rows;
    const labels = {
      lv120: 'Ngành hàng',
      lv121: 'Nhóm hàng',
      lv122: 'Loại hàng',
      lv123: 'Phân loại',
      lv124: 'Đường dẫn menu',
    };
    return rows.map((row) => {
      const missing = websiteFields.filter((field) => String(row[field] ?? '').trim() === '');
      if (!missing.length) return row;
      const messageText = `Thiếu ${missing.map((field) => labels[field]).join(', ')}; sản phẩm vẫn được lưu nhưng có thể không dùng được bộ lọc/đường dẫn website.`;
      return { ...row, __warnings: [...(Array.isArray(row.__warnings) ? row.__warnings : []), messageText] };
    });
  };

  const saveImportHistory = (result, mode, fileName) => {
    const historyItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      createdAt: new Date().toISOString(),
      mode,
      fileName: fileName || 'Không rõ tên file',
      result,
    };
    setImportHistory((current) => {
      const next = [historyItem, ...current].slice(0, 5);
      try {
        localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(next));
      } catch (error) {
        // Keep a compact summary if detailed error rows exceed localStorage.
        const compact = next.map((item) => ({
          ...item,
          result: { ...item.result, errors: [], warnings: [], chunk_errors: [] },
        }));
        localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(compact));
      }
      return next;
    });
  };

  const removeImportHistory = (id) => {
    setImportHistory((current) => {
      const next = current.filter((item) => item.id !== id);
      localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  };

  const clearImportHistory = () => {
    localStorage.removeItem(IMPORT_HISTORY_KEY);
    setImportHistory([]);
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

      // Chỉ đánh dấu dòng mẫu khi khớp đầy đủ bộ dữ liệu minh họa. Không được
      // bỏ qua mọi sản phẩm có mã SP001/SP002 vì người dùng có thể dùng các mã
      // này cho dữ liệu chính thức.
      const normalizeSampleValue = (value) => String(value ?? '').trim().toLowerCase();
      const templateSamples = [
        {
          lv002: 'SP001',
          lv005: 'Máy in hóa đơn nhiệt Xprinter Q80c',
          lv010: 'may_in_xprinter.jpg',
          lv011: 'may_in_xprinter_large.jpg',
          lv007: '1850000',
          lv018: '1500000',
          lv008: '50',
          lv012: 'Co',
          lv014: 'Mo',
          lv015: '1',
        },
        {
          lv002: 'SP002',
          lv005: 'Giấy in bill nhiệt K80x45mm',
          lv010: 'giay_in_k80.jpg',
          lv011: 'giay_in_k80_large.jpg',
          lv007: '85000',
          lv018: '50000',
          lv008: '200',
          lv012: 'Khong',
          lv014: 'Mo',
          lv015: '2',
        },
      ];
      const isTemplateSampleRow = (row) => templateSamples.some((sample) =>
        Object.entries(sample).every(([field, expected]) =>
          normalizeSampleValue(row[field]) === normalizeSampleValue(expected)
        )
      );
      const templateSampleRows = parsedRows.filter(isTemplateSampleRow);
      const sourceRows = importMode === PRODUCT_IMPORT_MODE.UPDATE
        ? parsedRows
        : parsedRows.filter((row) => !templateSampleRows.includes(row));
      if (!sourceRows.length) {
        throw new Error('File chỉ có dữ liệu mẫu, chưa có sản phẩm thật để nhập.');
      }
      let finalRows = addWebsiteClassificationWarnings(sourceRows);
      let warnings = [];

      if (selectedImportZipFile) {
        const zipResult = await workflow.attachImages({
            rows: sourceRows,
          zipFile: selectedImportZipFile,
          onProgress: ({ done, total }) => {
            setImportProgress(Math.round((done / total) * 100));
          }
        });
        finalRows = zipResult.rows;
        warnings = zipResult.warnings;
      }

      const res = await workflow.submit(finalRows, {
        warnings,
        mode: importMode === PRODUCT_IMPORT_MODE.UPDATE ? 'update' : 'insert',
        onProgress: ({ done, total }) => {
          setImportProgress(Math.max(1, Math.round((done / total) * 90)));
        },
      });
      setImportProgress(92);
      const detailResult = await importProductDetails(finalRows, importMode);
      if (detailResult) res.productDetails = detailResult;
      setImportProgress(100);
      saveImportHistory(res, importMode, selectedExcelFile.name);
      setImportResult(res);
      setImportResultOpen(true);
      setImportModalOpen(false);

      if (res.success) {
        if (detailResult && detailResult.total_failed > 0) {
          message.warning(`Sản phẩm đã import nhưng có ${detailResult.total_failed} dòng chi tiết chưa ghi được.`);
        }
        if (res.total_failed === 0) {
          message.success(`${importMode === PRODUCT_IMPORT_MODE.UPDATE ? 'Đã cập nhật' : 'Đã nhập'} thành công ${res.total_success}/${res.total_processed} sản phẩm.`);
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
      setSelectedImportZipFile(null);
    }
  };

  async function handleImportPricesByProductCode() {
    setImportingExcel(true);
    setImportProgress(0);
    try {
      const excelRows = await parsePriceUpdateExcelRows(selectedExcelFile);
      const validRows = excelRows.filter((row) => row.code && row.price !== null);
      const invalidRows = excelRows.filter((row) => !row.code || row.price === null);

      if (!validRows.length) {
        throw new Error('File Excel chưa có dòng hợp lệ. Cần cột Product ID và Base Price w/o VAT, VND.');
      }

      const productResult = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText: '' });
      if (productResult?.success === false) throw new Error(productResult.message);
      const productRows = Array.isArray(productResult) ? productResult : (productResult?.data || []);
      const productMap = new Map(
        productRows
          .map((product) => [normalizeProductCode(product.lv002), product])
          .filter(([code]) => Boolean(code)),
      );

      const notFoundRows = [];
      const failedRows = [];
      let updatedCount = 0;

      for (let index = 0; index < validRows.length; index += 1) {
        const row = validRows[index];
        const product = productMap.get(row.code);
        setImportProgress(Math.round(((index + 1) / validRows.length) * 100));

        if (!product) {
          notFoundRows.push(row);
          continue;
        }

        try {
          const result = await lv_LoadDataAPI(TABLE_NAME, 'updateInlineField', {
            [ROW_KEY]: product[ROW_KEY],
            field: 'lv007',
            value: row.price,
          });
          if (result !== true && result?.success !== true) {
            throw new Error(result?.message || 'Cập nhật giá không thành công');
          }
          updatedCount += 1;
        } catch (error) {
          failedRows.push({
            ...row,
            reason: error.message || 'Không thể cập nhật',
          });
        }
      }

      setImportModalOpen(false);
      await loadData();

      Modal.info({
        title: 'Kết quả cập nhật giá sản phẩm',
        width: 720,
        content: (
          <div style={{ lineHeight: 1.7 }}>
            <p>Đã cập nhật thành công <b style={{ color: '#1677ff' }}>{updatedCount}</b> sản phẩm.</p>
            <p>Dòng không hợp lệ: <b>{invalidRows.length}</b> | Không tìm thấy mã: <b>{notFoundRows.length}</b> | Lỗi cập nhật: <b>{failedRows.length}</b></p>
            {notFoundRows.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <b>Mã không tìm thấy trong danh sách sản phẩm:</b>
                <div style={{ maxHeight: 120, overflow: 'auto', marginTop: 6, color: '#d46b08' }}>
                  {notFoundRows.slice(0, 30).map((row) => (
                    <div key={`not-found-${row.rowNumber}-${row.code}`}>Dòng {row.rowNumber}: {row.code}</div>
                  ))}
                  {notFoundRows.length > 30 && <div>...và {notFoundRows.length - 30} mã khác</div>}
                </div>
              </div>
            )}
            {failedRows.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <b>Dòng lỗi khi cập nhật:</b>
                <div style={{ maxHeight: 120, overflow: 'auto', marginTop: 6, color: '#cf1322' }}>
                  {failedRows.slice(0, 20).map((row) => (
                    <div key={`failed-${row.rowNumber}-${row.code}`}>Dòng {row.rowNumber}: {row.code} - {row.reason}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ),
      });

      if (updatedCount > 0 && !notFoundRows.length && !failedRows.length && !invalidRows.length) {
        message.success(`Đã cập nhật giá cho ${updatedCount} sản phẩm.`);
      } else {
        message.warning('Cập nhật giá hoàn tất, vui lòng xem chi tiết kết quả.');
      }
    } catch (err) {
      console.error('Price import error:', err);
      message.error(err.message || 'Có lỗi xảy ra trong quá trình cập nhật giá.');
    } finally {
      setImportingExcel(false);
      setImportProgress(0);
      setSelectedExcelFile(null);
      setSelectedImportZipFile(null);
    }
  }
  const selectedCount = selectedRowKeys.length;
  const activePricingBackups = useMemo(
    () => pricingBackups.filter((item) => Number(item.expiresAt) > pricingClockNow),
    [pricingBackups, pricingClockNow],
  );
  const nextPricingBackupExpiry = activePricingBackups.length
    ? Math.min(...activePricingBackups.map((item) => Number(item.expiresAt)))
    : 0;
  const pricingBackupCountdown = nextPricingBackupExpiry
    ? formatPricingBackupCountdown(Math.ceil((nextPricingBackupExpiry - pricingClockNow) / 1000))
    : '';

  const handlePreviewPricingLinks = async () => {
    const ids = selectedRowKeys
      .map((key) => Number(key))
      .filter((key) => Number.isInteger(key) && key > 0);
    if (selectedRowKeys.length && ids.length !== selectedRowKeys.length) {
      message.error('Không thể xác định mã của một số dòng đang chọn. Hãy tải lại danh sách rồi thử lại.');
      return;
    }
    setPricingSyncBusy(true);
    try {
      const result = await previewWebsiteProductPricingLinks(ids);
      if (result?.success === false) throw new Error(result.message || 'Không thể tải preview đường dẫn pricing.');
      const records = Array.isArray(result?.records) ? result.records : [];
      if (!records.length) {
        message.info('Các sản phẩm trong phạm vi chọn đã có đường dẫn pricing đúng hoặc chưa có slug danh mục.');
        return;
      }
      setPricingPreview({ records, isBulk: ids.length !== 1, scope: ids.length === 1 ? '1 sản phẩm đã chọn' : ids.length ? `${ids.length} sản phẩm đã chọn` : 'toàn bộ sản phẩm phù hợp' });
      setPricingPreviewOpen(true);
    } catch (error) {
      message.error(error.message || 'Không thể tải preview đường dẫn pricing.');
    } finally {
      setPricingSyncBusy(false);
    }
  };

  const executePricingLinkSync = async () => {
    if (!pricingPreview?.records?.length) return;
    const isBulk = pricingPreview.isBulk;
    const priorBackups = activePricingBackups;
    let requestSent = false;
    let pendingBackups = priorBackups;
    setPricingSyncBusy(true);
    try {
      if (isBulk) {
        pendingBackups = mergePricingLinkBackups(priorBackups, pricingPreview.records, Date.now());
        writePricingLinkBackups(pendingBackups);
        setPricingBackups(pendingBackups);
      }

      requestSent = true;
      const result = await syncWebsiteProductPricingLinks(pricingPreview.records);
      if (result?.success === false) {
        if (isBulk) {
          writePricingLinkBackups(priorBackups);
          setPricingBackups(priorBackups);
        }
        throw new Error(result.message || 'Đồng bộ đường dẫn pricing thất bại.');
      }

      if (isBulk) {
        const previewIds = new Set(pricingPreview.records.map((record) => String(record.recordId)));
        const updatedIds = new Set((result?.updatedIds || []).map(String));
        const priorBackupIds = new Set(priorBackups.map((record) => String(record.recordId)));
        const completedAt = Date.now();
        const savedBackups = pendingBackups.filter((record) => (
          !previewIds.has(String(record.recordId)) || updatedIds.has(String(record.recordId))
        )).map((record) => (
          previewIds.has(String(record.recordId)) &&
          updatedIds.has(String(record.recordId)) &&
          !priorBackupIds.has(String(record.recordId))
            ? { ...record, expiresAt: completedAt + PRICING_LINK_BACKUP_TTL }
            : record
        ));
        writePricingLinkBackups(savedBackups);
        setPricingBackups(savedBackups);
      }

      message.success(`Đã cập nhật ${Number(result?.total ?? pricingPreview.records.length)} đường dẫn pricing.`);
      setPricingPreviewOpen(false);
      setPricingPreview(null);
      setSelectedRowKeys([]);
      await loadData();
    } catch (error) {
      if (isBulk && !requestSent) {
        setPricingBackups(priorBackups);
      }
      message.error(error.message || 'Không thể đồng bộ đường dẫn pricing.');
    } finally {
      setPricingSyncBusy(false);
    }
  };

  const handleConfirmPricingLinkSync = () => {
    if (!pricingPreview?.records?.length) return;
    if (!pricingPreview.isBulk) {
      executePricingLinkSync();
      return;
    }

    Modal.confirm({
      title: 'Xác nhận cuối cùng: đồng bộ hàng loạt',
      content: `Thao tác sẽ ghi trực tiếp vào ${pricingPreview.records.length} dòng wb_lv0006.lv102 (${pricingPreview.scope}). Bản sao giá trị cũ chỉ được giữ trên máy này trong 60 phút; hết hạn sẽ không thể phục hồi từ bản sao. Hãy kiểm tra lại danh sách preview trước khi tiếp tục.`,
      okText: 'Tôi hiểu, đồng bộ',
      cancelText: 'Quay lại preview',
      okType: 'danger',
      onOk: executePricingLinkSync,
    });
  };

  const handleRestorePricingLinks = () => {
    const records = activePricingBackups;
    if (!records.length) return;
    Modal.confirm({
      title: 'Phục hồi đường dẫn pricing?',
      content: `Sẽ phục hồi ${records.length} giá trị cũ còn trong thời hạn. Những dòng đã được sửa tiếp sau đồng bộ sẽ được bỏ qua để không ghi đè thay đổi mới.`,
      okText: 'Phục hồi',
      cancelText: 'Hủy',
      onOk: async () => {
        setPricingSyncBusy(true);
        try {
          const result = await restoreWebsiteProductPricingLinks(records);
          if (result?.success === false) throw new Error(result.message || 'Phục hồi thất bại.');
          const restoredIds = new Set((result?.restoredIds || []).map(String));
          const skippedIds = new Set((result?.skippedIds || []).map(String));
          const expiredIds = new Set((result?.expiredIds || []).map(String));
          const remaining = records.filter((record) => (
            !restoredIds.has(String(record.recordId)) &&
            !skippedIds.has(String(record.recordId)) &&
            !expiredIds.has(String(record.recordId)) &&
            Number(record.expiresAt) > Date.now()
          ));
          writePricingLinkBackups(remaining);
          setPricingBackups(remaining);
          if (restoredIds.size) message.success(`Đã phục hồi ${restoredIds.size} đường dẫn cũ.`);
          if (expiredIds.size) message.warning(`${expiredIds.size} bản sao đã hết hạn và bị xóa.`);
          if (skippedIds.size) message.warning(`${skippedIds.size} dòng không còn khớp giá trị đã đồng bộ nên đã bỏ qua và xóa bản sao tương ứng.`);
          await loadData();
        } catch (error) {
          message.error(error.message || 'Không thể phục hồi đường dẫn pricing.');
        } finally {
          setPricingSyncBusy(false);
        }
      },
    });
  };

  const handleSyncStock = async () => {
    setSyncingStock(true);
    try {
      const codes = selectedRowKeys
        .map((key) => data.find((item) => item[ROW_KEY] === key)?.lv002)
        .filter(Boolean);
      const result = await syncWebsiteStock(codes);
      if (result?.success === false) throw new Error(result.message || 'Đồng bộ tồn thất bại');
      message.success(codes.length ? `Đã đồng bộ ${codes.length} sản phẩm được chọn` : 'Đã đồng bộ tồn toàn bộ sản phẩm');
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể đồng bộ tồn với ERP');
    } finally {
      setSyncingStock(false);
    }
  };

  const handleSyncProductsToErp = async () => {
    setSyncingProductsToErp(true);
    try {
      const websiteCategories = await lv_LoadDataAPI('wb_lv0005', 'loadLoaiSanPham');
      if (!Array.isArray(websiteCategories)) {
        throw new Error(websiteCategories?.message || 'Không thể tải loại sản phẩm từ website');
      }
      if (!websiteCategories.length) {
        throw new Error('Website chưa có loại sản phẩm để đồng bộ sang ERP');
      }

      const categoryCodes = new Set(websiteCategories.map((category) => String(category?.lv001 || '').trim()).filter(Boolean));
      const pendingCategories = [...websiteCategories];
      const orderedCategories = [];
      const syncedCategoryCodes = new Set();
      while (pendingCategories.length) {
        const readyCategories = pendingCategories.filter((category) => {
          const parentCode = String(category?.lv003 || '').trim();
          return !parentCode || !categoryCodes.has(parentCode) || syncedCategoryCodes.has(parentCode);
        });
        const batch = readyCategories.length ? readyCategories : [...pendingCategories];
        orderedCategories.push(...batch);
        batch.forEach((category) => syncedCategoryCodes.add(String(category?.lv001 || '').trim()));
        const batchCodes = new Set(batch);
        for (let index = pendingCategories.length - 1; index >= 0; index -= 1) {
          if (batchCodes.has(pendingCategories[index])) pendingCategories.splice(index, 1);
        }
      }

      const categoryPayloads = orderedCategories.map((category) => {
        const categoryCode = String(category?.lv001 || '').trim();
        const categoryName = String(category?.lv002 || '').trim();
        if (!categoryCode || !categoryName) {
          throw new Error('Có loại sản phẩm trên website thiếu mã hoặc tên; chưa đồng bộ sản phẩm sang ERP');
        }

        const categoryPayload = {
          lv001: categoryCode,
          lv002: categoryName,
          lv003: String(category?.lv003 || '').trim(),
          lv005: Number(category?.lv005 || 0),
          lv006: Number(category?.lv006) === 1 ? 1 : 0,
        };
        return categoryPayload;
      });

      const productCodes = selectedRowKeys
        .map((key) => data.find((item) => item[ROW_KEY] === key)?.lv002)
        .map((code) => String(code || '').trim())
        .filter(Boolean);
      const scope = productCodes.length ? 'selected' : 'all';
      const result = await syncWebsiteStock(productCodes, {
        syncProductsToERP: true,
        scope,
        productCodes: scope === 'selected' ? productCodes : [],
        categories: categoryPayloads,
      });
      if (result?.success === false) throw new Error(result.message || 'Đồng bộ sản phẩm cho ERP thất bại');

      const syncSummary = result?.data && typeof result.data === 'object' ? result.data : result || {};
      const createdCount = Number(syncSummary.createdInErp || 0);
      const totalCount = Number(syncSummary.total ?? productCodes.length);
      const categoryCount = Number(syncSummary.categorySync?.total ?? orderedCategories.length);
      message.success(`Đã đồng bộ ${categoryCount} loại và sản phẩm cho ERP${createdCount ? `, tạo mới ${createdCount} sản phẩm` : ''}${totalCount ? ` (${totalCount} sản phẩm)` : ''}`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể đồng bộ sản phẩm cho ERP');
    } finally {
      setSyncingProductsToErp(false);
    }
  };

  return (
    <div className={styles.khoContainer}>
      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Quản lý sản phẩm website</span>
        </div>
        <div className={styles.toolbarDivider} />
        <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
          Thao tác:
        </span>
        <Button size="small" type="primary" icon={<Plus size={13} />} onClick={openCreate}>Thêm</Button>
        <Tooltip title={(() => {
          if (selectedCount !== 1) return '';
          const rec = data.find((item) => item[ROW_KEY] === selectedRowKeys[0]);
          if (rec && Number(rec[APPROVAL_FIELD]) === 1) return 'Sản phẩm đang bị khóa. Vui lòng mở khóa trước khi chỉnh sửa.';
          return '';
        })()}>
          <span>
            <Button
              size="small"
              icon={<EditOutlined />}
              disabled={selectedCount !== 1 || (() => {
                const rec = data.find((item) => item[ROW_KEY] === selectedRowKeys[0]);
                return rec && Number(rec[APPROVAL_FIELD]) === 1;
              })()}
              onClick={() => openEdit(data.find((item) => item[ROW_KEY] === selectedRowKeys[0]))}
              type="primary"
            >
              Sửa
            </Button>
          </span>
        </Tooltip>
        <Tooltip title={selectedCount > 0 && selectedRowKeys.some((key) => {
          const rec = data.find((item) => item[ROW_KEY] === key);
          return rec && Number(rec[APPROVAL_FIELD]) === 1;
        }) ? 'Có sản phẩm đang bị khóa trong danh sách chọn. Vui lòng mở khóa trước khi xóa.' : ''}>
          <span>
            <Popconfirm
              title={`Xóa ${selectedCount} bản ghi đã chọn?`}
              onConfirm={() => deleteRecords(selectedRowKeys)}
              disabled={!selectedCount || selectedRowKeys.some((key) => {
                const rec = data.find((item) => item[ROW_KEY] === key);
                return rec && Number(rec[APPROVAL_FIELD]) === 1;
              })}
            >
              <Button
                size="small"
                danger
                icon={<Trash2 size={13} />}
                disabled={!selectedCount || selectedRowKeys.some((key) => {
                  const rec = data.find((item) => item[ROW_KEY] === key);
                  return rec && Number(rec[APPROVAL_FIELD]) === 1;
                })}
              >
                Xóa
              </Button>
            </Popconfirm>
          </span>
        </Tooltip>
        <Popconfirm
          title={`Khóa các sản phẩm chưa bị khóa trong ${selectedCount} dòng đã chọn?`}
          onConfirm={async () => {
            const tolock = selectedRowKeys.filter((key) => {
              const rec = data.find((item) => item[ROW_KEY] === key);
              return rec && Number(rec[APPROVAL_FIELD]) !== 1;
            });
            if (!tolock.length) { message.info('Tất cả sản phẩm đã bị khóa'); return; }
            for (const key of tolock) {
              await changeApproval(data.find((item) => item[ROW_KEY] === key), true);
            }
          }}
          disabled={!selectedCount}
        >
          <Button size="small" icon={<LockOutlined />} disabled={!selectedCount} style={{ color: '#d46b08', borderColor: '#ffa940' }}>
            Khóa
          </Button>
        </Popconfirm>
        <Popconfirm
          title={`Mở khóa các sản phẩm đang bị khóa trong ${selectedCount} dòng đã chọn?`}
          onConfirm={async () => {
            const tounlock = selectedRowKeys.filter((key) => {
              const rec = data.find((item) => item[ROW_KEY] === key);
              return rec && Number(rec[APPROVAL_FIELD]) === 1;
            });
            if (!tounlock.length) { message.info('Không có sản phẩm nào đang bị khóa'); return; }
            for (const key of tounlock) {
              await changeApproval(data.find((item) => item[ROW_KEY] === key), false);
            }
          }}
          disabled={!selectedCount}
        >
          <Button size="small" icon={<UnlockOutlined />} disabled={!selectedCount} style={{ color: '#389e0d', borderColor: '#73d13d' }}>
            Mở khóa
          </Button>
        </Popconfirm>
        <Tooltip title="Làm mới dữ liệu">
          <Button size="small" icon={<ReloadOutlined style={{ fontSize: 12 }} />} onClick={loadData}>Làm mới</Button>
        </Tooltip>
        <Button size="small" loading={syncingStock} onClick={handleSyncStock}>
          Đồng bộ tồn từ ERP{selectedCount ? ` (${selectedCount})` : ' toàn bộ'}
        </Button>
        <Button size="small" loading={syncingProductsToErp} onClick={handleSyncProductsToErp}>
          Đồng bộ sản phẩm cho ERP{selectedCount ? ` (${selectedCount})` : ' toàn bộ'}
        </Button>
        {canAccessRestrictedModules && (
          <Tooltip title="Chọn đúng 1 dòng để đồng bộ riêng; chọn nhiều dòng để đồng bộ phạm vi chọn; bỏ chọn để xem trước toàn bộ sản phẩm phù hợp.">
            <Button
              size="small"
              icon={<LinkOutlined />}
              loading={pricingSyncBusy}
              onClick={handlePreviewPricingLinks}
            >
              Đồng bộ URL{selectedCount ? ` (${selectedCount})` : ' toàn bộ'}
            </Button>
          </Tooltip>
        )}
        {canAccessRestrictedModules && activePricingBackups.length > 0 && (
          <Tooltip title="Bản sao cũ được giữ trên trình duyệt này đến khi hết đếm ngược.">
            <Button
              size="small"
              icon={<UndoOutlined />}
              loading={pricingSyncBusy}
              onClick={handleRestorePricingLinks}
            >
              Phục hồi ({activePricingBackups.length}) · {pricingBackupCountdown}
            </Button>
          </Tooltip>
        )}
        <Button size="small" icon={<UploadOutlined />} onClick={() => setImportModalOpen(true)}>Nhập Excel</Button>
        <Button size="small" icon={<HistoryOutlined />} onClick={() => setImportHistoryOpen(true)}>Lịch sử nhập</Button>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {selectedCount > 0 && <span style={{ fontSize: 12, color: '#8c8c8c' }}>Đã chọn <b>{selectedCount}</b> dòng</span>}
          {cmsTableColumns.selector}
        </div>
      </div>

      <Card className={styles.mainCard}>
        <div className={styles.filterSection} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm theo tên, mã sản phẩm..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
          {filterMode && (
            <Tag color="blue" closable onClose={() => setFilterMode(null)}>
              Đang lọc: {filterMode === 'missing_images' ? 'Sản phẩm chưa có ảnh' : filterMode === 'missing_price' ? 'Sản phẩm chưa có giá' : 'Sản phẩm thiếu SEO'}
            </Tag>
          )}
        </div>
        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...(filterMode ? data.filter(item => filterProductByMode(item, filterMode)) : data)]}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            fixed: true,
            columnWidth: 42,
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
          tableLayout="fixed"
          onRow={(record) => ({
            onClick: (event) => {
              if (record.isQuickRow) return;
              if (event.target.closest?.('button, a, input, textarea, .ant-dropdown, .ant-popover, .ant-upload')) return;
              handleOpenDetails(record);
            },
            title: record.isQuickRow || Number(record[APPROVAL_FIELD]) !== 1
              ? undefined
              : 'Sản phẩm đã bị khóa. Để chỉnh sửa, vui lòng mở khóa sản phẩm trước.',
            style: record.isQuickRow
              ? {}
              : {
                cursor: 'pointer',
                opacity: Number(record[APPROVAL_FIELD]) === 1 ? 0.9 : 1,
              },
          })}
          pagination={{
            ...cmsTableColumns.paginationProps,
            current: currentPage,
            pageSize: pageSize + 1,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `Tổng ${total - 1} bản ghi`,
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
          }}
        />
      </Card>

      {canAccessRestrictedModules && (
        <Modal
          title="Preview đồng bộ đường dẫn pricing"
          open={pricingPreviewOpen}
          onCancel={() => setPricingPreviewOpen(false)}
          width={1180}
          destroyOnClose
          footer={[
            <Button key="cancel" disabled={pricingSyncBusy} onClick={() => setPricingPreviewOpen(false)}>
              Hủy
            </Button>,
            <Button
              key="sync"
              type="primary"
              danger={Boolean(pricingPreview?.isBulk)}
              loading={pricingSyncBusy}
              onClick={handleConfirmPricingLinkSync}
            >
              {pricingPreview?.isBulk ? 'Tiếp tục đồng bộ hàng loạt' : 'Cập nhật dòng này'}
            </Button>,
          ]}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 12 }}>
            <Text>
              Phạm vi: <Text strong>{pricingPreview?.scope}</Text> · Có <Text strong>{pricingPreview?.records?.length || 0}</Text> dòng sẽ thay đổi.
            </Text>
            {pricingPreview?.isBulk && <Text type="warning">Sau xác nhận cuối, thay đổi sẽ được áp dụng cho toàn bộ dòng trong danh sách.</Text>}
          </div>
          <Table
            size="small"
            rowKey="recordId"
            dataSource={pricingPreview?.records || []}
            pagination={{ pageSize: 12, showSizeChanger: true, pageSizeOptions: ['12', '24', '50'], showTotal: (total) => `Tổng ${total} dòng` }}
            scroll={{ x: 1250, y: 470 }}
            columns={[
              { title: 'Mã SP', dataIndex: 'productCode', width: 110, fixed: 'left', ellipsis: true },
              { title: 'Tên sản phẩm', dataIndex: 'productName', width: 190, ellipsis: true },
              { title: 'Mã danh mục (lv004)', dataIndex: 'categoryId', width: 120, ellipsis: true },
              { title: 'Slug danh mục', dataIndex: 'slug', width: 160, ellipsis: true },
              {
                title: 'Giá trị hiện tại (lv102)',
                dataIndex: 'oldValue',
                width: 300,
                render: (value) => value ? <Text code copyable={{ text: value }}>{value}</Text> : <Text type="secondary">(trống)</Text>,
              },
              {
                title: 'Giá trị mới dự kiến',
                dataIndex: 'newValue',
                width: 340,
                render: (value) => <Text code copyable={{ text: value }}>{value}</Text>,
              },
            ]}
          />
        </Modal>
      )}

      <Modal
        title="Sản phẩm có dữ liệu chi tiết"
        open={deleteDetailModalOpen}
        onCancel={() => {
          setDeleteDetailModalOpen(false);
          setPendingDeleteKeys([]);
        }}
        onOk={confirmDeleteWithDetails}
        okText="Xóa cả sản phẩm và chi tiết"
        cancelText="Hủy"
        okButtonProps={{ danger: true }}
        width={760}
      >
        <p>Sản phẩm được chọn có dữ liệu chi tiết. Bạn có muốn xóa cả sản phẩm và các dòng chi tiết liên quan không?</p>
        <Table
          size="small"
          rowKey="id"
          dataSource={deleteDetailRows}
          pagination={false}
          columns={[
            { title: 'Sản phẩm', dataIndex: 'name', render: (value, record) => `${record.code || ''} - ${value || ''}` },
            { title: 'Chi tiết', dataIndex: 'detail_count', align: 'center', width: 150, render: (value) => `${value} dòng chi tiết` },
            { title: 'Trạng thái', dataIndex: 'locked', width: 130, render: (value) => value ? <Tag color="red">Đang khóa</Tag> : <Tag color="green">Có thể xóa</Tag> },
          ]}
        />
      </Modal>

      <Drawer
        title={
          <div style={{ fontSize: '18px', fontWeight: 700 }}>
            {drawerMode === 'chitiet' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Database size={20} />
                <span>Chi tiết sản phẩm: {activeProductName} ({activeProductCode})</span>
              </div>
            ) : (
              editingRecord ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm'
            )}
          </div>
        }
        open={drawerOpen}
        onClose={closeDrawer}
        width={drawerMode === 'chitiet' ? 1200 : 760}
        placement="right"
        className={styles.khoDrawer}
        footer={
          drawerMode === 'chitiet' ? null : (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <Button size="large" onClick={closeDrawer}>Hủy</Button>
              <Button type="primary" size="large" loading={saving} onClick={() => form.submit()}>
                {editingRecord ? 'Cập nhật' : 'Đồng ý'}
              </Button>
            </div>
          )
        }
      >
        {drawerMode === 'chitiet' ? (
          <Tabs
            activeKey={activeDetailTab}
            onChange={setActiveDetailTab}
            destroyInactiveTabPane={false}
            items={[
              {
                key: 'detail',
                label: 'Chi tiết sản phẩm',
                children: (
                  <ChiTietSanPham
                    embedded={true}
                    productCode={activeProductCode}
                    productName={activeProductName}
                    productRecord={activeProductRecord}
                  />
                ),
              },
              {
                key: 'images',
                label: 'Hình ảnh',
                children: <QuanLyHinhAnhSanPham embedded productId={activeProductCode} productRecord={activeProductRecord} />,
              },
              {
                key: 'questions',
                label: 'Câu hỏi',
                children: <QuanLyHoiDap embedded productId={activeProductCode} productRecord={activeProductRecord} />,
              },
              {
                key: 'branch-prices',
                label: 'Giá theo chi nhánh',
                children: <QuanLyGiaChiNhanh embedded productId={activeProductCode} productRecord={activeProductRecord} />,
              },
              {
                key: 'suggestions',
                label: 'Gợi ý sản phẩm',
                children: <GoiYSanPham embedded productId={activeProductCode} productRecord={activeProductRecord} />,
              },
            ]}
          />
        ) : (
          <Form form={form} layout="vertical" onFinish={saveRecord} className={styles.customForm}>
            <Card bordered={false} className={styles.cardShadow}>
              <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CƠ BẢN</Divider>
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    name="lv001"
                    label="Mã định danh"
                    extra="Được tạo tự động bởi hệ thống"
                  >
                    <Input placeholder="Tự động" disabled />
                  </Form.Item>
                </Col>
                {/* Các fields bên dưới sẽ bị disabled khi ở chế độ xem */}
                <Col span={12}>
                  <Form.Item
                    name="lv002"
                    label="Mã sản phẩm"
                    rules={[{ required: true, message: 'Vui lòng nhập mã sản phẩm' }]}
                  >
                    <Input placeholder="Mã sản phẩm..." />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item
                    name="lv005"
                    label="Tên sản phẩm"
                    rules={[{ required: true, message: 'Vui lòng nhập tên sản phẩm' }]}
                  >
                    <Input placeholder="Nhập tên sản phẩm..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv003"
                    label="Nhà cung cấp"
                  >
                    <SelectNhaCungCapWebsite placeholder="Chọn nhà cung cấp..." style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv004"
                    label="Nhóm sản phẩm"
                  >
                    <SelectLoaiSanPham placeholder="Chọn nhóm sản phẩm..." style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv009"
                    label="Đơn vị tiền tệ"
                  >
                    <Input placeholder="VD: VND, USD..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv013"
                    label="Ngày tạo"
                  >
                    <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" disabled />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="center" className={styles.dividerSolid}>GIÁ CẢ VÀ TỒN KHO</Divider>
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    name="lv007"
                    label="Giá bán"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập giá bán..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv018"
                    label="Giá gốc"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập giá gốc..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv025"
                    label="Thuế VAT (%)"
                    rules={[{ type: 'number', min: 0, max: 100, message: 'VAT phải từ 0 đến 100%' }]}
                  >
                    <InputNumber style={{ width: '100%' }} min={0} max={100} step={0.1} placeholder="Nhập thuế suất VAT..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv006"
                    label="Đơn vị tính"
                  >
                    <SelectDonViWebsite
                      placeholder="Chọn đơn vị tính..."
                      style={{ width: '100%' }}
                      allowClear
                      refreshKey={unitOptionsVersion}
                      onAddNew={() => openUnitCreate('drawer')}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv008"
                    label="Số lượng tồn kho"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} placeholder="Nhập số lượng tồn..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv016"
                    label="Điểm tích lũy"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} placeholder="Nhập điểm..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv017"
                    label="Số lượt xem"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} placeholder="Nhập lượt xem..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv015"
                    label="Thứ tự hiển thị"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} placeholder="Thứ tự..." />
                  </Form.Item>
                </Col>
                <Col span={12} style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px' }}>
                  <Form.Item name="lv012" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Switch checkedChildren="Sản phẩm mới" unCheckedChildren="Bình thường" />
                  </Form.Item>
                  <Form.Item name="lv014" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Switch checkedChildren="Khóa Sản phẩm" unCheckedChildren="Mở khóa" />
                  </Form.Item>
                </Col>
              </Row>

              <Divider orientation="center" className={styles.dividerSolid}>CẤU HÌNH HỆ THỐNG & LIÊN KẾT</Divider>
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    name="lv101"
                    label="Số ngày demo miễn phí"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} placeholder="VD: 7, 14, 30..." />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="lv103"
                    label="Số ngày demo có phí"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} placeholder="VD: 30, 90, 365..." />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item
                    name="lv102"
                    label="Tên F24 / Ghi chú đồng bộ"
                  >
                    <Input placeholder="Nhập tên F24 hoặc ghi chú đồng bộ..." />
                  </Form.Item>
                </Col>
                <Col span={18}>
                  <Form.Item
                    name="lv099"
                    label="Đường dẫn URL / Slug sản phẩm"
                  >
                    <Input placeholder="VD: https://domain.com/san-pham/thiet-bi-dong-cat-rcbo..." />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item
                    name="lv100"
                    label="Đánh giá (Sao)"
                  >
                    <InputNumber style={{ width: '100%' }} min={0} max={5} step={0.5} placeholder="Số sao..." />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item
                    name="lv066"
                    label="Sản phẩm bán kèm"
                  >
                    <Select
                      mode="multiple"
                      placeholder="Chọn các sản phẩm bán kèm..."
                      style={{ width: '100%' }}
                      options={productOptions}
                      allowClear
                    />
                  </Form.Item>
                </Col>
              </Row>

              {supportsWebsiteCategoryFields && (
                <>
                  <Divider orientation="center" className={styles.dividerSolid}>PHÂN LOẠI DANH MỤC (WEBSITE)</Divider>
                  <Row gutter={24}>
                    <Col span={12}>
                      <Form.Item
                        name="lv120"
                        label="Ngành hàng (Website)"
                      >
                        <Input placeholder="VD: Thiết bị đóng cắt, Chiếu sáng LED..." />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="lv121"
                        label="Nhóm hàng (Website)"
                      >
                        <Input placeholder="VD: RCBO, LED Âm trần..." />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="lv122"
                        label="Loại hàng (Website)"
                      >
                        <Input placeholder="VD: 1P+N, 5W..." />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name="lv123"
                        label="Phân loại (Website)"
                      >
                        <Input placeholder="VD: 10A / 30mA, Ánh sáng trắng..." />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item
                        name="lv124"
                        label="Đường dẫn menu đầy đủ (Website)"
                      >
                        <Input placeholder="VD: Thiết bị đóng cắt > RCBO > 1P+N > 10A / 30mA" />
                      </Form.Item>
                    </Col>
                  </Row>
                </>
              )}

              <Divider orientation="center" className={styles.dividerSolid}>HÌNH ẢNH SẢN PHẨM</Divider>
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item name="lv010" hidden>
                    <Input />
                  </Form.Item>
                  <Form.Item label="Hình nhỏ (Thumbnail)">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <TokenImageUpload
                        listType="picture"
                        fileList={fileListMin}
                        customRequest={handleCustomUpload('lv010', setFileListMin)}
                        onRemove={() => {
                          form.setFieldsValue({ lv010: '' });
                          setClearedImageFields((current) => current.includes('lv010') ? current : [...current, 'lv010']);
                          setFileListMin([]);
                        }}
                        onTokenApply={(token) => {
                          form.setFieldsValue({ lv010: token });
                          setClearedImageFields((current) => current.filter((name) => name !== 'lv010'));
                          setFileListMin([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                        }}
                        buttonText="Tải hình nhỏ"
                        loading={uploadingImage === 'lv010'}
                      />
                    </div>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="lv011" hidden>
                    <Input />
                  </Form.Item>
                  <Form.Item label="Hình lớn (Chi tiết)">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <TokenImageUpload
                        listType="picture"
                        fileList={fileListMax}
                        customRequest={handleCustomUpload('lv011', setFileListMax)}
                        onRemove={() => {
                          form.setFieldsValue({ lv011: '' });
                          setClearedImageFields((current) => current.includes('lv011') ? current : [...current, 'lv011']);
                          setFileListMax([]);
                        }}
                        onTokenApply={(token) => {
                          form.setFieldsValue({ lv011: token });
                          setClearedImageFields((current) => current.filter((name) => name !== 'lv011'));
                          setFileListMax([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                        }}
                        buttonText="Tải hình lớn"
                        loading={uploadingImage === 'lv011'}
                      />
                    </div>
                  </Form.Item>
                </Col>
              </Row>
            </Card>
          </Form>
        )}
      </Drawer>

      <Modal
        title="Thêm nhanh đơn vị tính"
        open={unitModalOpen}
        onCancel={closeUnitModal}
        confirmLoading={unitSaving}
        onOk={() => unitForm.submit()}
        okText="Lưu đơn vị"
        cancelText="Hủy"
        destroyOnClose
      >
        <Form form={unitForm} layout="vertical" onFinish={saveUnit}>
          <Form.Item
            name="lv002"
            label="Tên đơn vị không dấu"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên đơn vị không dấu' }]}
          >
            <Input placeholder="Ví dụ: cai" maxLength={32} />
          </Form.Item>
          <Form.Item
            name="lv003"
            label="Ngôn ngữ"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập ngôn ngữ' }]}
          >
            <Input placeholder="Ví dụ: vi" maxLength={32} />
          </Form.Item>
          <Form.Item
            name="lv004"
            label="Tên rõ ràng"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên rõ ràng' }]}
          >
            <Input placeholder="Ví dụ: cái" maxLength={100} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Nhập dữ liệu sản phẩm từ file Excel"
        open={importModalOpen}
        onCancel={() => {
          if (!importingExcel) {
            setImportModalOpen(false);
            setSelectedExcelFile(null);
            setSelectedImportZipFile(null);
            setImportProgress(0);
          }
        }}
        footer={[

          <Button
            key="cancel"
            disabled={importingExcel}
            onClick={() => {
              setImportModalOpen(false);
              setSelectedExcelFile(null);
              setSelectedImportZipFile(null);
              setImportProgress(0);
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
            {importMode === PRODUCT_IMPORT_MODE.UPDATE ? 'Cập nhật dữ liệu' : 'Bắt đầu Import'}
          </Button>
        ]}
      >
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="large">
          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Chọn kiểu import:</div>
            <Radio.Group
              value={importMode}
              onChange={(event) => {
                setImportMode(event.target.value);
                setSelectedExcelFile(null);
                setSelectedImportZipFile(null);
                setImportProgress(0);
              }}
              optionType="button"
              buttonStyle="solid"
            >
              <Radio.Button value={PRODUCT_IMPORT_MODE.FULL}>Nhập sản phẩm đầy đủ</Radio.Button>
              <Radio.Button value={PRODUCT_IMPORT_MODE.UPDATE}>Cập nhật dữ liệu Excel</Radio.Button>
            </Radio.Group>
          </div>

          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              {importMode === PRODUCT_IMPORT_MODE.UPDATE ? '1. Xuất dữ liệu hiện tại và chỉnh sửa:' : '1. Tải file mẫu & nhập liệu:'}
            </div>
            {importMode === PRODUCT_IMPORT_MODE.UPDATE ? (
              <Text type="secondary">
                Hệ thống sẽ xuất toàn bộ sản phẩm. Hãy giữ nguyên cột <b>Mã sản phẩm</b>, chỉnh sửa các trường cần đồng bộ rồi import lại; sản phẩm đã có sẽ được cập nhật, sản phẩm chưa có sẽ tự động thêm mới.
              </Text>
            ) : (
              <Text type="secondary">
                Dùng file mẫu chuẩn. Dòng có SKU đã tồn tại sẽ được bỏ qua (không sửa sản phẩm cũ) và hiển thị trong báo cáo kết quả.
              </Text>
            )}
          </div>
          {importMode === PRODUCT_IMPORT_MODE.UPDATE ? (
            <Button
              key="export-data"
              icon={<DownloadOutlined />}
              onClick={handleExportProductData}
              style={{ float: 'left' }}
            >
              Xuất dữ liệu hiện tại
            </Button>
          ) : (
            <Button
              key="download"
              icon={<DownloadOutlined />}
              onClick={handleDownloadTemplate}
              style={{ float: 'left' }}
            >
              Tải file mẫu
            </Button>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Text>Ngôn ngữ đơn vị khi xuất/nhập:</Text>
            <Select value={unitLanguage} onChange={setUnitLanguage} options={[{ value: 'vi', label: 'Tiếng Việt (vi)' }, { value: 'en', label: 'English (en)' }]} style={{ width: 180 }} />
          </div>

          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              {importMode === PRODUCT_IMPORT_MODE.UPDATE ? '2. Chọn file Excel đã chỉnh sửa:' : '2. Chọn file Excel dữ liệu:'}
            </div>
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
              <div style={{ marginBottom: 4 }}>
                {importMode === PRODUCT_IMPORT_MODE.UPDATE
                  ? 'Đang cập nhật dữ liệu sản phẩm theo mã...'
                  : 'Đang xử lý dữ liệu và tải hình ảnh lên Server...'}
              </div>
              <Progress percent={importProgress} status="active" />
            </div>
          )}
        </Space>
      </Modal>

      <Drawer
        title="Lịch sử nhập sản phẩm"
        open={importHistoryOpen}
        onClose={() => setImportHistoryOpen(false)}
        width={720}
        extra={
          <Popconfirm
            title="Xóa toàn bộ lịch sử nhập?"
            description="Thao tác này sẽ xóa lịch sử đã lưu trên máy tính này."
            okText="Xóa"
            cancelText="Hủy"
            onConfirm={clearImportHistory}
          >
            <Button danger size="small" icon={<DeleteOutlined />} disabled={!importHistory.length}>Xóa tất cả</Button>
          </Popconfirm>
        }
      >
        <Table
          size="small"
          rowKey="id"
          dataSource={importHistory}
          locale={{ emptyText: 'Chưa có lịch sử nhập sản phẩm.' }}
          columns={[
            { title: 'Thời gian', dataIndex: 'createdAt', render: (value) => value ? dayjs(value).format('DD/MM/YYYY HH:mm:ss') : '' },
            { title: 'Tệp Excel', dataIndex: 'fileName', ellipsis: true },
            { title: 'Hình thức', dataIndex: 'mode', render: (value) => value === PRODUCT_IMPORT_MODE.UPDATE ? 'Cập nhật dữ liệu' : 'Nhập sản phẩm mới' },
            { title: 'Kết quả', dataIndex: 'result', render: (value) => `${value?.total_success || 0}/${value?.total_processed || 0} thành công` },
            {
              title: 'Thao tác',
              key: 'action',
              width: 80,
              render: (_, record) => (
                <Button
                  danger
                  type="text"
                  size="small"
                  icon={<DeleteOutlined />}
                  title="Xóa lịch sử này"
                  onClick={(event) => {
                    event.stopPropagation();
                    removeImportHistory(record.id);
                  }}
                />
              ),
            },
          ]}
          onRow={(record) => ({
            onClick: () => {
              setImportResult(record.result);
              setImportResultOpen(true);
              setImportHistoryOpen(false);
            },
            style: { cursor: 'pointer' },
          })}
          pagination={{ pageSize: 10 }}
        />
      </Drawer>

      <ExcelImportResultViewer
        open={importResultOpen}
        onClose={() => setImportResultOpen(false)}
        result={importResult}
        schema={workflow.schema}
        onExportErrors={() => {
          if (importResult) {
            workflow.exportErrors(importResult, 'Loi_Import_San_Pham.xlsx');
          }
        }}
        title="Kết quả nhập sản phẩm từ Excel"
      />
    </div>
  );
};

export default QuanLySanPham;
