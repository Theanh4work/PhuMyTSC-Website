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
  Popconfirm,
  Row,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import SelectSanPhamWebsite from '../../../components/DropDown/SelectSanPhamWebsite';
import styles from '../QuanLyNoiDung/QLWeb.module.css';
import { sameHighlightValue } from '../../../utils/notificationStorage';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0099';
const CHILD_TABLE_NAME = 'wb_lv0006_child';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const isUnanswered = (row) => !row.lv005 || String(row.lv005).trim() === '';

const QuanLyHoiDap = ({ embedded = false, productId, productRecord, initialFilterUnanswered = false }) => {
  const location = useLocation();
  const tableContainerRef = useRef(null);
  const highlightId = new URLSearchParams(location.search).get('highlight');
  const isHighlighted = (record) => [record?.lv001, record?.lv002, record?.key, record?.id, record?.code]
    .some((value) => sameHighlightValue(value, highlightId));
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [unansweredOnly, setUnansweredOnly] = useState(initialFilterUnanswered);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState(() => embedded && productId ? { lv003: productId } : {});
  const [quickSaving, setQuickSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setQuickRowData(embedded && productId ? { lv003: productId } : {});
  }, [productId, embedded]);
  const productName = productRecord?.lv005 || productRecord?.lv002 || productId || '';

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = embedded
        ? await lv_LoadDataAPI(CHILD_TABLE_NAME, 'loadProductQuestions', { productId, searchText })
        : await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText });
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
  }, [embedded, productId, searchText]);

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
    form.setFieldsValue({ lv003: productId || undefined });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    form.setFieldsValue({ ...record });
    setDrawerOpen(true);
  };

  const saveRecord = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values, lv003: embedded ? productId : values.lv003 };
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
      const action = editingRecord ? (embedded ? 'updateProductQuestion' : 'updateWebsiteRecord') : (embedded ? 'createProductQuestion' : 'createWebsiteRecord');
      const result = await lv_LoadDataAPI(embedded ? CHILD_TABLE_NAME : TABLE_NAME, action, payload);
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

  const deleteRecords = async (keys) => {
    try {
      const result = await lv_LoadDataAPI(embedded ? CHILD_TABLE_NAME : TABLE_NAME, embedded ? 'deleteProductQuestion' : 'deleteWebsiteRecord', { ids: keys, productId });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể xóa dữ liệu');
      }
      message.success(`Đã xóa ${keys.length} bản ghi`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa dữ liệu');
    }
  };

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv004?.trim()) {
      message.warning('Vui lòng nhập câu hỏi');
      return;
    }
    setQuickSaving(true);
    try {
      const result = await lv_LoadDataAPI(embedded ? CHILD_TABLE_NAME : TABLE_NAME, embedded ? 'createProductQuestion' : 'createWebsiteRecord', { ...quickRowData, lv003: embedded ? productId : quickRowData.lv003 });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData(embedded && productId ? { lv003: productId } : {});
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
  };

  const columns = [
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
      width: 120,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Tự sinh</Text>;
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Mã câu hỏi',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 140,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) {
          const onEnter = (e) => { if (e.key === 'Enter') submitQuickInsert(); };
          return (
            <Input
              size="small"
              value={quickRowData.lv002 || ''}
              placeholder="Mã câu hỏi..."
              onChange={(e) => updateQuickValue('lv002', e.target.value)}
              onKeyDown={onEnter}
            />
          );
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Sản phẩm liên kết',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <SelectSanPhamWebsite
              size="small"
              style={{ width: '100%' }}
              value={quickRowData.lv003 || undefined}
              onChange={(val) => updateQuickValue('lv003', val)}
              placeholder="Chọn sản phẩm..."
              disabled={embedded}
            />
          );
        }
        const name = record.lv003_name;
        if (name) {
          const display = value && String(value) !== String(name) ? `${name} (${value})` : name;
          return <Tooltip title={display}><span>{display}</span></Tooltip>;
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Câu hỏi',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 300,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) {
          const onEnter = (e) => { if (e.key === 'Enter') submitQuickInsert(); };
          return (
            <Input
              size="small"
              value={quickRowData.lv004 || ''}
              placeholder="Nhập câu hỏi..."
              onChange={(e) => updateQuickValue('lv004', e.target.value)}
              onKeyDown={onEnter}
            />
          );
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Câu trả lời',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 350,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) {
          const onEnter = (e) => { if (e.key === 'Enter') submitQuickInsert(); };
          return (
            <Input
              size="small"
              value={quickRowData.lv005 || ''}
              placeholder="Nhập câu trả lời..."
              onChange={(e) => updateQuickValue('lv005', e.target.value)}
              onKeyDown={onEnter}
            />
          );
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData,
  });

  const selectedCount = selectedRowKeys.length;
  const highlightedIndex = highlightId
    ? data.findIndex((record) => isHighlighted(record))
    : -1;
  const highlightedPage = highlightedIndex >= 0
    ? Math.floor(highlightedIndex / Number(cmsTableColumns.paginationProps.pageSize || 20)) + 1
    : undefined;

  useEffect(() => {
    if (!highlightId || loading) return undefined;
    const timer = window.setTimeout(() => {
      tableContainerRef.current?.querySelectorAll('.ant-table-row.notification-highlight-row').forEach((row) => {
        row.classList.remove('notification-highlight-row');
      });
      const targetRow = Array.from(tableContainerRef.current?.querySelectorAll('.ant-table-row[data-row-key]') || [])
        .find((row) => sameHighlightValue(row.getAttribute('data-row-key'), highlightId));
      if (targetRow) {
        targetRow.classList.add('notification-highlight-row');
        targetRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [data, highlightId, loading, cmsTableColumns.paginationProps.pageSize]);

  return (
    <div ref={tableContainerRef} className={embedded ? undefined : styles.khoContainer}>
      {!embedded && (
        <Breadcrumb
          className={styles.pageBreadcrumb}
          items={[{ title: 'Quản lý Website' }, { title: 'Quản lý hỏi đáp' }]}
        />
      )}

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>{embedded ? `Hỏi đáp: ${productName}` : 'Quản lý hỏi đáp'}</span>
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

      <Card className={styles.mainCard} title={embedded ? 'Câu hỏi: ' + productName : undefined}>
        <div className={styles.filterSection} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm theo câu hỏi, trả lời..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
          {unansweredOnly && (
            <Tag color="orange" closable onClose={() => setUnansweredOnly(false)}>
              Đang lọc: Câu hỏi chưa phản hồi
            </Tag>
          )}
        </div>
        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...(unansweredOnly ? data.filter(isUnanswered) : data)]}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowClassName={(record) => highlightId && isHighlighted(record) ? 'notification-highlight-row' : ''}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          onRow={(record) => ({
            className: highlightId && isHighlighted(record) ? 'notification-highlight-row' : undefined,
            onDoubleClick: () => {
              if (!record.isQuickRow) openEdit(record);
            },
          })}
          pagination={{
            ...cmsTableColumns.paginationProps,
            ...(highlightedPage ? { current: highlightedPage } : {}),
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
            title={editingRecord ? 'Cập nhật hỏi đáp' : 'Thêm hỏi đáp'}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 760}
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
        <Form form={form} layout="vertical" onFinish={saveRecord} className={styles.customForm}>
          <Card bordered className={styles.cardShadow}>
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHI TIẾT</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Mã câu hỏi"
                >
                  <Input placeholder="Nhập Mã câu hỏi (ví dụ: QA_PD_PC)..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Sản phẩm liên kết"
                >
                  <SelectSanPhamWebsite placeholder="Chọn sản phẩm liên kết..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Câu hỏi"
                  rules={[{ required: true, message: 'Vui lòng nhập câu hỏi' }]}
                >
                  <Input.TextArea rows={3} placeholder="Nhập câu hỏi..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv005"
                  label="Câu trả lời"
                >
                  <Input.TextArea rows={5} placeholder="Nhập câu trả lời chi tiết..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyHoiDap;
