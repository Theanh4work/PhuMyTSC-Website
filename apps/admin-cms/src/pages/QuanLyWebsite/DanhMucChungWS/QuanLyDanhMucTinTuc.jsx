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
  InputNumber,
  message,
  Popconfirm,
  Row,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Database, Plus, Search, Tags, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0003';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const QuanLyDanhMucTinTuc = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [form] = Form.useForm();

  const normalizeRecord = (record) => ({
    ...record,
    lv001: record.lv001 != null ? Number(record.lv001) : undefined,
    lv003: Number(record.lv003) === 1,
  });

  const serializeValues = (values) => ({
    ...values,
    lv001: values.lv001 != null ? String(values.lv001).trim() : '',
    lv002: String(values.lv002 || '').trim(),
    lv003: values.lv003 ? 1 : 0,
    lv004: String(values.lv004 || '').trim(),
  });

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

  const openCreate = async () => {
    setEditingRecord(null);
    form.resetFields();
    let nextCode = 1;
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText: '' });
      const rows = Array.isArray(result) ? result : (result?.data || result?.rows || []);
      const maxCode = rows.reduce((max, row) => {
        const code = Number(row.lv001);
        return Number.isFinite(code) && code > max ? code : max;
      }, 0);
      nextCode = maxCode + 1;
    } catch (error) {
      console.warn('Không thể lấy mã danh mục lớn nhất, sử dụng mã mặc định:', error);
    }
    form.setFieldsValue({ lv001: nextCode, lv003: true });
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
      message.success(`Đã xóa ${keys.length} danh mục`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa dữ liệu');
    }
  };

  const handleToggleActive = async (record, checked) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
        lv001: record.lv001,
        lv002: record.lv002,
        lv003: checked ? 1 : 0,
        lv004: record.lv004 || '',
      });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể cập nhật trạng thái');
      }
      message.success('Cập nhật trạng thái thành công');
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể cập nhật trạng thái');
    }
  };

  const selectedCount = selectedRowKeys.length;

  const columns = [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, _record, index) => <div style={{ textAlign: 'center' }}>{index + 1}</div>,
    },
    {
      title: 'Mã danh mục',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 140,
      render: (value, record) => (
        <button
          type="button"
          style={{ color: '#197dd3', fontWeight: 700, cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
          onClick={() => openEdit(record)}
        >
          {value}
        </button>
      ),
    },
    {
      title: 'Tên danh mục',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 260,
      ellipsis: true,
      render: (value, record) => (
        <button
          type="button"
          style={{ color: '#197dd3', fontWeight: 500, cursor: 'pointer', background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
          onClick={() => openEdit(record)}
        >
          {value || '—'}
        </button>
      ),
    },
    {
      title: 'Hoạt động',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 120,
      align: 'center',
      render: (value, record) => (
        <Checkbox
          checked={Number(value) === 1}
          onChange={(event) => handleToggleActive(record, event.target.checked)}
        />
      ),
    },
    {
      title: 'Mã màu / Ghi chú',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 200,
      render: (value) => {
        if (!value) return <Text type="secondary">—</Text>;
        const isColor = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value).trim());
        return (
          <Space size={8}>
            {isColor ? (
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  display: 'inline-block',
                  background: value,
                  border: '1px solid #d9d9d9',
                }}
              />
            ) : null}
            <Text>{value}</Text>
          </Space>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'lv003',
      key: 'status',
      width: 120,
      align: 'center',
      render: (value) => Number(value) === 1
        ? <Tag color="success">Hoạt động</Tag>
        : <Tag color="default">Ẩn</Tag>,
    },
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData,
    hasQuickRow: false,
  });

  return (
    <div className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Danh mục tin tức' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Tags size={15} />
          <span>Danh mục tin tức</span>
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
          title={`Xóa ${selectedCount} danh mục đã chọn?`}
          description="Các danh mục đang được dùng trong tin tức sẽ không xóa được."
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
            placeholder="Tìm theo mã, tên danh mục..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
        </div>
        <Table
          loading={loading}
          dataSource={data}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          onRow={(record) => ({
            onDoubleClick: () => openEdit(record),
          })}
          pagination={{
            ...cmsTableColumns.paginationProps,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `Tổng ${total} danh mục`,
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={editingRecord ? 'Cập nhật danh mục tin tức' : 'Thêm danh mục tin tức'}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 640}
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
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN DANH MỤC</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv001"
                  label="Mã danh mục"
                  rules={[{ required: true, message: 'Vui lòng nhập mã danh mục' }]}
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    placeholder="Ví dụ: 1, 2, 3, 4..."
                    disabled={!!editingRecord}
                    min={1}
                    precision={0}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Tên danh mục"
                  rules={[{ required: true, message: 'Vui lòng nhập tên danh mục' }]}
                >
                  <Input placeholder="Ví dụ: Tin tức, Giải pháp, Dự án, Video..." maxLength={255} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Mã màu / Ghi chú"
                >
                  <Input placeholder="Ví dụ: #1D4ED8 hoặc ghi chú phụ..." maxLength={32} />
                </Form.Item>
              </Col>
              <Col span={24} style={{ display: 'flex', alignItems: 'center', paddingTop: '8px' }}>
                <Form.Item
                  name="lv003"
                  label=""
                  valuePropName="checked"
                >
                  <Checkbox>
                    <span style={{ fontWeight: 600 }}>Kích hoạt danh mục</span>
                  </Checkbox>
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyDanhMucTinTuc;
