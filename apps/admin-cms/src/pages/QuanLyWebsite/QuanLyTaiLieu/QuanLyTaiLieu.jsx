import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Checkbox, DatePicker, Drawer, Dropdown, Form, Image, Input, InputNumber, message, Modal, Popconfirm, Popover, Select, Space, Switch, Table, Tag, Tooltip, Typography } from 'antd';
import { CopyOutlined, EditOutlined, ExportOutlined, LinkOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;
const CATEGORY_EMPTY = { lv002: '', lv003: '', lv004: 1, lv005: '', lv006: 0 };
const DOCUMENT_EMPTY = { lv002: '', lv003: '', lv004: '', lv007: 0, lv008: 1, lv011: '', lv012: '', lv013: '', lv014: '', lv015: '', lv016: 0, lv017: '', lv018: null, lv019: null, lv022: '' };
// Match the standard CMS list setup: only the row ID stays pinned. The other
// fields use the existing shared column selector and its default ordering.
const CATEGORY_COLUMN_KEYS = ['lv001'];
const DOCUMENT_COLUMN_KEYS = ['lv001'];
const dateText = (value) => value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : '';
const valuesOf = (result) => Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : Array.isArray(result?.rows) ? result.rows : [];

export default function QuanLyTaiLieu({ mode = 'documents' }) {
  const isCategory = mode === 'categories';
  const tableName = isCategory ? 'wb_lv0078' : 'wb_lv0079';
  const title = isCategory ? 'Quản lý danh mục tài liệu' : 'Quản lý tài liệu';
  const empty = isCategory ? CATEGORY_EMPTY : DOCUMENT_EMPTY;
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState([]);
  const [quick, setQuick] = useState({ ...empty });
  const [quickImageFiles, setQuickImageFiles] = useState([]);
  const [imageFiles, setImageFiles] = useState([]);
  const [imageLoading, setImageLoading] = useState(false);
  const [inlineUploadingImage, setInlineUploadingImage] = useState(false);
  const [form] = Form.useForm();

  const loadData = useCallback(async (curPage = 1, maxRows = 20) => {
    setLoading(true);
    try {
      try {
        await lv_LoadDataAPI(tableName, 'listJSON', { prefTable: tableName, curPage, maxRows, searchText: search });
      } catch (preferenceError) {
        // The data endpoint is authoritative; an unconfigured table preference
        // record should not prevent the list itself from loading.
        console.warn(`Could not load ${tableName} table preferences:`, preferenceError);
      }
      const [listResult, lookupResult] = await Promise.all([
        lv_LoadDataAPI(tableName, 'loadWebsiteData', { searchText: search }),
        isCategory ? Promise.resolve([]) : lv_LoadDataAPI(tableName, 'loadDocumentLookups', {}),
      ]);
      setRows(valuesOf(listResult).map((row) => ({ ...row, key: row.lv001 })));
      if (!isCategory) {
        const lookups = lookupResult?.data || lookupResult || {};
        setCategories(Array.isArray(lookups.categories) ? lookups.categories : []);
        setProducts(Array.isArray(lookups.products) ? lookups.products : []);
      }
    } catch (error) {
      message.error(error?.message || 'Không thể tải danh sách.');
    } finally { setLoading(false); }
  }, [isCategory, search, tableName]);
  useEffect(() => { loadData(); }, [loadData]);

  const persist = async (func, payload) => {
    const result = await lv_LoadDataAPI(tableName, func, payload);
    if (result?.success === false) throw new Error(result.message || 'Không thể lưu dữ liệu.');
    return result;
  };
  const openCreate = () => { setEditing(null); form.resetFields(); form.setFieldsValue({ ...empty }); setImageFiles([]); setDrawer(true); };
  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({ ...record,
      ...(isCategory ? {} : { lv018: record.lv018 ? dayjs(record.lv018) : null, lv019: record.lv019 ? dayjs(record.lv019) : null }),
    });
    setImageFiles(record.lv022 ? [{ uid: '-1', name: 'document-image', status: 'done', url: getImageUrlFromToken(record.lv022) }] : []);
    setDrawer(true);
  };
  const applyImageToken = (token) => {
    form.setFieldValue('lv022', token);
    setImageFiles(token ? [{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }] : []);
  };
  const customDrawerImageUpload = async ({ file, onSuccess, onError }) => {
    setImageLoading(true);
    try {
      const result = await uploadImageToTokenSystem(file, form.getFieldValue('lv022') || '', 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Tải ảnh tài liệu thất bại.');
      applyImageToken(result.token); onSuccess?.('ok'); message.success('Đã tải ảnh tài liệu lên.');
    } catch (error) { onError?.(error); message.error(error.message || 'Không thể tải ảnh tài liệu.'); }
    finally { setImageLoading(false); }
  };
  const customQuickImageUpload = async ({ file, onSuccess, onError }) => {
    setImageLoading(true);
    try {
      const result = await uploadImageToTokenSystem(file, quick.lv022 || '', 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Tải ảnh tài liệu thất bại.');
      setQuick((current) => ({ ...current, lv022: result.token }));
      setQuickImageFiles([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
      onSuccess?.('ok'); message.success('Đã tải ảnh tài liệu lên.');
    } catch (error) { onError?.(error); message.error(error.message || 'Không thể tải ảnh tài liệu.'); }
    finally { setImageLoading(false); }
  };
  const persistImageToken = async (record, token) => {
    if (Number(record.lv007) === 1) { message.warning(`Tài liệu ${record.lv001} - ${record.lv002} đang khóa. Mở khóa trước khi đổi ảnh.`); return; }
    setInlineUploadingImage(true);
    try {
      await persist('updateWebsiteRecord', { lv001: record.lv001, lv022: token });
      setRows((current) => current.map((row) => String(row.lv001) === String(record.lv001) ? { ...row, lv022: token } : row));
      message.success('Đã cập nhật ảnh tài liệu.');
    } catch (error) { message.error(error.message || 'Không thể cập nhật ảnh tài liệu.'); }
    finally { setInlineUploadingImage(false); }
  };
  const customInlineImageUpload = (record) => async ({ file, onSuccess, onError }) => {
    if (Number(record.lv007) === 1) {
      const error = new Error('Tài liệu đang bị khóa. Hãy mở khóa trước khi cập nhật ảnh.');
      onError?.(error); message.warning(error.message); return;
    }
    setInlineUploadingImage(true);
    try {
      const result = await uploadImageToTokenSystem(file, record.lv022 || '', 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Tải ảnh tài liệu thất bại.');
      await persist('updateWebsiteRecord', { lv001: record.lv001, lv022: result.token });
      setRows((current) => current.map((row) => String(row.lv001) === String(record.lv001) ? { ...row, lv022: result.token } : row));
      onSuccess?.('ok'); message.success('Đã cập nhật ảnh tài liệu.');
    } catch (error) { onError?.(error); message.error(error.message || 'Không thể cập nhật ảnh tài liệu.'); }
    finally { setInlineUploadingImage(false); }
  };
  const copyImageUrl = async (token) => {
    try { await navigator.clipboard.writeText(getImageUrlFromToken(token)); message.success('Đã sao chép địa chỉ ảnh.'); }
    catch { message.error('Không thể sao chép địa chỉ ảnh.'); }
  };
  const copyImageToClipboard = async (token) => {
    try {
      const response = await fetch(getImageUrlFromToken(token), { mode: 'cors' });
      const blob = await response.blob(); const sourceUrl = URL.createObjectURL(blob); const image = new window.Image(); image.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = sourceUrl; });
      const pngBlob = await new Promise((resolve, reject) => { const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight; canvas.getContext('2d').drawImage(image, 0, 0); canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Image conversion failed')), 'image/png'); });
      URL.revokeObjectURL(sourceUrl); await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]); message.success('Đã sao chép hình ảnh.');
    } catch { message.error('Không thể sao chép hình ảnh vào clipboard.'); }
  };
  const renderImageUpload = (record) => (
    <Popover trigger="click" placement="right" title={record.lv022 ? 'Thay ảnh tài liệu' : 'Thêm ảnh tài liệu'} content={<div onClick={(event) => event.stopPropagation()}><TokenImageUpload fileList={[]} customRequest={customInlineImageUpload(record)} onTokenApply={(token) => persistImageToken(record, token)} loading={inlineUploadingImage} buttonText={record.lv022 ? 'Thay ảnh' : 'Chọn file ảnh'} tokenButtonText="Dán token" uploadButtonProps={{ size: 'small' }} tokenButtonProps={{ size: 'small' }} uploadProps={{ showUploadList: false }} /></div>}>
      <Tooltip title="Tải ảnh lên hoặc dán token"><Button type="text" size="small" icon={<UploadOutlined />} onClick={(event) => event.stopPropagation()} disabled={Number(record.lv007) === 1} /></Tooltip>
    </Popover>
  );
  const saveValues = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values };
      if (isCategory) {
        payload.lv004 = Number(values.lv004 ?? 1);
        payload.lv006 = Number(values.lv006 ?? 0);
      } else {
        payload.lv007 = Number(values.lv007 ?? 0);
        payload.lv008 = Number(values.lv008 ?? 1);
        payload.lv016 = Number(values.lv016 ?? 0);
        payload.lv018 = dateText(values.lv018);
        payload.lv019 = dateText(values.lv019);
      }
      if (editing) {
        payload.lv001 = editing.lv001;
        await persist('updateWebsiteRecord', payload);
      } else await persist('createWebsiteRecord', payload);
      message.success(editing ? 'Đã cập nhật dữ liệu.' : 'Đã thêm dữ liệu.');
      setDrawer(false); await loadData();
    } catch (error) { message.error(error.message || 'Không thể lưu dữ liệu.'); }
    finally { setSaving(false); }
  };
  const submit = async (values) => {
    if (!isCategory && editing && Number(editing.lv007) === 1) {
      Modal.confirm({
        title: 'Tài liệu đang bị khóa',
        content: `Tài liệu ${editing.lv001} - ${editing.lv002} sẽ được mở khóa để cập nhật. Bạn có muốn tiếp tục không?`,
        okText: 'Mở khóa và lưu', cancelText: 'Hủy',
        onOk: async () => {
          setSaving(true);
          try { await persist('setDocumentFlag', { lv001: editing.lv001, field: 'lv007', value: 0 }); await saveValues(values); }
          catch (error) { message.error(error.message || 'Không thể mở khóa tài liệu.'); setSaving(false); }
        },
      });
      return;
    }
    await saveValues(values);
  };
  const quickInsert = async () => {
    const required = isCategory ? quick.lv002 && quick.lv003 : quick.lv002 && quick.lv003 && quick.lv011;
    if (!required) { message.warning(isCategory ? 'Nhập mã và tên danh mục.' : 'Nhập tên tài liệu, danh mục và link tài liệu.'); return; }
    setSaving(true);
    try {
      const payload = { ...quick };
      if (isCategory) { payload.lv004 = Number(payload.lv004 ?? 1); payload.lv006 = Number(payload.lv006 ?? 0); }
      else { payload.lv007 = Number(payload.lv007 ?? 0); payload.lv008 = Number(payload.lv008 ?? 1); payload.lv016 = Number(payload.lv016 ?? 0); }
      await persist('createWebsiteRecord', payload);
      setQuick({ ...empty }); setQuickImageFiles([]); message.success('Đã thêm dữ liệu.'); await loadData();
    } catch (error) { message.error(error.message || 'Không thể thêm dữ liệu.'); }
    finally { setSaving(false); }
  };
  const toggle = async (record, field, checked) => {
    try {
      const func = isCategory ? 'setCategoryStatus' : 'setDocumentFlag';
      const result = await persist(func, { lv001: record.lv001, field, value: checked ? 1 : 0 });
      message.success(result?.message || 'Đã cập nhật trạng thái.'); await loadData();
    } catch (error) { message.warning(error.message || 'Không thể cập nhật trạng thái.'); await loadData(); }
  };
  const deleteSelected = async () => {
    try {
      const result = await lv_LoadDataAPI(tableName, 'deleteWebsiteRecord', { ids: selected });
      if (result?.success === false) throw new Error(result.message || 'Không thể xóa dữ liệu.');
      message.success('Đã xóa dữ liệu đã chọn.'); setSelected([]); await loadData();
    } catch (error) { message.error(error.message || 'Không thể xóa dữ liệu.'); }
  };

  const columns = useMemo(() => isCategory ? [
    { title: 'Mã danh mục', dataIndex: 'lv002', key: 'lv002', width: 150, sorter: (a,b) => String(a.lv002).localeCompare(String(b.lv002)) },
    { title: 'Tên danh mục', dataIndex: 'lv003', key: 'lv003', width: 220, sorter: (a,b) => String(a.lv003).localeCompare(String(b.lv003)) },
    { title: 'Mô tả', dataIndex: 'lv005', key: 'lv005', width: 260, ellipsis: true },
    { title: 'Thứ tự', dataIndex: 'lv006', key: 'lv006', width: 90, align: 'center', sorter: (a,b) => Number(a.lv006)-Number(b.lv006) },
    { title: 'Hoạt động', dataIndex: 'lv004', key: 'lv004', width: 110, align: 'center', render: (value, row) => row.isQuickRow ? null : <Checkbox checked={Number(value) === 1} onChange={(event) => toggle(row, 'lv004', event.target.checked)} /> },
    { title: 'Người tạo', dataIndex: 'lv007', key: 'lv007', width: 130 },
    { title: 'Ngày tạo', dataIndex: 'lv008', key: 'lv008', width: 165 },
    { title: 'Người cập nhật', dataIndex: 'lv009', key: 'lv009', width: 130 },
    { title: 'Ngày cập nhật', dataIndex: 'lv010', key: 'lv010', width: 165 },
    { title: 'Thao tác', key: 'actions', fixed: 'right', width: 100, render: (_, row) => row.isQuickRow ? <Button size="small" type="primary" loading={saving} onClick={quickInsert}>Thêm</Button> : <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(row)}>Sửa</Button> },
  ] : [
    { title: 'Mã', dataIndex: 'lv001', key: 'lv001', width: 95, align: 'center', sorter: (a,b) => Number(a.lv001)-Number(b.lv001) },
    { title: 'Tên tài liệu', dataIndex: 'lv002', key: 'lv002', width: 210, ellipsis: true, sorter: (a,b) => String(a.lv002).localeCompare(String(b.lv002)) },
    { title: 'Mã danh mục', dataIndex: 'lv003', key: 'lv003', width: 170, ellipsis: true, render: (value, row) => `${row.category_name || '—'} (${value || '—'})` },
    { title: 'Mã sản phẩm', dataIndex: 'lv004', key: 'lv004', width: 165, ellipsis: true, render: (value, row) => row.product_name ? `${row.product_name} (${value})` : value || '—' },
    { title: 'Ngày tạo', dataIndex: 'lv005', key: 'lv005', width: 165 },
    { title: 'Người tạo', dataIndex: 'lv006', key: 'lv006', width: 130 },
    { title: 'Khóa', dataIndex: 'lv007', key: 'lv007', width: 100, align: 'center', render: (value, row) => row.isQuickRow ? null : <Tooltip title={Number(value) === 1 ? 'Tài liệu đang khóa; mở drawer để xác nhận mở khóa khi lưu.' : 'Tài liệu đang mở'}><Checkbox checked={Number(value) === 1} onChange={(event) => toggle(row, 'lv007', event.target.checked)} /></Tooltip> },
    { title: 'Hoạt động', dataIndex: 'lv008', key: 'lv008', width: 115, align: 'center', render: (value, row) => row.isQuickRow ? null : <Checkbox checked={Number(value) === 1} onChange={(event) => toggle(row, 'lv008', event.target.checked)} /> },
    { title: 'Người cập nhật', dataIndex: 'lv009', key: 'lv009', width: 150 },
    { title: 'Ngày cập nhật', dataIndex: 'lv010', key: 'lv010', width: 165 },
    { title: 'Link tài liệu', dataIndex: 'lv011', key: 'lv011', width: 230, ellipsis: true, render: (value) => value ? <Tooltip title={value}><a href={value} target="_blank" rel="noreferrer">Mở tài liệu</a></Tooltip> : '—' },
    { title: 'Google Drive File ID', dataIndex: 'lv012', key: 'lv012', width: 220, ellipsis: true, render: (value) => value ? <Tooltip title={value}><span>{value}</span></Tooltip> : '—' },
    { title: 'Mô tả', dataIndex: 'lv013', key: 'lv013', width: 260, ellipsis: true, render: (value) => value ? <Tooltip title={value}><span>{value}</span></Tooltip> : '—' },
    { title: 'Phiên bản', dataIndex: 'lv014', key: 'lv014', width: 105, align: 'center' },
    { title: 'Loại tài liệu', dataIndex: 'lv015', key: 'lv015', width: 125, align: 'center' },
    { title: 'Thứ tự', dataIndex: 'lv016', key: 'lv016', width: 100, align: 'center' },
    { title: 'Thumbnail URL', dataIndex: 'lv017', key: 'lv017', width: 220, ellipsis: true, render: (value) => value ? <Tooltip title={value}><a href={value} target="_blank" rel="noreferrer">Mở thumbnail</a></Tooltip> : '—' },
    { title: 'Bắt đầu hiển thị', dataIndex: 'lv018', key: 'lv018', width: 175 },
    { title: 'Hết hạn hiển thị', dataIndex: 'lv019', key: 'lv019', width: 175 },
    { title: 'Hình ảnh', dataIndex: 'lv022', key: 'lv022', width: 150, align: 'center', render: (token, row) => {
      if (row.isQuickRow) return <TokenImageUpload fileList={quickImageFiles} customRequest={customQuickImageUpload} onRemove={() => { setQuick((current) => ({ ...current, lv022: '' })); setQuickImageFiles([]); }} onTokenApply={(value) => { setQuick((current) => ({ ...current, lv022: value })); setQuickImageFiles([{ uid: `token-${value}`, name: value, status: 'done', url: getImageUrlFromToken(value) }]); }} loading={imageLoading} buttonText="Ảnh tài liệu" tokenButtonText="Dán token" uploadButtonProps={{ size: 'small' }} tokenButtonProps={{ size: 'small' }} uploadProps={{ showUploadList: { showPreviewIcon: false } }} />;
      if (!token) return renderImageUpload(row);
      const imageUrl = getImageUrlFromToken(token);
      const openImage = () => window.open(imageUrl, '_blank', 'noopener,noreferrer');
      const menuItems = [
        { key: 'copy-image', label: 'Sao chép hình ảnh', icon: <CopyOutlined />, onClick: () => copyImageToClipboard(token) },
        { key: 'copy-url', label: 'Sao chép địa chỉ hình ảnh', icon: <LinkOutlined />, onClick: () => copyImageUrl(token) },
        { key: 'open-image', label: 'Mở hình ảnh trong tab mới', icon: <ExportOutlined />, onClick: openImage },
      ];
      return <div onClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Dropdown menu={{ items: menuItems }} trigger={['contextMenu']}><div style={{ cursor: 'context-menu' }}><Image width={44} height={44} src={imageUrl} style={{ borderRadius: 6, objectFit: 'cover' }} /></div></Dropdown>
        <Space size={0} direction="vertical"><Tooltip title="Sao chép ảnh"><Button type="text" size="small" icon={<CopyOutlined />} onClick={() => copyImageToClipboard(token)} /></Tooltip><Tooltip title="Sao chép URL"><Button type="text" size="small" icon={<LinkOutlined />} onClick={() => copyImageUrl(token)} /></Tooltip></Space>
        {Number(row.lv007) === 1 ? <Tooltip title="Mở khóa trước khi thay ảnh"><Text type="secondary">Khóa</Text></Tooltip> : renderImageUpload(row)}
      </div>;
    } },
    { title: 'Lượt xem', dataIndex: 'lv020', key: 'lv020', width: 100, align: 'right' },
    { title: 'Lượt click/download', dataIndex: 'lv021', key: 'lv021', width: 175, align: 'right' },
    { title: 'Thao tác', key: 'actions', fixed: 'right', width: 100, render: (_, row) => row.isQuickRow ? <Button size="small" type="primary" loading={saving} onClick={quickInsert}>Thêm</Button> : <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(row)}>Sửa</Button> },
  ], [isCategory, quick, quickImageFiles, imageLoading, saving, toggle, quickInsert]);

  const cmsTable = useCmsTableColumns({ tableName, columns, requiredKeys: isCategory ? CATEGORY_COLUMN_KEYS : DOCUMENT_COLUMN_KEYS, onReload: loadData, pageSize: 20, hasQuickRow: true });
  const actionColumn = columns.find((column) => column.key === 'actions');
  const orderedColumns = [
    ...cmsTable.displayColumns.filter((column) => (column.key || column.dataIndex) !== 'actions'),
    ...(actionColumn ? [actionColumn] : []),
  ];
  const liveColumns = orderedColumns.map((column) => {
    const renderOriginal = (value, row) => typeof column.render === 'function' ? column.render(value, row) : (value ?? '—');
    if (column.key === 'actions') return column;
    if (column.dataIndex === 'lv001') return { ...column, render: (_, row) => row.isQuickRow ? <Text type="secondary" style={{ whiteSpace: 'nowrap' }}>Tự động</Text> : row.lv001 };
    if (!isCategory && column.dataIndex === 'lv022') return { ...column, render: (value, row) => typeof column.render === 'function' ? column.render(value, row) : (row.isQuickRow ? null : value || '—') };
    if (isCategory && column.dataIndex === 'lv004') return { ...column, render: (value, row) => row.isQuickRow ? null : <Checkbox checked={Number(value) === 1} onChange={(event) => toggle(row, 'lv004', event.target.checked)} /> };
    if (!isCategory && column.dataIndex === 'lv008') return { ...column, render: (value, row) => row.isQuickRow ? null : <Checkbox checked={Number(value) === 1} onChange={(event) => toggle(row, 'lv008', event.target.checked)} /> };
    if (!isCategory && column.dataIndex === 'lv007') return { ...column, render: (value, row) => row.isQuickRow ? null : <Tooltip title={Number(value) === 1 ? 'Tài liệu đang khóa; mở drawer để xác nhận mở khóa khi lưu.' : 'Tài liệu đang mở'}><Checkbox checked={Number(value) === 1} onChange={(event) => toggle(row, 'lv007', event.target.checked)} /></Tooltip> };
    if (column.dataIndex === 'lv003' && !isCategory) return { ...column, render: (value, row) => row.isQuickRow ? <Select size="small" showSearch optionFilterProp="label" placeholder="Danh mục" value={quick.lv003 || undefined} options={categories.map((item) => ({ value: item.lv002, label: item.lv003 }))} onChange={(nextValue) => setQuick((old) => ({ ...old, lv003: nextValue }))} style={{ width: '100%' }} /> : renderOriginal(value, row) };
    if (column.dataIndex === 'lv004' && !isCategory) return { ...column, render: (value, row) => row.isQuickRow ? <Select size="small" allowClear showSearch optionFilterProp="label" placeholder="Sản phẩm" value={quick.lv004 || undefined} options={products.map((item) => ({ value: item.lv002, label: item.lv005 ? `${item.lv002} · ${item.lv005}` : item.lv002 }))} onChange={(nextValue) => setQuick((old) => ({ ...old, lv004: nextValue || '' }))} style={{ width: '100%' }} /> : renderOriginal(value, row) };
    if (column.dataIndex === 'lv015' && !isCategory) return { ...column, render: (value, row) => row.isQuickRow ? <Select size="small" allowClear placeholder="Loại" value={quick.lv015 || undefined} options={['PDF','DOCX','XLSX','VIDEO','LINK'].map((option) => ({ value: option, label: option }))} onChange={(nextValue) => setQuick((old) => ({ ...old, lv015: nextValue || '' }))} style={{ width: '100%' }} /> : renderOriginal(value, row) };
    const quickFields = isCategory ? ['lv002','lv003','lv005','lv006'] : ['lv002','lv011'];
    if (quickFields.includes(column.dataIndex)) return { ...column, render: (value, row) => row.isQuickRow ? column.dataIndex === 'lv006' ? <InputNumber size="small" min={0} placeholder="Thứ tự" value={quick.lv006} onChange={(v) => setQuick((old) => ({ ...old, lv006: v ?? 0 }))} style={{ width: '100%' }} /> : <Input size="small" value={quick[column.dataIndex]} placeholder={column.title} onChange={(event) => setQuick((old) => ({ ...old, [column.dataIndex]: event.target.value }))} /> : value };
    return column;
  });

  return <div className={styles.khoContainer}>
    <div className={styles.compactToolbar}>
      <div className={styles.toolbarTitle}><Database size={15} /><span>{title}</span></div><div className={styles.toolbarDivider} />
      <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600 }}>Thao tác:</span>
      <Button size="small" type="primary" icon={<Plus size={13} />} onClick={openCreate}>Thêm</Button>
      <Popconfirm title={`Xóa ${selected.length} dòng đã chọn?`} onConfirm={deleteSelected} disabled={!selected.length}><Button size="small" danger icon={<Trash2 size={13} />} disabled={!selected.length}>Xóa</Button></Popconfirm>
      <Button size="small" icon={<ReloadOutlined />} onClick={() => loadData()}>Làm mới</Button>
      <div style={{ marginLeft: 'auto' }}>{cmsTable.selector}</div>
    </div>
    <Card className={styles.mainCard}>
      <div className={styles.filterSection} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Input size="small" allowClear prefix={<Search size={14} />} placeholder={isCategory ? 'Tìm mã, tên, mô tả danh mục...' : 'Tìm tên, danh mục, sản phẩm, loại tài liệu...'} value={search} onChange={(event) => setSearch(event.target.value || '')} style={{ width: 360 }} />
        <Tag color="blue">{cmsTable.totalRows || rows.length} dòng</Tag>
      </div>
      <Table loading={loading} dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...rows]} columns={liveColumns} rowKey={(row) => row.lv001 ?? row.key}
        rowSelection={{ fixed: true, selectedRowKeys: selected, onChange: setSelected, getCheckboxProps: (row) => ({ disabled: row.isQuickRow }) }}
        tableLayout="fixed" scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
        onRow={(row) => ({ onClick: (event) => { if (!row.isQuickRow && !event.target.closest?.('button,a,input,textarea,.ant-select,.ant-checkbox-wrapper')) openEdit(row); }, style: { cursor: row.isQuickRow ? 'default' : 'pointer' } })}
        pagination={{ ...cmsTable.paginationProps, total: cmsTable.totalRows || rows.length + 1, pageSize: Number(cmsTable.meta?.maxRows || 20) + 1, showSizeChanger: true, showQuickJumper: true, pageSizeOptions: ['10','20','50','100'], showTotal: (total) => `Tổng ${Math.max(0, total - 1)} dòng` }} />
    </Card>
    <Drawer title={<strong>{editing ? `Cập nhật ${isCategory ? 'danh mục' : 'tài liệu'} #${editing.lv001}` : `Thêm ${isCategory ? 'danh mục' : 'tài liệu'}`}</strong>} open={drawer} onClose={() => setDrawer(false)} width={760} placement="right" className={styles.khoDrawer}
      footer={<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}><Button onClick={() => setDrawer(false)}>Hủy</Button><Button type="primary" loading={saving} onClick={() => form.submit()}>{editing ? 'Cập nhật' : 'Thêm mới'}</Button></div>}>
      {!isCategory && editing && Number(editing.lv007) === 1 && <Card size="small" style={{ marginBottom: 12, borderColor: '#faad14' }}><Text type="warning">Tài liệu này đang bị khóa. Khi lưu thay đổi, hệ thống sẽ hỏi xác nhận mở khóa trước.</Text></Card>}
      <Form form={form} layout="vertical" initialValues={empty} onFinish={submit} className={styles.customForm}>
        {isCategory ? <>
          <Form.Item name="lv002" label="Mã danh mục" rules={[{ required: true, message: 'Nhập mã danh mục' }]}><Input maxLength={50} /></Form.Item>
          <Form.Item name="lv003" label="Tên danh mục" rules={[{ required: true, message: 'Nhập tên danh mục' }]}><Input maxLength={255} /></Form.Item>
          <Form.Item name="lv005" label="Mô tả"><Input.TextArea rows={3} maxLength={1000} /></Form.Item>
          <Space size={24} align="start"><Form.Item name="lv006" label="Thứ tự hiển thị"><InputNumber min={0} /></Form.Item><Form.Item name="lv004" label="Trạng thái" valuePropName="checked" getValueFromEvent={(v) => v ? 1 : 0}><Switch checkedChildren="Hoạt động" unCheckedChildren="Tạm dừng" /></Form.Item></Space>
        </> : <>
          <Form.Item name="lv002" label="Tên tài liệu" rules={[{ required: true, message: 'Nhập tên tài liệu' }]}><Input maxLength={255} /></Form.Item>
          <Space size={16} style={{ display: 'flex' }}><Form.Item name="lv003" label="Danh mục" rules={[{ required: true, message: 'Chọn danh mục' }]} style={{ flex: 1 }}><Select showSearch optionFilterProp="label" options={categories.map((item) => ({ value: item.lv002, label: `${item.lv003} (${item.lv002})` }))} /></Form.Item><Form.Item name="lv004" label="Sản phẩm" style={{ flex: 1 }}><Select allowClear showSearch optionFilterProp="label" options={products.map((item) => ({ value: item.lv002, label: item.lv005 ? `${item.lv005} (${item.lv002})` : item.lv002 }))} /></Form.Item></Space>
          <Form.Item name="lv011" label="Link tài liệu Google Drive" rules={[{ required: true, message: 'Nhập link tài liệu' }]}><Input maxLength={2000} /></Form.Item>
          <Space size={16} style={{ display: 'flex' }}><Form.Item name="lv012" label="Google Drive File ID" style={{ flex: 1 }}><Input maxLength={255} /></Form.Item><Form.Item name="lv014" label="Phiên bản" style={{ flex: 1 }}><Input maxLength={50} /></Form.Item><Form.Item name="lv015" label="Loại tài liệu" style={{ flex: 1 }}><Select allowClear options={['PDF','DOCX','XLSX','VIDEO','LINK'].map((value) => ({ value, label: value }))} /></Form.Item></Space>
          <Form.Item name="lv013" label="Mô tả"><Input.TextArea rows={3} maxLength={2000} /></Form.Item>
          <Form.Item name="lv022" hidden><Input /></Form.Item>
          <Form.Item label="Hình ảnh tài liệu">
            <TokenImageUpload listType="picture" fileList={imageFiles} loading={imageLoading} disabled={Boolean(editing && Number(editing.lv007) === 1)} customRequest={customDrawerImageUpload}
              onRemove={() => { if (editing && Number(editing.lv007) === 1) return false; applyImageToken(''); }}
              onTokenApply={applyImageToken} buttonText="Tải / cập nhật ảnh" uploadProps={{ showUploadList: { showPreviewIcon: false } }} />
          </Form.Item>
          <Form.Item name="lv017" label="Thumbnail URL"><Input maxLength={1000} /></Form.Item>
          <Space size={16} style={{ display: 'flex' }}><Form.Item name="lv018" label="Bắt đầu hiển thị"><DatePicker showTime style={{ width: '100%' }} /></Form.Item><Form.Item name="lv019" label="Hết hạn hiển thị"><DatePicker showTime style={{ width: '100%' }} /></Form.Item><Form.Item name="lv016" label="Thứ tự"><InputNumber min={0} /></Form.Item></Space>
          <Space size={24} align="start"><Form.Item name="lv008" label="Trạng thái" valuePropName="checked" getValueFromEvent={(v) => v ? 1 : 0}><Switch checkedChildren="Hoạt động" unCheckedChildren="Tạm dừng" /></Form.Item><Form.Item label="Khóa tài liệu"><Checkbox checked={Number(editing?.lv007 ?? 0) === 1} disabled>Đang khóa (thao tác tại danh sách)</Checkbox></Form.Item></Space>
          {editing && <Card size="small" title="Thông tin hệ thống" style={{ marginTop: 8 }}><Space direction="vertical" size={2}><Text type="secondary">Tạo bởi {editing.lv006 || '—'} · {editing.lv005 || '—'}</Text><Text type="secondary">Cập nhật bởi {editing.lv009 || '—'} · {editing.lv010 || '—'}</Text><Text type="secondary">Lượt xem {editing.lv020 || 0} · Lượt click/download {editing.lv021 || 0}</Text></Space></Card>}
        </>}
        {isCategory && editing && <Card size="small" title="Thông tin hệ thống"><Text type="secondary">Tạo bởi {editing.lv007 || '—'} · {editing.lv008 || '—'} · Cập nhật bởi {editing.lv009 || '—'} · {editing.lv010 || '—'}</Text></Card>}
      </Form>
    </Drawer>
  </div>;
}
