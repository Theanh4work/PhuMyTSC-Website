import {
  EditOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Drawer,
  Form,
  Input,
  message,
  Popconfirm,
  Row,
  Switch,
  Table,
  Typography,
} from 'antd';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0302';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const QuanLyCauHinh = () => {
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

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv003: Number(record.lv003) === 1,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv003: values.lv003 ? 1 : 0,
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
    form.setFieldsValue({ lv003: true });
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

  const handleToggleActive = async (record, checked) => {
    try {
      const payload = {
        ...record,
        lv003: checked ? 1 : 0,
      };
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

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv002?.trim()) {
      message.warning('Vui lòng nhập tên module');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({ lv003: true, ...quickRowData });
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
      title: 'ID',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 160,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv001', 'ID');
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Tên module',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 250,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv002', 'Tên module');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Bật/Tắt',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 120,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Checkbox checked disabled />;
        return (
          <Checkbox
            checked={Number(value) === 1}
            onChange={(e) => handleToggleActive(record, e.target.checked)}
          />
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
  });

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Quản lý cấu hình' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Quản lý cấu hình</span>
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
            placeholder="Tìm theo ID, tên..."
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
            title={editingRecord ? 'Cập nhật cấu hình' : 'Thêm cấu hình'}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 500}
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
                  name="lv001"
                  label="ID cấu hình"
                >
                  <Input placeholder="Nhập ID cấu hình..." disabled={!!editingRecord} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Tên module"
                  rules={[{ required: true, message: 'Vui lòng nhập tên module' }]}
                >
                  <Input placeholder="Nhập tên module..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Bật/Tắt module"
                  valuePropName="checked"
                >
                  <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyCauHinh;
