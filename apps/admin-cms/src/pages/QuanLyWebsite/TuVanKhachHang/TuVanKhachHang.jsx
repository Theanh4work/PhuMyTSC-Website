import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Drawer, Form, Input, message, Popconfirm, Space, Table, Tag } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import { sameHighlightValue } from '../../../utils/notificationStorage';

const TABLE_NAME = 'sl_lv0513';
const EMPTY = { lv002: '', lv003: '', lv004: '', lv005: '', lv006: '', lv007: '' };
const fields = [
  ['lv002', 'Tên khách hàng / Công ty', true], ['lv003', 'Người đại diện'],
  ['lv004', 'Email'], ['lv005', 'Số điện thoại'], ['lv006', 'Dịch vụ quan tâm'], ['lv007', 'Nội dung tin nhắn'],
];

export default function TuVanKhachHang() {
  const location = useLocation();
  const highlightId = new URLSearchParams(location.search).get('highlight');
  const isHighlighted = row => [row?.lv001, row?.key, row?.id, row?.code]
    .some(value => sameHighlightValue(value, highlightId));
  const [form] = Form.useForm();
  const [rows, setRows] = useState([]); const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState([]); const [search, setSearch] = useState('');
  const [drawer, setDrawer] = useState(false); const [record, setRecord] = useState(null);
  const tableContainerRef = useRef(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const load = useCallback(async (current = 1, pageSize = pagination.pageSize, searchText = search) => {
    setLoading(true); try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'listJSON', { curPage: current, maxRows: pageSize, searchText: searchText.trim() });
      if (!result?.success) throw new Error(result?.message || 'Không thể tải dữ liệu');
      setRows(result.rows || []); setPagination({ current: result.curPage || current, pageSize: pageSize === 1000 ? 20 : (result.maxRows || pageSize), total: result.total || 0 });
    } catch (e) { message.error(e.message); } finally { setLoading(false); }
  }, [pagination.pageSize, search]);
  useEffect(() => { load(1, highlightId ? 1000 : 20, ''); }, [highlightId]);
  useEffect(() => {
    if (!highlightId || loading) return undefined;
    const timer = window.setTimeout(() => {
      tableContainerRef.current?.querySelectorAll('.ant-table-row.notification-highlight-row').forEach((row) => {
        row.classList.remove('notification-highlight-row');
      });
      const target = rows.find(isHighlighted);
      if (!target) return;
      const targetRow = Array.from(tableContainerRef.current?.querySelectorAll('.ant-table-row[data-row-key]') || [])
        .find(row => sameHighlightValue(row.getAttribute('data-row-key'), target.lv001));
      if (targetRow) {
        targetRow.classList.add('notification-highlight-row');
        targetRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [rows, highlightId, loading, pagination.current]);
  const close = () => { setDrawer(false); setRecord(null); form.resetFields(); };
  const edit = (item = null) => { setRecord(item); form.setFieldsValue(item || EMPTY); setDrawer(true); };
  const save = async values => { setLoading(true); try {
    const payload = Object.fromEntries(Object.keys(EMPTY).map(key => [key, (values[key] || '').trim()]));
    const result = await lv_LoadDataAPI(TABLE_NAME, record ? 'update' : 'insert', { ...payload, ...(record ? { lv001: record.lv001 } : {}) });
    if (!result?.success) throw new Error(result?.message || 'Không thể lưu dữ liệu');
    message.success(record ? 'Đã cập nhật yêu cầu tư vấn' : 'Đã thêm yêu cầu tư vấn'); close(); load(record ? pagination.current : 1);
  } catch (e) { message.error(e.message); } finally { setLoading(false); } };
  const remove = async ids => { setLoading(true); try { const result = await lv_LoadDataAPI(TABLE_NAME, 'delete', { ids }); if (!result?.success) throw new Error(result?.message || 'Không thể xóa dữ liệu'); message.success(`Đã xóa ${ids.length} yêu cầu tư vấn`); setSelected([]); load(); } catch (e) { message.error(e.message); } finally { setLoading(false); } };
  const columns = [
    { title: 'Mã yêu cầu', dataIndex: 'lv001', width: 115, render: value => <Tag color='blue'>{value}</Tag> },
    ...fields.map(([key, title]) => ({ title, dataIndex: key, width: key === 'lv006' || key === 'lv007' ? 280 : 190, ellipsis: true })),
    { title: 'Ngày gửi yêu cầu', dataIndex: 'lv008', width: 175, render: value => value ? new Date(value).toLocaleString('vi-VN') : '' },
  ];
  const highlightedIndex = highlightId ? rows.findIndex(isHighlighted) : -1;
  const highlightedPage = highlightedIndex >= 0 ? Math.floor(highlightedIndex / 20) + 1 : undefined;
  useEffect(() => {
    if (highlightedPage && pagination.current !== highlightedPage) {
      setPagination((current) => ({ ...current, current: highlightedPage }));
    }
  }, [highlightedPage, pagination.current]);
  return <div ref={tableContainerRef} style={{ padding: 24, minHeight: '100vh', background: '#edf3fb' }}>
    <Space wrap style={{ marginBottom: 10 }}>
      <Input allowClear prefix={<SearchOutlined />} placeholder='Tìm mã, khách hàng, email, điện thoại...' value={search} onChange={e => setSearch(e.target.value)} onPressEnter={() => load(1)} style={{ width: 300 }} />
      <Button icon={<SearchOutlined />} onClick={() => load(1)}>Lọc</Button><Button type='primary' icon={<PlusOutlined />} onClick={() => edit()}>Thêm</Button><Button icon={<ReloadOutlined />} onClick={() => load()}>Làm mới</Button>
      <Button icon={<EditOutlined />} disabled={selected.length !== 1} onClick={() => edit(rows.find(row => row.lv001 === selected[0]))}>Sửa</Button>
      <Popconfirm title={`Xóa ${selected.length} yêu cầu tư vấn?`} onConfirm={() => remove(selected)} disabled={!selected.length}><Button danger icon={<DeleteOutlined />} disabled={!selected.length}>Xóa</Button></Popconfirm>
    </Space>
    <Card bodyStyle={{ padding: 0 }}><Table rowKey='lv001' loading={loading} columns={columns} dataSource={rows} rowSelection={{ selectedRowKeys: selected, onChange: setSelected }} scroll={{ x: 1600 }} pagination={{ ...pagination, showSizeChanger: true, showQuickJumper: true, showTotal: total => `Tổng ${total} yêu cầu`, onChange: load }} /></Card>
    <Drawer title={record ? 'Cập nhật yêu cầu tư vấn' : 'Thêm yêu cầu tư vấn'} open={drawer} onClose={close} width={680} footer={<Space style={{ float: 'right' }}><Button onClick={close}>Hủy</Button><Button type='primary' loading={loading} onClick={() => form.submit()}>Lưu</Button></Space>}>
      <Form form={form} layout='vertical' onFinish={save}>{fields.map(([key, title, required]) => <Form.Item key={key} name={key} label={title} rules={required ? [{ required: true, message: `Vui lòng nhập ${title}` }] : []}>{key === 'lv006' || key === 'lv007' ? <Input.TextArea rows={key === 'lv007' ? 5 : 2} /> : <Input type={key === 'lv004' ? 'email' : 'text'} />}</Form.Item>)}</Form>
    </Drawer>
  </div>;
}
