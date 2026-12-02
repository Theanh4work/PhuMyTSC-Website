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
  Tooltip,
  Typography,
} from 'antd';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import SelectQuanLyMenuWebsite from '../../../components/DropDown/SelectQuanLyMenuWebsite';
import QuanLyMenuCap3 from './QuanLyMenuCap3';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0009';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const QuanLyMenuCap2 = ({ parentId, parentRecord, onCloseDrawer }) => {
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

  const [menuCap3DrawerOpen, setMenuCap3DrawerOpen] = useState(false);
  const [selectedMenuCap2, setSelectedMenuCap2] = useState(null);

  const filteredData = useMemo(() => {
    if (!parentId) return data;
    return data.filter((item) => String(item.lv002) === String(parentId));
  }, [data, parentId]);

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv006: record.lv006 != null ? Number(record.lv006) : 0,
      lv011: Number(record.lv011) === 1,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv006: values.lv006 != null ? Number(values.lv006) : 0,
      lv011: values.lv011 ? 1 : 0,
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
    form.setFieldsValue({ lv006: 0, lv011: true, ...(parentId ? { lv002: parentId } : {}) });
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
    const parentVal = parentId || quickRowData.lv002;
    if (!parentVal) {
      message.warning('Vui lòng chọn menu cha');
      return;
    }
    if (!quickRowData.lv003?.trim()) {
      message.warning('Vui lòng nhập tên tiếng Việt');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv006: 0,
        lv011: true,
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
              setSelectedMenuCap2(record);
              setMenuCap3DrawerOpen(true);
            }}
          >
            {value}
          </a>
        );
      },
    },
    {
      title: 'Menu cha',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 200,
      render: (value, record) => {
        if (record.isQuickRow) return (
          <SelectQuanLyMenuWebsite
            size="small"
            value={parentId || quickRowData.lv002 || undefined}
            onChange={(val) => updateQuickValue('lv002', val)}
            placeholder="Chọn menu cha"
            style={{ width: '100%' }}
            disabled={!!parentId}
          />
        );
        const name = record.lv002_name;
        if (name) {
          const display = value && String(value) !== String(name) ? `${name} (${value})` : name;
          return <Tooltip title={display}><span>{display}</span></Tooltip>;
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tên tiếng Việt',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv003', 'Tên VN');
        return value ? (
          <a
            style={{ color: '#197dd3', fontWeight: 500 }}
            onClick={(e) => {
              e.preventDefault();
              setSelectedMenuCap2(record);
              setMenuCap3DrawerOpen(true);
            }}
          >
            {value}
          </a>
        ) : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Tên tiếng Anh',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv004', 'Tên EN');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Action/Link',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 180,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv005', 'Action/Link');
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
      {!parentId && (
        <Breadcrumb
          className={styles.pageBreadcrumb}
          items={[{ title: 'Quản lý Website' }, { title: 'Quản lý menu cấp 2' }]}
        />
      )}

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>{parentId ? `Menu cấp 2: ${parentRecord?.lv002 || parentId}` : 'Quản lý menu cấp 2'}</span>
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
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...filteredData]}
          columns={parentId ? cmsTableColumns.displayColumns.filter((col) => col.key !== 'lv002') : cmsTableColumns.displayColumns}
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
            title={editingRecord ? 'Cập nhật menu cấp 2' : 'Thêm menu cấp 2'}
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
                  <Form.Item label="Mã menu cấp 2">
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
                  label="Menu cha (Mã menu cấp 1)"
                  rules={[{ required: true, message: 'Vui lòng chọn menu cha' }]}
                >
                  <SelectQuanLyMenuWebsite
                    placeholder="Chọn menu cha..."
                    style={{ width: '100%' }}
                    disabled={!!parentId}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Tên tiếng Việt"
                  rules={[{ required: true, message: 'Vui lòng nhập tên tiếng Việt' }]}
                >
                  <Input placeholder="Nhập tên tiếng Việt..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Tên tiếng Anh"
                >
                  <Input placeholder="Nhập tên tiếng Anh..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv005"
                  label="Action/Link liên kết"
                >
                  <Input placeholder="Nhập action hoặc URL..." />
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
              <Col span={12}>
                <Form.Item
                  name="lv007"
                  label="Email"
                >
                  <Input placeholder="Nhập email..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>

      {/* Drawer nested for Menu Level 3 */}
      <Drawer
        title={null}
        open={menuCap3DrawerOpen}
        onClose={() => setMenuCap3DrawerOpen(false)}
        width="60%"
        placement="right"
        destroyOnClose
        className={styles.khoDrawer}
      >
        <QuanLyMenuCap3
          parentId={selectedMenuCap2?.lv001}
          parentRecord={selectedMenuCap2}
          onCloseDrawer={() => setMenuCap3DrawerOpen(false)}
        />
      </Drawer>
    </div>
  );
};

export default QuanLyMenuCap2;
