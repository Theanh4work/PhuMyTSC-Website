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
  InputNumber,
  message,
  Popconfirm,
  Row,
  Table,
  Typography,
} from 'antd';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import QuanLyMenuCap2 from './QuanLyMenuCap2';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0008';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const QuanLyMenu = () => {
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

  const [menuCap2DrawerOpen, setMenuCap2DrawerOpen] = useState(false);
  const [selectedMenuCap1, setSelectedMenuCap1] = useState(null);

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv005: record.lv005 != null ? Number(record.lv005) : 0,
      lv006: record.lv006 != null ? Number(record.lv006) : 0,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv005: values.lv005 != null ? Number(values.lv005) : 0,
      lv006: values.lv006 != null ? Number(values.lv006) : 0,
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
    form.setFieldsValue({ lv005: 0, lv006: 0 });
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

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv002?.trim()) {
      message.warning('Vui lòng nhập tên tiếng Việt');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv005: 0,
        lv006: 0,
        ...quickRowData,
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

  const renderQuickInputNumber = (fieldName, label) => {
    const value = quickRowData[fieldName] != null ? quickRowData[fieldName] : '';
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };
    return (
      <InputNumber
        size="small"
        style={{ width: '100%' }}
        value={value}
        placeholder={label}
        onChange={(val) => updateQuickValue(fieldName, val)}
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
      title: 'Mã menu',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 150,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Tự động</Text>;
        return (
          <a
            style={{ color: '#197dd3', fontWeight: 'bold' }}
            onClick={(e) => {
              e.preventDefault();
              setSelectedMenuCap1(record);
              setMenuCap2DrawerOpen(true);
            }}
          >
            {value}
          </a>
        );
      },
    },
    {
      title: 'Tên tiếng Việt',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv002', 'Tên VN');
        return value ? (
          <a
            style={{ color: '#197dd3', fontWeight: 500 }}
            onClick={(e) => {
              e.preventDefault();
              setSelectedMenuCap1(record);
              setMenuCap2DrawerOpen(true);
            }}
          >
            {value}
          </a>
        ) : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tên tiếng Anh',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv003', 'Tên EN');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Action/Link',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 200,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv004', 'Action/Link');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Thứ tự',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 90,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInputNumber('lv005', 'Thứ tự');
        return value != null ? <b>{value}</b> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Vị trí hiển thị',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 120,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInputNumber('lv006', 'Vị trí');
        return value != null ? <b>{value}</b> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Email',
      dataIndex: 'lv007',
      key: 'lv007',
      width: 180,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv007', 'Email');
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

  return (
    <div className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Quản lý menu' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Quản lý menu cấp 1</span>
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
            placeholder="Tìm theo mã, tên..."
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
            title={editingRecord ? 'Cập nhật menu' : 'Thêm menu'}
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
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHI TIẾT</Divider>
            <Row gutter={24}>
              {editingRecord ? (
                <Col span={24}>
                  <Form.Item label="Mã menu">
                    <Input value={editingRecord[ROW_KEY]} disabled />
                  </Form.Item>
                </Col>
              ) : (
                <Col span={24}>
                  <Text type="secondary">Mã menu được hệ thống tự động tạo.</Text>
                </Col>
              )}
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Tên tiếng Việt"
                  rules={[{ required: true, message: 'Vui lòng nhập tên tiếng Việt' }]}
                >
                  <Input placeholder="Nhập tên tiếng Việt..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Tên tiếng Anh"
                >
                  <Input placeholder="Nhập tên tiếng Anh..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Action/Link liên kết"
                >
                  <Input placeholder="Nhập action hoặc URL, VD: /lien-he" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv005"
                  label="Thứ tự"
                >
                  <InputNumber style={{ width: '100%' }} placeholder="Thứ tự hiển thị..." min={0} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv006"
                  label="Vị trí hiển thị"
                >
                  <InputNumber style={{ width: '100%' }} placeholder="Vị trí hiển thị..." min={0} precision={0} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv007"
                  label="Email liên kết"
                >
                  <Input placeholder="Nhập email..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>

      {/* Drawer nested for Menu Level 2 */}
      <Drawer
        title={null}
        open={menuCap2DrawerOpen}
        onClose={() => setMenuCap2DrawerOpen(false)}
        width="60%"
        placement="right"
        destroyOnClose
        className={styles.khoDrawer}
      >
        <QuanLyMenuCap2
          parentId={selectedMenuCap1?.lv001}
          parentRecord={selectedMenuCap1}
          onCloseDrawer={() => setMenuCap2DrawerOpen(false)}
        />
      </Drawer>
    </div>
  );
};

export default QuanLyMenu;
