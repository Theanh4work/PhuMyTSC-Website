import {
  ReloadOutlined,
} from '@ant-design/icons';
import {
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
  Row,
  Table,
  Tooltip,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { Database, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0017';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const ChiTietDonHang = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [selectedRowKey, setSelectedRowKey] = useState(null);
  const [form] = Form.useForm();

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv003: record.lv003 != null ? Number(record.lv003) : 0,
      lv004: record.lv004 != null ? Number(record.lv004) : 0,
      lv006: record.lv006 != null ? Number(record.lv006) : 0,
      lv007: record.lv007 ? dayjs(record.lv007, ['YYYY-MM-DD', 'DD/MM/YYYY', 'YYYY-MM-DD HH:mm:ss']) : null,
    };
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || []);
      setData(rows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index })));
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
    form.resetFields();
  };

  const openDetails = (record) => {
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
  };

  const columns = [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, record, index) => <div style={{ textAlign: 'center' }}>{index + 1}</div>,
    },
    {
      title: 'Mã tự động',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 140,
      render: (value) => <b style={{ color: '#197dd3' }}>{value}</b>,
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 180,
      render: (value, record) => {
        const name = record.lv002_name;
        if (name) {
          const display = value && String(value) !== String(name) ? `${name} (${value})` : name;
          return <Tooltip title={display}><span>{display}</span></Tooltip>;
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Số lượng',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 120,
      align: 'right',
      render: (value) => value != null ? <b>{value}</b> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Đơn giá',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 140,
      align: 'right',
      render: (value) => value != null ? <span>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Thành tiền',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 140,
      align: 'right',
      render: (value) => value != null ? <span style={{ fontWeight: 600, color: '#d32f2f' }}>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Mã giao dịch',
      dataIndex: 'lv009',
      key: 'lv009',
      width: 180,
      render: (value, record) => {
        const name = record.lv009_name;
        if (name) {
          const display = value && String(value) !== String(name) ? `${name} (${value})` : name;
          return <Tooltip title={display}><span>{display}</span></Tooltip>;
        }
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Mã hàng kho',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 150,
      render: (value) => value || <Text type="secondary">—</Text>,
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'lv007',
      key: 'lv007',
      width: 130,
      align: 'center',
      render: (value) => value ? dayjs(value).format('DD/MM/YYYY') : <Text type="secondary">—</Text>,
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
        items={[{ title: 'Quản lý Website' }, { title: 'Chi tiết đơn hàng' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Chi tiết đơn hàng</span>
        </div>
        <div className={styles.toolbarDivider} />
        <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
          Thao tác:
        </span>
        <Button
          size="small"
          icon={<ReloadOutlined style={{ fontSize: 12 }} />}
          onClick={() => { loadData(); message.success('Đã làm mới dữ liệu'); }}
        >
          Làm mới
        </Button>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {cmsTableColumns.selector}
        </div>
      </div>

      <Card className={styles.mainCard}>
        <div className={styles.filterSection}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm theo sản phẩm, đơn hàng, ngày..."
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
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          onRow={(record) => ({
            onClick: () => {
              setSelectedRowKey(record[ROW_KEY] ?? record.key);
            },
            onDoubleClick: () => {
              setSelectedRowKey(record[ROW_KEY] ?? record.key);
              openDetails(record);
            },
            style: {
              cursor: 'pointer',
              background: selectedRowKey === (record[ROW_KEY] ?? record.key) ? '#e6f4ff' : undefined,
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
            title="Chi tiết mặt hàng"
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
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button size="large" onClick={closeDrawer}>Đóng</Button>
          </div>
        )}
      >
        <Form form={form} layout="vertical" disabled className={styles.customForm}>
          <Card bordered className={styles.cardShadow}>
            <Divider orientation="center" className={styles.dividerSolid}>CHI TIẾT MẶT HÀNG</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv009"
                  label="Mã giao dịch (Đơn hàng)"
                >
                  <Input placeholder="Mã giao dịch..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Mã sản phẩm"
                >
                  <Input placeholder="Mã sản phẩm..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv006"
                  label="Đơn giá"
                >
                  <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập đơn giá bán..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv004"
                  label="Số lượng"
                >
                  <InputNumber style={{ width: '100%' }} min={1} placeholder="Nhập số lượng mua..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Thành tiền"
                >
                  <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Nhập tổng thành tiền..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv005"
                  label="Mã tài khoản người dùng"
                >
                  <Input placeholder="Mã người dùng..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv008"
                  label="Mã hàng trong kho"
                >
                  <Input placeholder="Mã hàng kho..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv007"
                  label="Ngày tạo chi tiết"
                >
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default ChiTietDonHang;
