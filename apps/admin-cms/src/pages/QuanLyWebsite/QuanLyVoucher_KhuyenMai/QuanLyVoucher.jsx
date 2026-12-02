import { EditOutlined, LockOutlined, ReloadOutlined, UnlockOutlined } from '@ant-design/icons';
import { Breadcrumb, Button, Card, Col, DatePicker, Divider, Drawer, Form, Input, InputNumber, message, Popconfirm, Row, Select, Space, Switch, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import LichSuDungVoucher from './LichSuDungVoucher';
import PhamViVoucher from './PhamViVoucher';
import styles from '../QuanLyNoiDung/QLWeb.module.css';
import { sameHighlightValue } from '../../../utils/notificationStorage';

const TABLE_NAME = 'wb_lv0210';
const emptyVoucher = { lv004: 'public', lv005: 'percent', lv012: true, lv016: 'all', lv017: false, lv019: 20 };
const asDate = (value) => value ? dayjs(value) : null;
const asNumber = (value) => value === null || value === '' || value === undefined ? null : Number(value);
const formatCurrencyInput = (value) => value === null || value === undefined || value === ''
  ? ''
  : Number(value).toLocaleString('en-US');
const parseCurrencyInput = (value) => (value || '').replace(/[^0-9]/g, '');

const QuanLyVoucher = () => {
  const location = useLocation();
  const tableContainerRef = useRef(null);
  const highlightId = new URLSearchParams(location.search).get('highlight');
  const isHighlighted = (record) => [record?.lv001, record?.key, record?.id, record?.code, record?.lv002]
    .some((value) => sameHighlightValue(value, highlightId));
  const getHighlightedIndex = () => {
    if (!highlightId) return -1;
    const directIndex = data.findIndex((record) => isHighlighted(record));
    if (directIndex >= 0) return directIndex;
    const ordinal = Number.parseInt(highlightId, 10);
    return Number.isInteger(ordinal) && ordinal > 0 && ordinal <= data.length
      ? ordinal - 1
      : -1;
  };
  const [data, setData] = useState([]); const [loading, setLoading] = useState(false); const [saving, setSaving] = useState(false); const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState(''); const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false); const [expanded, setExpanded] = useState(false); const [editing, setEditing] = useState(null);
  const [historyVoucher, setHistoryVoucher] = useState(null); const [scopeVoucher, setScopeVoucher] = useState(null); const [scopeReferences, setScopeReferences] = useState({ products: [], categories: [] }); const [form] = Form.useForm();
  const scopeTargetType = Form.useWatch('scopeTargetType', form);
  const scopeTargetOptions = scopeTargetType === 'product'
    ? scopeReferences.products.map((item) => ({ value: item.lv002, label: `${item.lv002 || ''} - ${item.lv005 || ''}` }))
    : scopeReferences.categories.map((item) => ({ value: item.lv001, label: `${item.lv001 || ''} - ${item.lv002 || ''}` }));

  const loadData = useCallback(async () => { setLoading(true); try { const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText }); if (result?.success === false) throw new Error(result.message); setData((Array.isArray(result) ? result : result?.data || []).map((row) => ({ ...row, key: row.lv001 }))); setSelectedRowKeys([]); } catch (error) { message.error(error.message || 'Không thể tải voucher'); } finally { setLoading(false); } }, [searchText]);
  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { lv_LoadDataAPI('wb_lv0212', 'loadVoucherReferences').then((result) => { if (result?.success) setScopeReferences(result.data || { products: [], categories: [] }); }).catch(() => {}); }, []);
  const closeDrawer = () => { setDrawerOpen(false); setEditing(null); setExpanded(false); form.resetFields(); };
  const openCreate = () => { setEditing(null); form.setFieldsValue({ ...emptyVoucher, lv007: dayjs().add(1, 'month'), lv009: 10, lv020: 10, scopeTargetType: 'category' }); setDrawerOpen(true); };
  const openEdit = (record) => { setEditing(record); form.setFieldsValue({ ...record, lv006: asNumber(record.lv006), lv009: asNumber(record.lv009), lv010: asNumber(record.lv010), lv015: asNumber(record.lv015), lv018: asNumber(record.lv018), lv019: asNumber(record.lv019) || 20, lv020: asNumber(record.lv020), lv012: Number(record.lv012) === 1, lv017: Number(record.lv017) === 1, lv007: asDate(record.lv007), lv008: asDate(record.lv008) }); setDrawerOpen(true); };
  const saveVoucher = async (values) => { setSaving(true); try { const payload = { ...values, lv002: values.lv002?.trim().toUpperCase(), lv007: values.lv007?.format('YYYY-MM-DD HH:mm:ss') || '', lv008: values.lv008?.format('YYYY-MM-DD HH:mm:ss') || '' }; if (values.lv004 === 'public') payload.lv011 = ''; if (values.lv005 !== 'percent') payload.lv015 = null; if (values.lv009 == null) payload.lv020 = null; if (editing) payload.lv001 = editing.lv001; const result = await lv_LoadDataAPI(TABLE_NAME, editing ? 'updateWebsiteRecord' : 'createWebsiteRecord', payload); if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể lưu voucher'); const voucherId = editing?.lv001 || result?.data?.voucherId || result?.voucherId; if (!editing && values.lv016 === 'restricted' && values.scopeTargetCode && voucherId) { const scopeResult = await lv_LoadDataAPI('wb_lv0212', 'createWebsiteRecord', { lv002: voucherId, lv003: values.scopeTargetType, lv004: values.scopeTargetCode }); if (scopeResult !== true && scopeResult?.success !== true) throw new Error(scopeResult?.message || 'Đã tạo voucher nhưng không thể lưu phạm vi áp dụng'); } message.success(editing ? 'Đã cập nhật voucher' : 'Đã thêm voucher'); closeDrawer(); loadData(); } catch (error) { message.error(error.message || 'Không thể lưu voucher'); } finally { setSaving(false); } };
  const deleteVouchers = async () => { try { const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteWebsiteRecord', { ids: selectedRowKeys }); if (result?.success !== true && result !== true) throw new Error(result?.message); message.success('Đã xóa voucher'); loadData(); } catch (error) { message.error(error.message || 'Không thể xóa voucher'); } };
  const setStatus = async (active) => { try { const result = await lv_LoadDataAPI(TABLE_NAME, 'setVoucherStatus', { ids: selectedRowKeys, active }); if (result?.success !== true && result !== true) throw new Error(result?.message); message.success(active ? 'Đã mở voucher đủ điều kiện' : 'Đã khóa voucher'); loadData(); } catch (error) { message.error(error.message || 'Không thể đổi trạng thái'); } };
  const columns = [
    { title: 'Mã voucher', dataIndex: 'lv002', width: 150, fixed: 'left', render: (value, row) => <Button type="link" size="small" onClick={() => openEdit(row)}>{value}</Button> },
    { title: 'Tên / mô tả', dataIndex: 'lv003', width: 260, ellipsis: true },
    { title: 'Đối tượng', dataIndex: 'lv004', width: 110, render: (value) => <Tag color={value === 'private' ? 'purple' : 'blue'}>{value === 'private' ? 'Riêng tư' : 'Công khai'}</Tag> },
    { title: 'Giảm giá', width: 130, render: (_, row) => `${Number(row.lv006 || 0).toLocaleString('vi-VN')}${row.lv005 === 'percent' ? '%' : ' đ'}` },
    { title: 'Phạm vi', dataIndex: 'lv016', width: 125, render: (value, row) => <Button type="link" size="small" onClick={() => setScopeVoucher(row)}>{value === 'restricted' ? 'Giới hạn' : 'Toàn bộ'}</Button> },
    { title: 'Còn lại / quota', width: 135, render: (_, row) => row.lv009 == null ? 'Không giới hạn' : `${row.lv020 ?? 0} / ${row.lv009}` },
    { title: 'Hiệu lực đến', dataIndex: 'lv008', width: 160, render: (value) => value || 'Không giới hạn' },
    { title: 'Trạng thái', dataIndex: 'lv012', width: 115, render: (value) => Number(value) === 1 ? <Tag color="green">Hoạt động</Tag> : <Tag color="red">Đã khóa</Tag> },
    { title: 'Lịch sử', width: 100, fixed: 'right', render: (_, row) => <Button type="link" size="small" onClick={() => setHistoryVoucher(row)}>Xem</Button> },
  ];
  const selectedCount = selectedRowKeys.length;
  const highlightedIndex = getHighlightedIndex();
  const highlightedPage = highlightedIndex >= 0
    ? Math.floor(highlightedIndex / pageSize) + 1
    : undefined;
  useEffect(() => {
    if (!highlightId || loading) return undefined;

    // Fallback for Ant Design table versions that recycle rows after
    // pagination and do not immediately repaint rowClassName.
    const timer = window.setTimeout(() => {
      const target = data[getHighlightedIndex()];
      const targetKey = target?.lv001;
      tableContainerRef.current?.querySelectorAll('.ant-table-row.notification-highlight-row').forEach((row) => {
        row.classList.remove('notification-highlight-row');
      });
      if (targetKey == null) return;
      const targetRow = Array.from(tableContainerRef.current?.querySelectorAll('.ant-table-row[data-row-key]') || [])
        .find((row) => sameHighlightValue(row.getAttribute('data-row-key'), targetKey));
      if (targetRow) {
        targetRow.classList.add('notification-highlight-row');
        targetRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [data, highlightId, loading, pageSize]);
  return <div ref={tableContainerRef} className={styles.khoContainer}>
    <Breadcrumb className={styles.pageBreadcrumb} items={[{ title: 'Quản lý Website' }, { title: 'Voucher & khuyến mãi' }]} />
    <div className={styles.compactToolbar}><div className={styles.toolbarTitle}><Database size={15} /><span>Quản lý voucher</span></div><div className={styles.toolbarDivider} />
      <Space size={6}><Button type="primary" size="small" icon={<Plus size={13} />} onClick={openCreate}>Thêm voucher</Button><Button size="small" icon={<EditOutlined />} disabled={selectedCount !== 1} onClick={() => openEdit(data.find((row) => String(row.lv001) === String(selectedRowKeys[0])))}>Sửa</Button><Button size="small" icon={<LockOutlined />} disabled={!selectedCount} onClick={() => setStatus(false)}>Khóa</Button><Button size="small" icon={<UnlockOutlined />} disabled={!selectedCount} onClick={() => setStatus(true)}>Mở</Button><Popconfirm title={`Xóa ${selectedCount} voucher đã chọn?`} onConfirm={deleteVouchers} disabled={!selectedCount}><Button size="small" danger icon={<Trash2 size={13} />} disabled={!selectedCount}>Xóa</Button></Popconfirm><Button size="small" icon={<ReloadOutlined />} onClick={loadData}>Làm mới</Button></Space>
    </div>
    <Card className={styles.mainCard}><div className={styles.filterSection}><Input size="small" allowClear prefix={<Search size={14} />} placeholder="Tìm mã, tên hoặc loại voucher" value={searchText} onChange={(event) => setSearchText(event.target.value)} style={{ width: 330 }} /></div><Table loading={loading} columns={columns} dataSource={data} rowKey="lv001" rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} scroll={{ x: 1350, y: 'calc(100vh - 370px)' }} rowClassName={(record) => highlightId && isHighlighted(record) ? 'notification-highlight-row' : ''} onRow={(record) => ({ className: highlightId && isHighlighted(record) ? 'notification-highlight-row' : undefined, onDoubleClick: () => openEdit(record) })} pagination={{ ...(highlightedPage ? { current: highlightedPage } : {}), pageSize, showSizeChanger: true, onChange: (_page, nextPageSize) => setPageSize(nextPageSize), showTotal: (total) => `Tổng ${total} voucher` }} /></Card>
    <Drawer title={<DrawerHeaderTitle title={editing ? 'Cập nhật voucher' : 'Thêm voucher'} onBack={closeDrawer} isExpanded={expanded} onToggleExpand={() => setExpanded((value) => !value)} styles={styles} />} open={drawerOpen} onClose={closeDrawer} width={expanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 760} className={styles.khoDrawer} footer={<div style={{ textAlign: 'right' }}><Space><Button onClick={closeDrawer}>Hủy</Button><Button type="primary" loading={saving} onClick={() => form.submit()}>Lưu voucher</Button></Space></div>}>
      <Form form={form} layout="vertical" onFinish={saveVoucher} className={styles.customForm}><Card bordered className={styles.cardShadow}><Divider orientation="center" className={styles.dividerSolid}>THIẾT LẬP VOUCHER</Divider><Row gutter={16}>
        <Col span={8}><Form.Item name="lv002" label="Mã voucher" rules={[{ required: true, message: 'Nhập mã voucher' }]}><Input disabled={!!editing} placeholder="VD: SUMMER10" /></Form.Item></Col><Col span={16}><Form.Item name="lv003" label="Tên / mô tả" rules={[{ required: true, message: 'Nhập mô tả voucher' }]}><Input /></Form.Item></Col>
        <Col span={8}><Form.Item name="lv004" label="Loại voucher" rules={[{ required: true }]}><Select options={[{ value: 'public', label: 'Công khai' }, { value: 'private', label: 'Riêng tư theo email' }]} /></Form.Item></Col><Col span={8}><Form.Item name="lv005" label="Kiểu giảm" rules={[{ required: true }]}><Select options={[{ value: 'percent', label: 'Phần trăm (%)' }, { value: 'fixed', label: 'Số tiền cố định' }]} /></Form.Item></Col><Col span={8}><Form.Item name="lv006" label="Giá trị giảm" rules={[{ required: true, type: 'number', min: 0.01 }]}><InputNumber min={0.01} style={{ width: '100%' }} /></Form.Item></Col>
        <Form.Item noStyle shouldUpdate={(prev, next) => prev.lv004 !== next.lv004}>{({ getFieldValue }) => getFieldValue('lv004') === 'private' ? <Col span={24}><Form.Item name="lv011" label="Email được phép (ngăn cách bằng dấu phẩy hoặc chấm phẩy)" rules={[{ required: true, message: 'Voucher private phải có email được phép' }]}><Input placeholder="khachhang@example.com; khachhang2@example.com" /></Form.Item></Col> : null}</Form.Item>
        <Form.Item noStyle shouldUpdate={(prev, next) => prev.lv005 !== next.lv005}>{({ getFieldValue }) => getFieldValue('lv005') === 'percent' ? <Col span={12}><Form.Item name="lv015" label="Mức giảm tối đa"><InputNumber min={0} precision={0} formatter={formatCurrencyInput} parser={parseCurrencyInput} placeholder="500,000" style={{ width: '100%' }} /></Form.Item></Col> : null}</Form.Item><Col span={12}><Form.Item name="lv010" label="Giá trị đơn tối thiểu (đ)"><InputNumber min={0} precision={0} formatter={formatCurrencyInput} parser={parseCurrencyInput} placeholder="50,000" style={{ width: '100%' }} /></Form.Item></Col>
        <Col span={12}><Form.Item name="lv007" label="Bắt đầu hiệu lực"><DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} /></Form.Item></Col><Col span={12}><Form.Item name="lv008" label="Kết thúc hiệu lực"><DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} /></Form.Item></Col>
        <Col span={8}><Form.Item name="lv016" label="Phạm vi áp dụng"><Select options={[{ value: 'all', label: 'Toàn bộ sản phẩm' }, { value: 'restricted', label: 'Sản phẩm / danh mục chỉ định' }]} /></Form.Item></Col><Col span={8}><Form.Item name="lv009" label="Số lượng Voucher"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item></Col><Col span={8}><Form.Item name="lv020" label="Quota còn lại"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item></Col>
        <Form.Item noStyle shouldUpdate={(prev, next) => prev.lv016 !== next.lv016 || prev.scopeTargetType !== next.scopeTargetType}>{({ getFieldValue }) => getFieldValue('lv016') === 'restricted' && !editing ? <><Col span={12}><Form.Item name="scopeTargetType" label="Áp dụng theo" rules={[{ required: true, message: 'Chọn loại phạm vi' }]}><Select options={[{ value: 'category', label: 'Danh mục' }, { value: 'product', label: 'Sản phẩm' }]} /></Form.Item></Col><Col span={12}><Form.Item name="scopeTargetCode" label="Danh mục / sản phẩm áp dụng" rules={[{ required: true, message: 'Chọn phạm vi áp dụng' }]}><Select showSearch optionFilterProp="label" options={scopeTargetOptions} placeholder="Chọn danh mục hoặc sản phẩm" /></Form.Item></Col></> : null}</Form.Item>
        <Col span={8}><Form.Item name="lv019" label="Giữ chỗ thanh toán (phút)"><InputNumber min={1} precision={0} style={{ width: '100%' }} /></Form.Item></Col><Col span={8}><Form.Item name="lv018" label="Tối đa lượt / khách"><InputNumber min={1} precision={0} style={{ width: '100%' }} /></Form.Item></Col><Col span={4}><Form.Item name="lv012" label="Hoạt động" valuePropName="checked"><Switch /></Form.Item></Col><Col span={4}><Form.Item name="lv017" label="Cho cộng dồn" valuePropName="checked"><Switch /></Form.Item></Col>
      </Row></Card></Form>
    </Drawer>
    <Drawer title={null} open={!!scopeVoucher} onClose={() => setScopeVoucher(null)} width="70%" destroyOnClose className={`${styles.khoDrawer} ${styles.voucherDetailDrawer}`}>{scopeVoucher && <PhamViVoucher voucher={scopeVoucher} onCloseDrawer={() => setScopeVoucher(null)} />}</Drawer>
    <Drawer title={null} open={!!historyVoucher} onClose={() => setHistoryVoucher(null)} width="70%" destroyOnClose className={`${styles.khoDrawer} ${styles.voucherDetailDrawer}`}>{historyVoucher && <LichSuDungVoucher voucher={historyVoucher} onCloseDrawer={() => setHistoryVoucher(null)} />}</Drawer>
  </div>;
};
export default QuanLyVoucher;
