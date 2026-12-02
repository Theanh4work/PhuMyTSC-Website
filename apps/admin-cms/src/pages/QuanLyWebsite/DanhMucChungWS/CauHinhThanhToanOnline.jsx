import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, message, Modal, Select, Space, Spin, Switch, Table, Tag, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import { lv_LoadDataAPI } from '../../../services/apiServices';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;
const TABLE_NAME = 'wb_lv0401';

const ENVIRONMENTS = [
  { value: 'sandbox', label: 'Sandbox (Môi trường thử nghiệm)' },
  { value: 'production', label: 'Production (Môi trường thật)' },
];

const isSensitiveKey = (key = '') => /secret|password|token|private|access[_-]?key|credential|signature|(^key[_-]?\d*$)/i.test(key);

const parseConfig = (value) => {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    return {};
  }
};

const toEntries = (config) => Object.entries(config)
  .filter(([key]) => key !== 'environment')
  .map(([key, value]) => ({
    key,
    value: value !== null && typeof value === 'object'
      ? JSON.stringify(value, null, 2)
      : (typeof value === 'boolean' ? String(value) : String(value ?? '')),
    valueType: value !== null && typeof value === 'object' ? 'json' : typeof value,
  }));

const CauHinhThanhToanOnline = () => {
  const [form] = Form.useForm();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [environment, setEnvironment] = useState('sandbox');
  const [configEntries, setConfigEntries] = useState([]);

  const loadMethods = useCallback(async () => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadOnlinePaymentMethods');
      if (result?.success === false) throw new Error(result.message || 'Không thể tải cấu hình cổng thanh toán');
      const data = Array.isArray(result) ? result : (result?.data || []);
      setRows(data.map((row) => ({ ...row, key: String(row.lv001) })));
    } catch (error) {
      message.error(error.message || 'Không thể tải cấu hình cổng thanh toán');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadMethods(); }, [loadMethods]);

  const openCreate = () => {
    setEditingId(null);
    setEnvironment('sandbox');
    setConfigEntries([]);
    form.resetFields();
    form.setFieldsValue({ lv004: 1, lv006: 0, lv007: '', lv008: '' });
    setModalOpen(true);
  };

  const openEdit = (record) => {
    const config = parseConfig(record.lv005);
    setEditingId(record.lv001);
    setEnvironment(config.environment === 'production' ? 'production' : 'sandbox');
    setConfigEntries(toEntries(config));
    form.setFieldsValue({
      lv002: record.lv002,
      lv003: record.lv003,
      lv004: Number(record.lv004) === 1,
      lv006: Number(record.lv006) || 0,
      lv007: record.lv007 || '',
      lv008: record.lv008 || '',
    });
    setModalOpen(true);
  };

  const updateEntry = (index, field, value) => {
    setConfigEntries((current) => current.map((entry, currentIndex) => (
      currentIndex === index ? { ...entry, [field]: value } : entry
    )));
  };

  const saveMethod = async () => {
    try {
      const values = await form.validateFields();
      const config = { environment };
      for (const entry of configEntries) {
        const key = String(entry.key || '').trim();
        if (!key || key === 'environment') continue;
        let value = entry.value;
        if (entry.valueType === 'json' && String(value || '').trim()) {
          try {
            value = JSON.parse(value);
          } catch (error) {
            throw new Error(`Giá trị của trường "${key}" cần là JSON hợp lệ.`);
          }
        } else if (entry.valueType === 'number' && String(value).trim() !== '') {
          value = Number(value);
          if (!Number.isFinite(value)) throw new Error(`Giá trị của trường "${key}" cần là số hợp lệ.`);
        } else if (entry.valueType === 'boolean') {
          value = value === true || value === 'true';
        }
        config[key] = value;
      }

      setSaving(true);
      const payload = {
        ...(editingId ? { lv001: editingId } : {}),
        lv002: values.lv002.trim(),
        lv003: values.lv003.trim().toUpperCase(),
        lv004: values.lv004 ? 1 : 0,
        lv005: JSON.stringify(config),
        lv006: Number(values.lv006) || 0,
        lv007: values.lv007 || '',
        lv008: values.lv008 || '',
      };
      const result = await lv_LoadDataAPI(TABLE_NAME, editingId ? 'updateOnlinePaymentMethod' : 'createOnlinePaymentMethod', payload);
      if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể lưu cấu hình');
      message.success(editingId ? 'Đã cập nhật cổng thanh toán' : 'Đã thêm cổng thanh toán');
      setModalOpen(false);
      await loadMethods();
    } catch (error) {
      if (error?.errorFields) return;
      message.error(error.message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  const deleteMethod = async (record) => {
    setSaving(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteOnlinePaymentMethod', { lv001: record.lv001 });
      if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể xóa cấu hình');
      message.success(`Đã xóa ${record.lv002}`);
      await loadMethods();
    } catch (error) {
      message.error(error.message || 'Không thể xóa cấu hình');
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo(() => [
    {
      title: 'Thứ tự',
      dataIndex: 'lv006',
      width: 80,
      sorter: (a, b) => Number(a.lv006) - Number(b.lv006),
    },
    {
      title: 'Cổng thanh toán',
      dataIndex: 'lv002',
      render: (name, record) => (
        <Space>
          {record.lv007 && <img src={record.lv007} alt="" style={{ width: 28, height: 28, objectFit: 'contain' }} />}
          <span style={{ fontWeight: 600 }}>{name}</span>
        </Space>
      ),
    },
    { title: 'Mã code', dataIndex: 'lv003', width: 150 },
    {
      title: 'Môi trường',
      key: 'environment',
      width: 190,
      render: (_, record) => {
        const config = parseConfig(record.lv005);
        const live = config.environment === 'production';
        return <Tag color={live ? 'red' : 'blue'}>{live ? 'Production' : 'Sandbox'}</Tag>;
      },
    },
    {
      title: 'Hiển thị',
      dataIndex: 'lv004',
      width: 100,
      render: (value) => <Tag color={Number(value) === 1 ? 'green' : 'default'}>{Number(value) === 1 ? 'Đang bật' : 'Đang tắt'}</Tag>,
    },
    {
      title: 'Hướng dẫn thanh toán',
      dataIndex: 'lv008',
      ellipsis: true,
      render: (value) => value || <Text type="secondary">Chưa có</Text>,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 110,
      render: (_, record) => <Space size={4}>
        <Button aria-label="Sửa" type="text" icon={<EditOutlined />} onClick={() => openEdit(record)} />
        <Button aria-label="Xóa" type="text" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({
          title: 'Xóa cổng thanh toán?',
          content: `Bạn có chắc muốn xóa ${record.lv002} (${record.lv003}) không?`,
          okText: 'Xóa',
          cancelText: 'Hủy',
          okButtonProps: { danger: true },
          onOk: () => deleteMethod(record),
        })} />
      </Space>,
    },
  ], [rows, saving]);

  return (
    <div style={{ padding: '8px 4px 16px' }}>
      <Alert
        showIcon
        type="warning"
        style={{ marginBottom: 12 }}
        message="Thông tin khóa và token được lưu trong JSON cấu hình. Các trường bảo mật hiển thị dạng mật khẩu; chỉ chuyển sang Production sau khi nhập thông tin production và URL callback/IPN chính thức."
      />
      <Card size="small" bodyStyle={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <Text type="secondary">Có thể khai báo nhiều cổng thanh toán; mỗi cổng có cấu hình và môi trường riêng.</Text>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={loadMethods} disabled={saving}>Tải lại</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm cổng thanh toán</Button>
          </Space>
        </div>
        <Spin spinning={loading}>
          <Table
            size="small"
            rowKey="key"
            dataSource={rows}
            columns={columns}
            pagination={{ pageSize: 10, showSizeChanger: false }}
            locale={{ emptyText: 'Chưa có cổng thanh toán nào được cấu hình' }}
            scroll={{ x: 900 }}
          />
        </Spin>
      </Card>

      <Modal
        title={editingId ? 'Cập nhật cấu hình thanh toán' : 'Thêm cổng thanh toán'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={saveMethod}
        okText="Lưu cấu hình"
        cancelText="Hủy"
        confirmLoading={saving}
        width={850}
        destroyOnClose
      >
        <Form form={form} layout="vertical" initialValues={{ lv004: true, lv006: 0 }}>
          <Space size={16} align="start" style={{ display: 'flex' }}>
            <Form.Item name="lv002" label="Tên hiển thị" rules={[{ required: true, message: 'Nhập tên cổng thanh toán' }]} style={{ flex: 1 }}>
              <Input placeholder="Ví dụ: Ví ZaloPay, MoMo, Pay2S" />
            </Form.Item>
            <Form.Item name="lv003" label="Mã code" rules={[
              { required: true, message: 'Nhập mã code' },
              { pattern: /^[A-Za-z0-9_-]+$/, message: 'Chỉ dùng chữ, số, dấu gạch ngang hoặc gạch dưới' },
            ]} style={{ flex: 1 }}>
              <Input placeholder="Ví dụ: ZALOPAY, MOMO, BANK" onChange={(event) => form.setFieldValue('lv003', event.target.value.toUpperCase())} />
            </Form.Item>
          </Space>
          <Space size={16} align="start" style={{ display: 'flex' }}>
            <Form.Item name="lv006" label="Thứ tự hiển thị" style={{ flex: 1 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="lv004" label="Hiển thị cho khách hàng" valuePropName="checked" style={{ flex: 1 }}>
              <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
            </Form.Item>
          </Space>
          <Form.Item label="Môi trường">
            <Select value={environment} options={ENVIRONMENTS} onChange={setEnvironment} />
          </Form.Item>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 14 }}
            message="Khai báo rõ App ID/Partner Code, API endpoint, Redirect URL, Return URL, IPN/Callback URL và các khóa bí mật (Key1, Key2, Secret Key, Access Key/Token) theo tài liệu của từng cổng. Mỗi môi trường dùng bộ thông tin riêng."
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text strong>Thông tin cấu hình bảo mật/API</Text>
              <Button size="small" icon={<PlusOutlined />} onClick={() => setConfigEntries((current) => [...current, { key: '', value: '', valueType: 'string' }])}>
              Thêm trường
            </Button>
          </div>
          <Paragraph type="secondary" style={{ marginBottom: 10 }}>
            Các trường nhận tên bất kỳ để hỗ trợ nhiều cổng. Tên có chứa key, secret, token, private, password hoặc credential sẽ được nhập dạng mật khẩu. Dữ liệu mảng/đối tượng nhập bằng JSON hợp lệ.
          </Paragraph>
          <div style={{ display: 'grid', gap: 8, maxHeight: 300, overflowY: 'auto', paddingRight: 4 }}>
            {configEntries.map((entry, index) => (
              <Space key={`${index}-${entry.key}`} align="start" style={{ display: 'flex' }}>
                <Input
                  value={entry.key}
                  placeholder="Tên trường, ví dụ app_id, key1, endpoint"
                  style={{ width: 250 }}
                  onChange={(event) => updateEntry(index, 'key', event.target.value)}
                />
                <Select
                  value={entry.valueType}
                  style={{ width: 100 }}
                  options={[
                    { value: 'string', label: 'Văn bản' },
                    { value: 'number', label: 'Số' },
                    { value: 'boolean', label: 'Đúng/Sai' },
                    { value: 'json', label: 'JSON' },
                  ]}
                  onChange={(valueType) => updateEntry(index, 'valueType', valueType)}
                />
                {entry.valueType === 'json' ? (
                  <TextArea
                    value={entry.value}
                    placeholder="Giá trị JSON"
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    style={{ flex: 1, minWidth: 260 }}
                    onChange={(event) => updateEntry(index, 'value', event.target.value)}
                  />
                ) : entry.valueType === 'boolean' ? (
                  <Select
                    value={entry.value}
                    style={{ flex: 1, minWidth: 260 }}
                    options={[{ value: 'true', label: 'true' }, { value: 'false', label: 'false' }]}
                    onChange={(value) => updateEntry(index, 'value', value)}
                  />
                ) : entry.valueType === 'number' ? (
                  <Input
                    type="number"
                    value={entry.value}
                    placeholder="Giá trị số"
                    style={{ flex: 1, minWidth: 260 }}
                    onChange={(event) => updateEntry(index, 'value', event.target.value)}
                  />
                ) : isSensitiveKey(entry.key) ? (
                  <Input.Password
                    value={entry.value}
                    placeholder="Thông tin bí mật"
                    style={{ flex: 1, minWidth: 260 }}
                    onChange={(event) => updateEntry(index, 'value', event.target.value)}
                  />
                ) : (
                  <Input
                    value={entry.value}
                    placeholder="Giá trị"
                    style={{ flex: 1, minWidth: 260 }}
                    onChange={(event) => updateEntry(index, 'value', event.target.value)}
                  />
                )}
                <Button danger type="text" icon={<DeleteOutlined />} aria-label="Xóa trường" onClick={() => setConfigEntries((current) => current.filter((_, i) => i !== index))} />
              </Space>
            ))}
            {configEntries.length === 0 && <Text type="secondary">Chưa có trường API. Nhấn “Thêm trường” để khai báo thông tin kết nối.</Text>}
          </div>
          <Form.Item name="lv007" label="Link icon/logo" style={{ marginTop: 12 }}>
            <Input placeholder="URL hoặc token hình ảnh" />
          </Form.Item>
          <Form.Item name="lv008" label="Hướng dẫn thanh toán">
            <TextArea rows={2} placeholder="Nội dung hướng dẫn hiển thị cho khách hàng" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default CauHinhThanhToanOnline;
