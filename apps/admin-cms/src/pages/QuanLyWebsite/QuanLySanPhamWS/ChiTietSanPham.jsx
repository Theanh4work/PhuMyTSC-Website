import {
  EditOutlined,
  LockOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Popover,
  Row,
  Space,
  Table,
  Tooltip,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import LegacyHtmlEditor from '../../../components/LegacyHtmlEditor/LegacyHtmlEditor';
import SelectSanPhamWebsite from '../../../components/DropDown/SelectSanPhamWebsite';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text, Title } = Typography;

const TABLE_NAME = 'wb_lv0007';
const TABLE_PREF_KEY = TABLE_NAME;
const ROW_KEY = 'lv001';
const PRODUCT_LOCKED_MESSAGE = 'Sản phẩm đã bị khóa. Vui lòng mở khóa sản phẩm trước khi thêm hoặc chỉnh sửa chi tiết.';


const DETAIL_ROW_FIELDS = [
  'lv001', 'lv002', 'lv003', 'lv004', 'lv005', 'lv006', 'lv007', 'lv008',
  'lv009', 'lv010', 'lv011', 'lv012', 'lv098', 'lv099', 'lv100',
  'lv002_name', 'product_locked', 'lv007_name',
];

const normalizeDetailRow = (row) => {
  if (!row || typeof row !== 'object' || row.lv001 !== undefined) return row;
  const numericKeys = Object.keys(row).filter((key) => /^\d+$/.test(key));
  if (!numericKeys.length) return row;
  return numericKeys.reduce((mapped, key) => {
    const field = DETAIL_ROW_FIELDS[Number(key)];
    if (field) mapped[field] = row[key];
    return mapped;
  }, {});
};

const parseIfJson = (value, fieldName) => {
  if (typeof value === 'string' && value.trim().startsWith('{') && value.trim().endsWith('}')) {
    try {
      const obj = JSON.parse(value);
      if (obj) {
        const keyMap = {
          'lv001': ['lv001', '0'],
          'lv002': ['lv002', '1'],
          'lv003': ['lv003', '2'],
          'lv004': ['lv004', '3'],
          'lv005': ['lv005', '4'],
          'lv006': ['lv006', '5'],
          'lv007': ['lv007', '6'],
          'lv008': ['lv008', '7'],
          'lv009': ['lv009', '8'],
          'lv010': ['lv010', '9'],
          'lv011': ['lv011', '10'],
          'lv012': ['lv012', '11'],
          'lv098': ['lv098', '13'],
          'lv099': ['lv099', '14'],
          'lv100': ['lv100', '15']
        };
        const keys = keyMap[fieldName] || [fieldName];
        for (const k of keys) {
          if (obj[k] !== undefined && obj[k] !== null) {
            return obj[k];
          }
        }
      }
    } catch (e) {
      // Ignored
    }
  }
  return value;
};

// Strip HTML tags to get plain text summary (used for title/alt)
const stripHtmlToText = (html) => {
  if (!html) return '';
  let text = html
    .replace(/<\/p>/gi, ' ')
    .replace(/<\/div>/gi, ' ')
    .replace(/<li>/gi, '• ')
    .replace(/<\/li>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#\d+;/g, '')
    .replace(/&[a-z]+;/gi, '');
  return text.replace(/\s+/g, ' ').trim();
};

const ChiTietSanPham = ({ embedded = false, productCode = null, productName = null, productRecord = null }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState({});
  const [quickSaving, setQuickSaving] = useState(false);
  const [form] = Form.useForm();
  const isProductLocked = Number(productRecord?.lv014) === 1 || Number(editingRecord?.product_locked) === 1;

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv006: record.lv006 ? dayjs(record.lv006, ['YYYY-MM-DD', 'DD/MM/YYYY', 'YYYY-MM-DD HH:mm:ss']) : null,
      lv010: record.lv010 != null ? Number(record.lv010) : 0,
      lv098: record.lv098 != null ? String(parseIfJson(record.lv098, 'lv098')) : '',
      lv099: record.lv099 != null ? String(parseIfJson(record.lv099, 'lv099')) : '',
      lv100: record.lv100 != null ? String(parseIfJson(record.lv100, 'lv100')) : '',
      lv004: record.lv004 != null ? String(parseIfJson(record.lv004, 'lv004')) : '',
      lv005: record.lv005 != null ? String(parseIfJson(record.lv005, 'lv005')) : '',
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv006: values.lv006 ? dayjs(values.lv006).format('YYYY-MM-DD') : '',
      lv010: values.lv010 != null ? Number(values.lv010) : 0,
      lv098: values.lv098 != null ? String(values.lv098) : '',
      lv099: values.lv099 != null ? String(values.lv099) : '',
      lv100: values.lv100 != null ? String(values.lv100) : '',
      lv004: values.lv004 != null ? String(values.lv004) : '',
      lv005: values.lv005 != null ? String(values.lv005) : '',
    };
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { searchText };
      if (embedded && productCode) {
        params.lv002 = productCode;
      }
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', params);
      if (result?.success === false) throw new Error(result.message);
      let rows = Array.isArray(result) ? result : (result?.data || []);
      rows = rows.map(normalizeDetailRow).filter((row) => row && row[ROW_KEY] !== undefined);
      if (embedded && productCode) {
        rows = rows.filter(row => String(row.lv002) === String(productCode));
      }
      setData(rows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index })));
      setSelectedRowKeys([]);
    } catch (error) {
      console.error(`Không thể tải ${TABLE_NAME}:`, error);
      message.error(error.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [searchText, embedded, productCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    form.resetFields();
  };

  const openCreate = () => {
    if (isProductLocked) {
      message.warning(PRODUCT_LOCKED_MESSAGE);
      return;
    }
    setEditingRecord(null);
    form.resetFields();
    form.setFieldsValue({
      lv002: embedded && productCode ? productCode : undefined,
      lv006: dayjs(),
      lv010: 0,
      lv098: '',
      lv099: '',
      lv100: '',
    });
    setDrawerOpen(true);
  };

  const openEdit = useCallback((record) => {
    if (Number(record?.product_locked) === 1) {
      message.warning(PRODUCT_LOCKED_MESSAGE);
      return;
    }
    setEditingRecord(record);
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
  }, [form]);

  const saveRecord = async (values) => {
    if (isProductLocked) {
      message.warning(PRODUCT_LOCKED_MESSAGE);
      return;
    }
    setSaving(true);
    try {
      const payload = serializeValues(values);
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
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

  const deleteRecords = useCallback(async (keys) => {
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
  }, [loadData]);

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = useCallback(async () => {
    if (isProductLocked) {
      message.warning(PRODUCT_LOCKED_MESSAGE);
      return;
    }
    const finalLv002 = embedded && productCode ? productCode : quickRowData.lv002;
    if (!finalLv002) {
      message.warning('Vui lòng chọn sản phẩm');
      return;
    }
    if (!quickRowData.lv003?.trim()) {
      message.warning('Vui lòng nhập chủ đề');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv006: dayjs().format('YYYY-MM-DD'),
        lv010: 0,
        lv098: '',
        lv099: '',
        lv100: '',
        ...quickRowData,
        lv002: finalLv002,
      });
      const result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData({});
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
  }, [quickRowData, loadData, embedded, productCode, isProductLocked]);

  const renderQuickInput = useCallback((fieldName, label) => {
    const value = quickRowData[fieldName] || '';
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };
    return (
      <Input
        size="small"
        value={value}
        placeholder={label}
        onChange={(event) => updateQuickValue(fieldName, event.target.value)}
        onKeyDown={onEnter}
      />
    );
  }, [quickRowData, submitQuickInsert]);

  const columns = useMemo(() => [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, record, index) => record.isQuickRow
        ? <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} loading={quickSaving} onClick={submitQuickInsert} title="Thêm nhanh" />
        : <div style={{ textAlign: 'center' }}>{index}</div>,
    },
    {
      title: 'Mã tự động',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 140,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Tự sinh</Text>;
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 200,
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <SelectSanPhamWebsite
              size="small"
              value={quickRowData.lv002 || (embedded && productCode ? productCode : undefined)}
              onChange={(val) => updateQuickValue('lv002', val)}
              placeholder="Chọn sản phẩm..."
              style={{ width: '100%' }}
              disabled={embedded}
              onKeyDown={(e) => { if (e.key === 'Enter') submitQuickInsert(); }}
            />
          );
        }
        const name = record.lv002_name;
        if (name) {
          const display = value && String(value) !== String(name) ? `${name} (${value})` : name;
          return <Tooltip title={display}><span>{display}</span></Tooltip>;
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Chủ đề',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 200,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv003', 'Chủ đề');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Thông tin nhanh',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 260,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Nhập trong form</Text>;
        const realValue = parseIfJson(value, 'lv004');
        if (!realValue) return <Text type="secondary">—</Text>;
        const preview = (
          <div
            className="html-cell-preview"
            dangerouslySetInnerHTML={{ __html: realValue }}
            style={{
              maxHeight: 90,
              overflow: 'hidden',
              fontSize: 12,
              lineHeight: '1.5',
              color: '#374151',
              maskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
            }}
          />
        );
        const popoverContent = (
          <div
            dangerouslySetInnerHTML={{ __html: realValue }}
            style={{ maxWidth: 420, maxHeight: 480, overflowY: 'auto', fontSize: 13, lineHeight: '1.7', padding: '4px 2px' }}
          />
        );
        return (
          <Popover content={popoverContent} title="Thông tin nhanh" trigger="hover" placement="right" overlayStyle={{ maxWidth: 460 }}>
            <div style={{ cursor: 'pointer' }}>{preview}</div>
          </Popover>
        );
      },
    },
    {
      title: 'Tab thông tin',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 260,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Nhập trong form</Text>;
        const realValue = parseIfJson(value, 'lv005');
        if (!realValue) return <Text type="secondary">—</Text>;
        const plainSummary = stripHtmlToText(realValue).slice(0, 100);
        const preview = (
          <div
            className="html-cell-preview"
            dangerouslySetInnerHTML={{ __html: realValue }}
            style={{
              maxHeight: 90,
              overflow: 'hidden',
              fontSize: 12,
              lineHeight: '1.5',
              color: '#374151',
              maskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
            }}
          />
        );
        const popoverContent = (
          <div
            dangerouslySetInnerHTML={{ __html: realValue }}
            style={{ maxWidth: 480, maxHeight: 520, overflowY: 'auto', fontSize: 13, lineHeight: '1.7', padding: '4px 2px' }}
          />
        );
        return (
          <Popover content={popoverContent} title="Tab thông tin" trigger="hover" placement="right" overlayStyle={{ maxWidth: 520 }}>
            <div style={{ cursor: 'pointer' }} title={plainSummary}>{preview}</div>
          </Popover>
        );
      },
    },
    {
      title: 'Thành tiền',
      dataIndex: 'lv010',
      key: 'lv010',
      width: 140,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value != null ? <span>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tab thông số kỹ thuật',
      dataIndex: 'lv098',
      key: 'lv098',
      width: 240,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const realValue = parseIfJson(value, 'lv098');
        if (!realValue) return <Text type="secondary">—</Text>;
        const preview = (
          <div
            dangerouslySetInnerHTML={{ __html: realValue }}
            style={{
              maxHeight: 90,
              overflow: 'hidden',
              fontSize: 12,
              lineHeight: '1.5',
              color: '#374151',
              maskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
            }}
          />
        );
        return (
          <Popover
            content={<div dangerouslySetInnerHTML={{ __html: realValue }} style={{ maxWidth: 420, maxHeight: 480, overflowY: 'auto', fontSize: 13, lineHeight: '1.7', padding: '4px 2px' }} />}
            title={<span style={{ color: '#0f766e' }}>Tab thông số kỹ thuật</span>}
            trigger="hover" placement="right"
          >
            <div style={{ cursor: 'pointer' }}>{preview}</div>
          </Popover>
        );
      },
    },
    {
      title: 'Tab tài liệu',
      dataIndex: 'lv099',
      key: 'lv099',
      width: 240,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const realValue = parseIfJson(value, 'lv099');
        if (!realValue) return <Text type="secondary">—</Text>;
        const preview = (
          <div
            dangerouslySetInnerHTML={{ __html: realValue }}
            style={{
              maxHeight: 90,
              overflow: 'hidden',
              fontSize: 12,
              lineHeight: '1.5',
              color: '#374151',
              maskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 60%, transparent 100%)',
            }}
          />
        );
        return (
          <Popover
            content={<div dangerouslySetInnerHTML={{ __html: realValue }} style={{ maxWidth: 420, maxHeight: 480, overflowY: 'auto', fontSize: 13, lineHeight: '1.7', padding: '4px 2px' }} />}
            title={<span style={{ color: '#4f46e5' }}>Tab tài liệu</span>}
            trigger="hover" placement="right"
          >
            <div style={{ cursor: 'pointer' }}>{preview}</div>
          </Popover>
        );
      },
    },
    {
      title: 'Tab video',
      dataIndex: 'lv100',
      key: 'lv100',
      width: 240,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const realValue = parseIfJson(value, 'lv100');
        const text = String(realValue || '').trim();
        if (!text) return <Text type="secondary">—</Text>;
        const isHtml = /<[^>]+>/.test(text);
        return (
          <Popover
            content={
              isHtml
                ? <div dangerouslySetInnerHTML={{ __html: text }} style={{ maxWidth: 420, maxHeight: 480, overflowY: 'auto', fontSize: 13, lineHeight: '1.7', padding: '4px 2px' }} />
                : <div style={{ maxWidth: 360, whiteSpace: 'pre-wrap', lineHeight: '1.7' }}>{text}</div>
            }
            title={<span style={{ color: '#197dd3' }}>Tab video</span>}
            trigger="hover" placement="right"
          >
            <div style={{ cursor: 'pointer', fontSize: 12, lineHeight: '1.5', color: '#374151' }}>
              {text.slice(0, 80)}{text.length > 80 ? '...' : ''}
            </div>
          </Popover>
        );
      },
    },
    {
      title: 'Ngày đăng',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 130,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value ? dayjs(value).format('DD/MM/YYYY') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Mã ngôn ngữ',
      dataIndex: 'lv007',
      key: 'lv007',
      width: 120,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const name = record.lv007_name;
        return name || value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Mã nội dung',
      dataIndex: 'lv011',
      key: 'lv011',
      width: 130,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Điều kiện áp dụng',
      dataIndex: 'lv012',
      key: 'lv012',
      width: 200,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const summary = stripHtmlToText(value);
        return summary || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Mô tả SEO',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 250,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value ? (
          <Tooltip title={<div style={{ whiteSpace: 'pre-line' }}>{value}</div>}>
            <div style={{ whiteSpace: 'pre-line', maxHeight: '100px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {value}
            </div>
          </Tooltip>
        ) : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Từ khóa SEO',
      dataIndex: 'lv009',
      key: 'lv009',
      width: 250,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value ? (
          <Tooltip title={<div style={{ whiteSpace: 'pre-line' }}>{value}</div>}>
            <div style={{ whiteSpace: 'pre-line', maxHeight: '100px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {value}
            </div>
          </Tooltip>
        ) : <Text type="secondary">—</Text>;
      },
    },

  ], [quickSaving, renderQuickInput, submitQuickInsert, embedded, productCode, quickRowData.lv002]);

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData
  });

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={styles.khoContainer} style={embedded ? { padding: 0, minHeight: 'auto', background: 'transparent' } : {}}>
      {!embedded && (
        <>
          <Breadcrumb
            className={styles.pageBreadcrumb}
            items={[{ title: 'Quản lý Website' }, { title: 'Chi tiết sản phẩm' }]}
          />

          <div className={styles.khoHeader}>
          <div className={styles.khoTitle}>
              <Database size={28} />
              <div>
                <Title level={3} className={styles.khoTitleText}>Biên soạn chi tiết sản phẩm</Title>
                <Text type="secondary">Cấu hình thông tin nhanh, tab thông tin, tab kỹ thuật, tab tài liệu, tab video và SEO của sản phẩm.</Text>
              </div>
            </div>
            <Space className={styles.khoActions} wrap>
              <Input
                allowClear
                prefix={<Search size={16} />}
                placeholder="Tìm theo chủ đề..."
                value={searchText}
                onChange={(event) => setSearchText(event.target.value || '')}
                className={styles.khoSearch}
              />
              <Button icon={<ReloadOutlined />} onClick={loadData}>Làm mới</Button>
              <Button type="primary" icon={<Plus size={16} />} onClick={openCreate} disabled={isProductLocked}>Thêm mới</Button>
            </Space>
          </div>
        </>
      )}

      {embedded && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12 }}>
          <Input
            allowClear
            prefix={<Search size={16} />}
            placeholder="Tìm theo chủ đề..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 300 }}
          />
          <Space>
            <Button icon={<ReloadOutlined />} onClick={loadData}>Làm mới</Button>
            <Button type="primary" icon={<Plus size={16} />} onClick={openCreate} disabled={isProductLocked}>Thêm chi tiết</Button>
          </Space>
        </div>
      )}

      {isProductLocked && (
        <Alert
          type="warning"
          showIcon
          icon={<LockOutlined />}
          message="Sản phẩm đang bị khóa"
          description="Bạn chỉ có thể xem chi tiết. Vui lòng mở khóa sản phẩm trước khi thêm hoặc chỉnh sửa nội dung."
          style={{ marginBottom: 12 }}
        />
      )}



      <div className={styles.batchActionBar}>
        <span style={{ fontWeight: 600, color: '#197dd3' }}>Thao tác hàng loạt:</span>
        <Button
          icon={<EditOutlined />}
          disabled={selectedCount !== 1 || Number(data.find((item) => item[ROW_KEY] === selectedRowKeys[0])?.product_locked) === 1}
          onClick={() => openEdit(data.find((item) => item[ROW_KEY] === selectedRowKeys[0]))}
          type="primary"
        >
          Chỉnh sửa
        </Button>
        <Popconfirm
          title={`Xóa ${selectedCount} bản ghi đã chọn?`}
          onConfirm={() => deleteRecords(selectedRowKeys)}
          disabled={!selectedCount}
        >
          <Button danger icon={<Trash2 size={16} />} disabled={!selectedCount}>Xóa đã chọn</Button>
        </Popconfirm>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '16px' }}>
          {selectedCount > 0 && <span style={{ color: '#8c8c8c' }}>Đã chọn <b>{selectedCount}</b> dòng</span>}
          {cmsTableColumns.selector}
        </div>
      </div>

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
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...data]}
          columns={embedded ? cmsTableColumns.displayColumns.filter((col) => col.key !== 'lv002') : cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            fixed: true,
            columnWidth: 42,
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          tableLayout="fixed"
          onRow={(record) => ({
            onDoubleClick: () => {
              if (!record.isQuickRow) openEdit(record);
            },
          })}
          pagination={{
            ...cmsTableColumns.paginationProps,
            showQuickJumper: true,
            showTotal: (total) => `Tổng ${total} bản ghi`,
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={`${editingRecord ? 'Cập nhật chi tiết sản phẩm' : 'Thêm chi tiết sản phẩm'}${embedded && productName ? ` - ${productName}` : ''}`}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 1100}
        placement="right"
        className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <Button size="large" onClick={closeDrawer}>Hủy</Button>
            <Button type="primary" size="large" loading={saving} disabled={isProductLocked} onClick={() => form.submit()}>
              Lưu nội dung
            </Button>
          </div>
        )}
      >
        <Form form={form} layout="vertical" onFinish={saveRecord} className={styles.customForm}>
          <Card bordered className={styles.cardShadow}>
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN LIÊN KẾT VÀ BẢNG GIÁ</Divider>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item
                  name="lv002"
                  label="Mã sản phẩm liên kết"
                  rules={[{ required: true, message: 'Vui lòng chọn sản phẩm' }]}
                >
                  <SelectSanPhamWebsite
                    placeholder="Chọn sản phẩm..."
                    style={{ width: '100%' }}
                    disabled={embedded}
                  />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv003"
                  label="Chủ đề (Tiêu đề phụ)"
                  rules={[{ required: true, message: 'Vui lòng nhập chủ đề' }]}
                >
                  <Input placeholder="Nhập chủ đề..." />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="lv006"
                  label="Ngày đăng"
                >
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="lv007"
                  label="Mã ngôn ngữ"
                >
                  <Input placeholder="Mã ngôn ngữ (vi, en)..." />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="lv011"
                  label="Mã nội dung"
                >
                  <Input placeholder="Mã nội dung..." />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item
                  name="lv010"
                  label="Thành tiền"
                >
                  <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập số tiền..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv012"
                  label="Điều kiện áp dụng"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    placeholder="Nhập điều kiện áp dụng. Có thể dán hoặc biên soạn nội dung HTML..."
                    minHeight="180px"
                    draftId={editingRecord?.lv001 ? `legacy-prod-cond-${editingRecord.lv001}` : 'legacy-prod-cond-new'}
                  />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="center" className={styles.dividerSolid}>MÔ TẢ SEO</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv008"
                  label="Mô tả SEO (Meta Description)"
                >
                  <Input.TextArea rows={3} placeholder="Nhập mô tả SEO..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv009"
                  label="Từ khóa SEO (Meta Keywords)"
                >
                  <Input.TextArea rows={2} placeholder="Nhập từ khóa SEO..." />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="center" className={styles.dividerSolid}>BIÊN SOẠN NỘI DUNG CHI TIẾT</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Thông tin nhanh dưới tên sản phẩm"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    placeholder="Nhập nội dung hiển thị ngay dưới tên sản phẩm. Có thể dùng HTML hoặc văn bản nhiều dòng..."
                    minHeight="180px"
                    draftId={editingRecord?.lv001 ? `legacy-prod-short-${editingRecord.lv001}` : 'legacy-prod-short-new'}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv005"
                  label="Tab thông tin"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    placeholder="Nhập toàn bộ nội dung HTML cho tab Thông tin..."
                    minHeight="320px"
                    draftId={editingRecord?.lv001 ? `legacy-prod-info-${editingRecord.lv001}` : 'legacy-prod-info-new'}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv098"
                  label="Tab thông số kỹ thuật"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    placeholder="Nhập toàn bộ nội dung HTML cho tab Thông số kỹ thuật..."
                    minHeight="280px"
                    draftId={editingRecord?.lv001 ? `legacy-prod-spec-${editingRecord.lv001}` : 'legacy-prod-spec-new'}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv099"
                  label="Tab tài liệu"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    placeholder="Nhập toàn bộ nội dung HTML cho tab Tài liệu..."
                    minHeight="280px"
                    draftId={editingRecord?.lv001 ? `legacy-prod-doc-${editingRecord.lv001}` : 'legacy-prod-doc-new'}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv100"
                  label="Tab video"
                >
                  <Input.TextArea
                    rows={5}
                    placeholder="Nhập URL video YouTube/Vimeo hoặc toàn bộ mã nhúng iframe HTML..."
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

export default ChiTietSanPham;
