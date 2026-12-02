import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, InputNumber, message, Modal, Row, Space, Spin, Switch, Table } from 'antd';
import { ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import { Banknote, CreditCard } from 'lucide-react';
import { lv_LoadDataAPI } from '../../../services/apiServices';

const { TextArea } = Input;
const TABLE_NAME = 'wb_lv0070';

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tiền mặt', icon: <Banknote size={17} /> },
  { value: 'bank_transfer', label: 'Chuyển khoản', icon: <CreditCard size={17} /> },
];

const ORDER_STATUSES = [
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'preparing', label: 'Đang chuẩn bị' },
  { value: 'ready', label: 'Sẵn sàng giao' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
];

const createDefaultConfig = (paymentMethod, status) => ({
  lv001: null,
  lv002: paymentMethod,
  lv003: status,
  lv004: paymentMethod === 'bank_transfer' && status === 'pending' ? 3 : null,
  lv005: paymentMethod === 'bank_transfer' && status === 'pending'
    ? 'Đơn hàng của quý khách đang chờ thanh toán. Vui lòng hoàn tất trong {days} ngày để tránh tự động hủy.'
    : '',
  lv006: '',
  lv007: 1,
  lv012: 1,
  lv008: null,
  lv009: null,
  lv010: null,
  lv011: null,
  _dirty: false,
});

const buildConfigs = (rows = []) => {
  const byKey = new Map(rows.map((row) => [`${row.lv002}:${row.lv003}`, row]));
  return PAYMENT_METHODS.flatMap(({ value }) => ORDER_STATUSES.map(({ value: status }) => ({
    ...createDefaultConfig(value, status),
    ...(byKey.get(`${value}:${status}`) || {}),
    _dirty: false,
  })));
};

const ThongBaoTheoPTTT = () => {
  const [configs, setConfigs] = useState(() => buildConfigs());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingConfig, setEditingConfig] = useState(null);
  const [noticeForm] = Form.useForm();

  const loadConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadPaymentNotificationConfigs');
      if (result?.success === false) throw new Error(result.message || 'Không thể tải cấu hình thông báo');
      setConfigs(buildConfigs(Array.isArray(result) ? result : (result?.data || [])));
    } catch (error) {
      message.error(error.message || 'Không thể tải cấu hình thông báo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConfigs(); }, [loadConfigs]);

  const dirtyCount = useMemo(() => configs.filter((config) => config._dirty).length, [configs]);

  const updateConfig = (paymentMethod, status, field, value) => {
    setConfigs((current) => current.map((config) => (
      config.lv002 === paymentMethod && config.lv003 === status
        ? { ...config, [field]: value, _dirty: true }
        : config
    )));
  };

  const openNoticeEditor = (config) => {
    setEditingConfig(config);
    noticeForm.setFieldsValue({ lv005: config.lv005 || '', lv006: config.lv006 || '' });
  };

  const saveNoticeEditor = (values) => {
    updateConfig(editingConfig.lv002, editingConfig.lv003, 'lv005', values.lv005 || '');
    updateConfig(editingConfig.lv002, editingConfig.lv003, 'lv006', values.lv006 || '');
    setEditingConfig(null);
  };

  const saveConfigs = async () => {
    setSaving(true);
    try {
      for (const config of configs) {
        if (!config._dirty) continue;
        const result = await lv_LoadDataAPI(TABLE_NAME, 'savePaymentNotificationConfig', {
          lv002: config.lv002,
          lv003: config.lv003,
          lv004: config.lv004 === '' || config.lv004 === undefined ? null : config.lv004,
          lv005: config.lv005 || '',
          lv006: config.lv006 || '',
          lv007: config.lv007 ? 1 : 0,
          lv012: config.lv012 === undefined || config.lv012 === null ? 1 : (config.lv012 ? 1 : 0),
        });
        if (result !== true && result?.success !== true) {
          throw new Error(result?.message || `Không thể lưu cấu hình ${config.lv002}/${config.lv003}`);
        }
      }
      message.success('Đã lưu cấu hình thông báo theo phương thức thanh toán');
      await loadConfigs();
    } catch (error) {
      message.error(error.message || 'Lưu cấu hình thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: '4px 2px 8px' }}>
      <Alert
        type="info"
        style={{ marginBottom: 10, padding: '6px 12px' }}
        message="Chọn ngày chờ, bật/tắt cấu hình; nhấn Nội dung để sửa thông báo. Dùng {days} để chèn số ngày chờ."
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 10 }}>
        <Button size="small" icon={<ReloadOutlined />} onClick={loadConfigs} disabled={saving}>Tải lại</Button>
        <Button size="small" type="primary" icon={<SaveOutlined />} loading={saving} disabled={!dirtyCount} onClick={saveConfigs}>
          Lưu cấu hình{dirtyCount ? ` (${dirtyCount})` : ''}
        </Button>
      </div>
      <Spin spinning={loading}>
        <Row gutter={[10, 10]}>
          {PAYMENT_METHODS.map((method) => (
            <Col xs={24} md={12} key={method.value}>
              <Card
                size="small"
                title={<Space size={6}>{method.icon}<span>{method.label}</span></Space>}
                headStyle={{ minHeight: 38, padding: '0 12px' }}
                bodyStyle={{ padding: 4 }}
                bordered
              >
                <Table
                  size="small"
                  rowKey="value"
                  pagination={false}
                  dataSource={ORDER_STATUSES}
                  columns={[
                    {
                      title: 'Trạng thái',
                      dataIndex: 'label',
                      key: 'status',
                      width: '34%',
                      render: (label) => <span style={{ fontSize: 12 }}>{label}</span>,
                    },
                    {
                      title: 'Ngày',
                      key: 'days',
                      width: 92,
                      align: 'center',
                      render: (_, status) => {
                        const config = configs.find((row) => row.lv002 === method.value && row.lv003 === status.value)
                          || createDefaultConfig(method.value, status.value);
                        return <InputNumber
                          size="small"
                          min={0}
                          max={365}
                          style={{ width: 68 }}
                          value={config.lv004 === null || config.lv004 === '' ? null : Number(config.lv004)}
                          placeholder="—"
                          title="Ngày chờ trước khi tự hủy"
                          onChange={(value) => updateConfig(method.value, status.value, 'lv004', value)}
                        />;
                      },
                    },
                    {
                      title: 'Nội dung',
                      key: 'notice',
                      width: 100,
                      align: 'center',
                      render: (_, status) => {
                        const config = configs.find((row) => row.lv002 === method.value && row.lv003 === status.value)
                          || createDefaultConfig(method.value, status.value);
                        const hasNotice = Boolean(config.lv005 || config.lv006);
                        return <Button size="small" type={hasNotice ? 'link' : 'default'} onClick={() => openNoticeEditor(config)}>
                          {hasNotice ? 'Đã có' : 'Sửa'}
                        </Button>;
                      },
                    },
                    {
                      title: 'Bật',
                      key: 'active',
                      width: 58,
                      align: 'center',
                      render: (_, status) => {
                        const config = configs.find((row) => row.lv002 === method.value && row.lv003 === status.value)
                          || createDefaultConfig(method.value, status.value);
                        return <Switch
                          size="small"
                          checked={Boolean(Number(config.lv007))}
                          onChange={(value) => updateConfig(method.value, status.value, 'lv007', value ? 1 : 0)}
                        />;
                      },
                    },
                    {
                      title: 'Được phép hủy đơn',
                      key: 'allowCancel',
                      width: 78,
                      align: 'center',
                      render: (_, status) => {
                        const config = configs.find((row) => row.lv002 === method.value && row.lv003 === status.value)
                          || createDefaultConfig(method.value, status.value);
                        const allowCancel = config.lv012 === undefined || config.lv012 === null
                          ? true
                          : Boolean(Number(config.lv012));
                        return <Switch
                          size="small"
                          checked={allowCancel}
                          onChange={(value) => updateConfig(method.value, status.value, 'lv012', value ? 1 : 0)}
                          aria-label="Được phép hủy đơn"
                        />;
                      },
                    },
                  ]}
                />
              </Card>
            </Col>
          ))}
        </Row>
      </Spin>
      <Modal
        title={`Nội dung thông báo${editingConfig ? ` · ${ORDER_STATUSES.find((status) => status.value === editingConfig.lv003)?.label}` : ''}`}
        open={Boolean(editingConfig)}
        onCancel={() => setEditingConfig(null)}
        onOk={() => noticeForm.submit()}
        okText="Áp dụng"
        cancelText="Đóng"
        destroyOnClose
      >
        <Form form={noticeForm} layout="vertical" onFinish={saveNoticeEditor}>
          <Form.Item name="lv005" label="Thông báo thanh toán" extra="Có thể dùng biến {days} để chèn số ngày chờ.">
            <TextArea rows={3} placeholder="Nhập nội dung thông báo thanh toán" />
          </Form.Item>
          <Form.Item name="lv006" label="Thông báo giao hàng">
            <TextArea rows={3} placeholder="Nhập nội dung thông báo giao hàng" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ThongBaoTheoPTTT;
