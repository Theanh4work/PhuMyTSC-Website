import {
  EditOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  Divider,
  Drawer,
  Form,
  Input,
  message,
  Modal,
  Popconfirm,
  Popover,
  Row,
  Space,
  Table,
  Tooltip,
  Typography,
} from 'antd';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import LegacyHtmlEditor, { centerAlignedMediaInHtml, compressInlineImagesInHtml, findInlineImages } from '../../../components/LegacyHtmlEditor/LegacyHtmlEditor';
import SelectNgonNguWebsite from '../../../components/DropDown/SelectNgonNguWebsite';
import SelectTinTucWebsite from '../../../components/DropDown/SelectTinTucWebsite';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0013';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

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
          'lv009': ['lv009', '8']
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

const ChiTietTinTuc = ({ parentId, parentRecord, onCloseDrawer }) => {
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
  const [payloadTooLarge, setPayloadTooLarge] = useState(null);
  const [form] = Form.useForm();
  const shortEditorRef = useRef(null);
  const detailEditorRef = useRef(null);

  const filteredData = useMemo(() => {
    if (!parentId) return data;
    return data.filter((item) => String(item.lv002) === String(parentId));
  }, [data, parentId]);

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv006: record.lv006 != null ? String(parseIfJson(record.lv006, 'lv006')) : '',
      lv004: record.lv004 != null ? String(parseIfJson(record.lv004, 'lv004')) : '',
      lv005: record.lv005 != null ? String(parseIfJson(record.lv005, 'lv005')) : '',
      lv008: record.lv008 != null ? String(parseIfJson(record.lv008, 'lv008')) : '',
      lv009: record.lv009 != null ? String(parseIfJson(record.lv009, 'lv009')) : '',
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv006: values.lv006 != null ? String(values.lv006) : '',
      lv004: values.lv004 != null ? String(values.lv004) : '',
      lv005: values.lv005 != null ? String(values.lv005) : '',
      lv008: values.lv008 != null ? String(values.lv008) : '',
      lv009: values.lv009 != null ? String(values.lv009) : '',
    };
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || []);
      setData(rows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index })));
      setSelectedRowKeys([]);
    } catch (error) {
      console.error(`Không thể tải ${TABLE_NAME}:`, error);
      message.error(error.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [searchText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    form.resetFields();
  };

  const openCreate = () => {
    setEditingRecord(null);
    form.resetFields();
    form.setFieldsValue({
      lv006: 'vi',
      ...(parentId ? { lv002: parentId } : {})
    });
    setDrawerOpen(true);
  };

  const openEdit = useCallback((record) => {
    setEditingRecord(record);
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
  }, [form]);

  const saveRecord = async (values) => {
    setSaving(true);
    const payload = serializeValues(values);
    try {
      payload.lv004 = await compressInlineImagesInHtml(centerAlignedMediaInHtml(payload.lv004));
      payload.lv005 = await compressInlineImagesInHtml(centerAlignedMediaInHtml(payload.lv005));
      form.setFieldsValue({ lv004: payload.lv004, lv005: payload.lv005 });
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
      if (error.response?.status === 413) {
        const images = [
          ...findInlineImages(String(payload.lv004 || '')).map((image) => ({
            ...image,
            field: 'lv004',
            fieldLabel: 'Nội dung ngắn',
          })),
          ...findInlineImages(String(payload.lv005 || '')).map((image) => ({
            ...image,
            field: 'lv005',
            fieldLabel: 'Nội dung chi tiết',
          })),
        ].sort((first, second) => second.size - first.size);
        setPayloadTooLarge({ images });
        return;
      }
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
    const parentVal = parentId || quickRowData.lv002;
    if (!parentVal) {
      message.warning('Vui lòng chọn tin tức');
      return;
    }
    if (!quickRowData.lv003?.trim()) {
      message.warning('Vui lòng nhập chủ đề');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv006: quickRowData.lv006 || 'vi',
        ...quickRowData,
        lv002: parentVal,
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
  }, [quickRowData, loadData, parentId]);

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
      title: 'Tin tức',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 200,
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <SelectTinTucWebsite
              size="small"
              value={parentId || quickRowData.lv002 || undefined}
              onChange={(val) => updateQuickValue('lv002', val)}
              placeholder="Chọn tin tức..."
              style={{ width: '100%' }}
              disabled={!!parentId}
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
      title: 'Nội dung ngắn',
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
          <Popover content={popoverContent} title="Nội dung ngắn" trigger="hover" placement="right" overlayStyle={{ maxWidth: 460 }}>
            <div style={{ cursor: 'pointer' }}>{preview}</div>
          </Popover>
        );
      },
    },
    {
      title: 'Nội dung chi tiết',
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
          <Popover content={popoverContent} title="Nội dung chi tiết" trigger="hover" placement="right" overlayStyle={{ maxWidth: 520 }}>
            <div style={{ cursor: 'pointer' }} title={plainSummary}>{preview}</div>
          </Popover>
        );
      },
    },
    {
      title: 'Mã ngôn ngữ',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 120,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const realValue = parseIfJson(value, 'lv006');
        const name = record.lv006_name;
        return name || realValue || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Mô tả SEO',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 250,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        const realValue = parseIfJson(value, 'lv008');
        return realValue ? (
          <Tooltip title={<div style={{ whiteSpace: 'pre-line' }}>{realValue}</div>}>
            <div style={{ whiteSpace: 'pre-line', maxHeight: '100px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {realValue}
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
        const realValue = parseIfJson(value, 'lv009');
        return realValue ? (
          <Tooltip title={<div style={{ whiteSpace: 'pre-line' }}>{realValue}</div>}>
            <div style={{ whiteSpace: 'pre-line', maxHeight: '100px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {realValue}
            </div>
          </Tooltip>
        ) : <Text type="secondary">—</Text>;
      },
    },

  ], [quickSaving, deleteRecords, openEdit, renderQuickInput, submitQuickInsert, quickRowData, parentId]);

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData,
  });

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={styles.khoContainer}>
      {!parentId && (
        <Breadcrumb
          className={styles.pageBreadcrumb}
          items={[{ title: 'Quản lý Website' }, { title: 'Chi tiết tin tức' }]}
        />
      )}

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>{parentId ? `Chi tiết: ${parentRecord?.lv003 || parentId}` : 'Biên soạn chi tiết tin tức'}</span>
        </div>
        <div className={styles.toolbarDivider} />
        <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
          Thao tác:
        </span>
        <Button
          type="primary"
          size="small"
          icon={<Plus size={13} />}
          onClick={openCreate}
        >
          Thêm mới
        </Button>

        <Button
          size="small"
          icon={<EditOutlined style={{ fontSize: 12 }} />}
          disabled={selectedCount !== 1}
          onClick={() => openEdit(data.find((item) => item[ROW_KEY] === selectedRowKeys[0]))}
        >
          Sửa
        </Button>

        <Popconfirm
          title={`Xóa ${selectedCount} bản ghi đã chọn?`}
          onConfirm={() => deleteRecords(selectedRowKeys)}
          disabled={!selectedCount}
          okText="Đồng ý"
          cancelText="Hủy"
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

        <Button
          size="small"
          icon={<ReloadOutlined style={{ fontSize: 12 }} />}
          onClick={() => { loadData(); message.success('Đã làm mới dữ liệu'); }}
        >
          Làm mới
        </Button>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {selectedCount > 0 && (
            <span style={{ fontSize: 12, color: '#8c8c8c' }}>
              Đã chọn <b>{selectedCount}</b> dòng
            </span>
          )}
          {cmsTableColumns.selector}
        </div>
      </div>

      <Card className={styles.mainCard}>
        <div className={styles.filterSection}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm theo chủ đề..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
        </div>
        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...filteredData]}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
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
            showTotal: (total) => `Tổng ${total} bản ghi`,
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={editingRecord ? 'Cập nhật nội dung bản tin' : 'Thêm nội dung bản tin'}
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
            <Button type="primary" size="large" loading={saving} onClick={() => form.submit()}>
              Lưu nội dung
            </Button>
          </div>
        )}
      >
        <Form form={form} layout="vertical" onFinish={saveRecord} className={styles.customForm}>
          <Card bordered className={styles.cardShadow}>
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN LIÊN KẾT</Divider>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item
                  name="lv002"
                  label="Mã tin tức liên kết"
                  rules={[{ required: true, message: 'Vui lòng chọn tin tức' }]}
                >
                  <SelectTinTucWebsite
                    placeholder="Chọn tin tức..."
                    style={{ width: '100%' }}
                    disabled={!!parentId}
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
              <Col span={12}>
                <Form.Item
                  name="lv006"
                  label="Ngôn ngữ"
                  rules={[{ required: true, message: 'Vui lòng chọn ngôn ngữ' }]}
                >
                  <SelectNgonNguWebsite placeholder="Chọn ngôn ngữ..." />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation="center" className={styles.dividerSolid}>CẤU HÌNH SEO</Divider>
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

            <Divider orientation="center" className={styles.dividerSolid}>BIÊN SOẠN NỘI DUNG</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Nội dung ngắn"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    ref={shortEditorRef}
                    placeholder="Mô tả tóm tắt tin tức bằng HTML..."
                    minHeight="180px"
                    draftId={editingRecord?.lv001 ? `legacy-news-short-${editingRecord.lv001}` : 'legacy-news-short-new'}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv005"
                  label="Nội dung chi tiết"
                  valuePropName="value"
                >
                  <LegacyHtmlEditor
                    ref={detailEditorRef}
                    placeholder="Viết nội dung giới thiệu tin tức chi tiết bằng HTML..."
                    minHeight="320px"
                    draftId={editingRecord?.lv001 ? `legacy-news-detail-${editingRecord.lv001}` : 'legacy-news-detail-new'}
                  />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
      <Modal
        open={!!payloadTooLarge}
        title="Không thể lưu: dữ liệu gửi lên quá lớn (413)"
        onCancel={() => setPayloadTooLarge(null)}
        footer={null}
        width={560}
        destroyOnClose
      >
        <p>
          Lỗi 413 áp dụng cho tổng request. Các ảnh nhúng được liệt kê theo dung lượng giảm dần; bấm vào ảnh để xem vị trí và làm nổi bật ảnh trong nội dung.
        </p>
        {payloadTooLarge?.images?.length ? (
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            {payloadTooLarge.images.map((image) => (
              <Button
                key={`${image.field}-${image.index}-${image.size}`}
                type="link"
                block
                style={{ textAlign: 'left', paddingInline: 8 }}
                onClick={() => {
                  const editorRef = image.field === 'lv004' ? shortEditorRef : detailEditorRef;
                  setPayloadTooLarge(null);
                  editorRef.current?.focusImage(image.index);
                }}
              >
                {image.fieldLabel} · Ảnh {image.index + 1} · {(image.size / (1024 * 1024)).toFixed(2)} MB
              </Button>
            ))}
          </Space>
        ) : (
          <p>Không tìm thấy ảnh nhúng dạng Base64 trong hai ô nội dung. Request có thể vượt giới hạn do phần dữ liệu khác hoặc bị giới hạn tại proxy/máy chủ.</p>
        )}
      </Modal>
    </div>
  );
};

export default ChiTietTinTuc;
