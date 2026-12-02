import {
  DeleteOutlined,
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
  InputNumber,
  message,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Table,
  Tooltip,
  Typography,
} from 'antd';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import SelectSanPhamWebsite from '../../../components/DropDown/SelectSanPhamWebsite';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text, Title } = Typography;

const TABLE_NAME = 'wb_lv0301';
const CHILD_TABLE_NAME = 'wb_lv0006_child';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const QuanLyGiaChiNhanh = ({ embedded = false, productId, productRecord }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState(() => embedded && productId ? { lv002: productId } : {});
  const [quickSaving, setQuickSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setQuickRowData(embedded && productId ? { lv002: productId } : {});
  }, [productId, embedded]);
  const productName = productRecord?.lv005 || productRecord?.lv002 || productId || '';

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv003: record.lv003 != null ? Number(record.lv003) : 0,
      lv004: record.lv004 != null ? Number(record.lv004) : 0,
      lv005: record.lv005 != null ? Number(record.lv005) : 0,
      lv006: record.lv006 != null ? Number(record.lv006) : 0,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv003: values.lv003 != null ? Number(values.lv003) : 0,
      lv004: values.lv004 != null ? Number(values.lv004) : 0,
      lv005: values.lv005 != null ? Number(values.lv005) : 0,
      lv006: values.lv006 != null ? Number(values.lv006) : 0,
    };
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = embedded
        ? await lv_LoadDataAPI(CHILD_TABLE_NAME, 'loadProductBranchPrices', { productId, searchText })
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
    form.setFieldsValue({ lv002: productId || undefined, lv003: 1, lv004: 9999, lv005: 0, lv006: 0 });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
  };

  const saveRecord = async (values) => {
    setSaving(true);
    try {
      const payload = serializeValues({ ...values, lv002: embedded ? productId : values.lv002 });
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
      const action = editingRecord ? (embedded ? 'updateProductBranchPrice' : 'updateWebsiteRecord') : (embedded ? 'createProductBranchPrice' : 'createWebsiteRecord');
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
      const result = await lv_LoadDataAPI(embedded ? CHILD_TABLE_NAME : TABLE_NAME, embedded ? 'deleteProductBranchPrice' : 'deleteWebsiteRecord', { ids: keys, productId });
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
    if (!quickRowData.lv001?.trim()) {
      message.warning('Vui lòng nhập mã');
      return;
    }
    if (!embedded && !quickRowData.lv002) {
      message.warning('Vui lòng chọn sản phẩm');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv003: 1,
        lv004: 9999,
        lv005: 0,
        lv006: 0,
        ...quickRowData,
        lv002: embedded ? productId : quickRowData.lv002,
      });
      const result = await lv_LoadDataAPI(embedded ? CHILD_TABLE_NAME : TABLE_NAME, embedded ? 'createProductBranchPrice' : 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData(embedded && productId ? { lv002: productId } : {});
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

  const renderQuickInputNumber = (fieldName, label, min = 0, hasFormatter = false) => {
    const value = quickRowData[fieldName] !== undefined ? quickRowData[fieldName] : undefined;
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };
    const formatProps = hasFormatter
      ? {
          formatter: (val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','),
          parser: (val) => val.replace(/\$\s?|(,*)/g, ''),
        }
      : {};

    return (
      <InputNumber
        size="small"
        value={value}
        placeholder={label}
        onChange={(val) => updateQuickValue(fieldName, val)}
        onKeyDown={onEnter}
        style={{ width: '100%' }}
        min={min}
        {...formatProps}
      />
    );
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
      title: 'Mã',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 150,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv001', 'Mã');
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 270,
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <SelectSanPhamWebsite
              size="small"
              value={quickRowData.lv002 || undefined}
              onChange={(val) => updateQuickValue('lv002', val)}
              placeholder="Chọn sản phẩm..."
              style={{ width: '100%' }}
              disabled={embedded}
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
      title: 'Số lượng tối thiểu',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 150,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInputNumber('lv003', 'Tối thiểu');
        return value != null ? Number(value).toLocaleString('vi-VN') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Số lượng tối đa',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 150,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInputNumber('lv004', 'Tối đa');
        return value != null ? Number(value).toLocaleString('vi-VN') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Giá bán',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 160,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInputNumber('lv005', 'Giá bán', 0, true);
        return value != null ? <span style={{ fontWeight: 600, color: '#2e7d32' }}>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Khuyến mãi',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 140,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInputNumber('lv006', 'KM', 0, true);
        return value != null ? <span>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>;
      },
    },
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData
  });


  const selectedCount = selectedRowKeys.length;

  return (
    <div className={embedded ? undefined : styles.khoContainer}>
      {/* 1. COMPACT TOOLBAR */}
      <div className={styles.compactToolbar}>
        {/* Tiêu đề & Icon */}
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Quản lý giá theo chi nhánh</span>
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
          icon={<EditOutlined style={{ fontSize: 12 }} />}
          disabled={selectedCount !== 1}
          onClick={() => openEdit(data.find((item) => item[ROW_KEY] === selectedRowKeys[0]))}
          type="primary"
        >
          Sửa
        </Button>

        <Popconfirm
          title={`Xóa ${selectedCount} bản ghi đã chọn?`}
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
            onClick={loadData}
          >
            Làm mới
          </Button>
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
      <Card className={styles.mainCard} title={embedded ? 'Giá theo chi nhánh: ' + productName : undefined}>
        <div className={styles.filterSection}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm theo mã, tên sản phẩm..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
        </div>
        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...data]}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
          bordered
          size="small"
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
            title={editingRecord ? 'Cập nhật bảng giá' : 'Thêm bảng giá'}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 600}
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
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHI TIẾT BẢNG GIÁ</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv001"
                  label="Mã giá"
                  rules={[{ required: true, message: 'Vui lòng nhập mã' }]}
                >
                  <Input placeholder="Nhập mã..." disabled={!!editingRecord} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Mã sản phẩm"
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
                  label="Số lượng tối thiểu"
                >
                  <InputNumber style={{ width: '100%' }} min={0} placeholder="Nhập số lượng tối thiểu..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv004"
                  label="Số lượng tối đa"
                >
                  <InputNumber style={{ width: '100%' }} min={0} placeholder="Nhập số lượng tối đa..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv005"
                  label="Giá một sản phẩm"
                >
                  <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập giá bán..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv006"
                  label="Khuyến mãi (Giảm giá)"
                >
                  <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập giá khuyến mãi..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyGiaChiNhanh;
