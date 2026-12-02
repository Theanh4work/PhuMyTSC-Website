import { EditOutlined, ReloadOutlined } from '@ant-design/icons';
import { Breadcrumb, Button, Card, Drawer, Form, Input, message, Popconfirm, Table } from 'antd';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const TABLE_NAME = 'wb_lv0026';
const ROW_KEY = 'lv001';

const QuanLyDonViSanPham = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState({ lv003: 'vi' });
  const [quickSaving, setQuickSaving] = useState(false);
  const [form] = Form.useForm();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || result?.rows || []);
      setData(rows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index })));
      setSelectedRowKeys([]);
    } catch (error) {
      message.error(error.message || 'Không thể tải dữ liệu đơn vị');
    } finally { setLoading(false); }
  }, [searchText]);

  useEffect(() => { loadData(); }, [loadData]);
  const closeDrawer = () => { setDrawerOpen(false); setEditingRecord(null); form.resetFields(); };
  const openCreate = () => { setEditingRecord(null); form.resetFields(); form.setFieldsValue({ lv003: 'vi' }); setDrawerOpen(true); };
  const openEdit = (record) => { setEditingRecord(record); form.setFieldsValue(record); setDrawerOpen(true); };
  const saveRecord = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values, lv002: values.lv002.trim(), lv003: values.lv003.trim().toLowerCase(), lv004: values.lv004.trim() };
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
      const result = await lv_LoadDataAPI(TABLE_NAME, editingRecord ? 'updateWebsiteRecord' : 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) throw new Error(result?.message || 'Thao tác không thành công');
      message.success(editingRecord ? 'Cập nhật đơn vị thành công' : 'Thêm đơn vị thành công');
      closeDrawer(); await loadData();
    } catch (error) { message.error(error.message || 'Không thể lưu đơn vị'); }
    finally { setSaving(false); }
  };
  const deleteRecords = async (keys) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteWebsiteRecord', { ids: keys });
      if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể xóa đơn vị');
      message.success(`Đã xóa ${keys.length} bản ghi`); await loadData();
    } catch (error) { message.error(error.message || 'Không thể xóa đơn vị'); }
  };

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    const code = quickRowData.lv002?.trim();
    const language = quickRowData.lv003?.trim().toLowerCase();
    const label = quickRowData.lv004?.trim();
    if (!code) return message.warning('Vui lòng nhập mã đơn vị');
    if (!language) return message.warning('Vui lòng nhập ngôn ngữ');
    if (!label) return message.warning('Vui lòng nhập tên hiển thị');
    setQuickSaving(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', { lv002: code, lv003: language, lv004: label });
      if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể thêm nhanh');
      message.success('Thêm nhanh thành công');
      setQuickRowData({ lv003: 'vi' });
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
  };

  const renderQuickInput = (fieldName, placeholder) => (
    <Input
      size="small"
      value={quickRowData[fieldName] || ''}
      placeholder={placeholder}
      onChange={(event) => updateQuickValue(fieldName, event.target.value)}
      onKeyDown={(event) => { if (event.key === 'Enter') submitQuickInsert(); }}
    />
  );

  const columns = [
    {
      title: 'STT', key: 'stt', width: 70,
      render: (_v, record, index) => record.isQuickRow
        ? <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} loading={quickSaving} onClick={submitQuickInsert} title="Thêm nhanh" />
        : index,
    },
    {
      title: 'Mã đơn vị', dataIndex: 'lv002', key: 'lv002', width: 220,
      render: (value, record) => record.isQuickRow ? renderQuickInput('lv002', 'Mã đơn vị') : value,
    },
    {
      title: 'Ngôn ngữ', dataIndex: 'lv003', key: 'lv003', width: 140,
      render: (value, record) => record.isQuickRow
        ? renderQuickInput('lv003', 'vi hoặc en')
        : String(value || 'vi').toUpperCase(),
    },
    {
      title: 'Tên hiển thị', dataIndex: 'lv004', key: 'lv004', width: 260,
      render: (value, record) => record.isQuickRow ? renderQuickInput('lv004', 'Tên hiển thị') : value,
    },
  ];
  const cmsTableColumns = useCmsTableColumns({ tableName: TABLE_NAME, prefTable: TABLE_NAME, columns, requiredKeys: [], onReload: loadData, hasQuickRow: true });
  return <div className={styles.khoContainer}>
    <Breadcrumb className={styles.pageBreadcrumb} items={[{ title: 'Quản lý Website' }, { title: 'Đơn vị sản phẩm' }]} />
    <div className={styles.compactToolbar}>
      <span style={{ fontWeight: 700 }}>Đơn vị sản phẩm</span>
      <Button type="primary" size="small" icon={<Plus size={13} />} onClick={openCreate}>Thêm mới</Button>
      <Button size="small" icon={<EditOutlined />} disabled={selectedRowKeys.length !== 1} onClick={() => openEdit(data.find((item) => item[ROW_KEY] === selectedRowKeys[0]))}>Sửa</Button>
      <Popconfirm title={`Xóa ${selectedRowKeys.length} bản ghi đã chọn?`} onConfirm={() => deleteRecords(selectedRowKeys)} disabled={!selectedRowKeys.length} okText="Đồng ý" cancelText="Hủy"><Button danger size="small" icon={<Trash2 size={13} />} disabled={!selectedRowKeys.length}>Xóa</Button></Popconfirm>
      <Button size="small" icon={<ReloadOutlined />} onClick={loadData}>Làm mới</Button>
    </div>
    <Card className={styles.mainCard}>
      <Input prefix={<Search size={14} />} allowClear placeholder="Tìm mã hoặc tên đơn vị..." value={searchText} onChange={(event) => setSearchText(event.target.value || '')} style={{ width: 320, marginBottom: 16, paddingLeft: 20 }} />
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
        onRow={(record) => ({ onDoubleClick: () => { if (!record.isQuickRow) openEdit(record); } })}
        pagination={cmsTableColumns.paginationProps}
      />
    </Card>
    <Drawer title={<DrawerHeaderTitle title={editingRecord ? 'Cập nhật đơn vị' : 'Thêm đơn vị'} onBack={closeDrawer} styles={styles} />} open={drawerOpen} onClose={closeDrawer} width={500} footer={<div style={{ textAlign: 'right' }}><Button onClick={closeDrawer} style={{ marginRight: 8 }}>Hủy</Button><Button type="primary" loading={saving} onClick={() => form.submit()}>Lưu</Button></div>}>
      <Form form={form} layout="vertical" onFinish={saveRecord}>
        <Form.Item name="lv002" label="Mã đơn vị" rules={[{ required: true, message: 'Vui lòng nhập mã đơn vị' }]}><Input placeholder="Ví dụ: cái" disabled={!!editingRecord} /></Form.Item>
        <Form.Item name="lv003" label="Ngôn ngữ" rules={[{ required: true, message: 'Vui lòng nhập ngôn ngữ' }]}><Input placeholder="vi hoặc en" /></Form.Item>
        <Form.Item name="lv004" label="Tên hiển thị" rules={[{ required: true, message: 'Vui lòng nhập tên hiển thị' }]}><Input placeholder="Ví dụ: Cái" /></Form.Item>
      </Form>
    </Drawer>
  </div>;
};
export default QuanLyDonViSanPham;
