import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Checkbox, Col, DatePicker, Divider, Drawer, Dropdown, Form, Image, Input, InputNumber, message, Modal, Popconfirm, Popover, Row, Select, Space, Switch, Table, Tabs, Tag, Tooltip, Typography } from 'antd';
import { CopyOutlined, DownloadOutlined, EditOutlined, ExportOutlined, LinkOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { lv_LoadDataAPI, getImageUrlFromToken, uploadImageToTokenSystem } from '../../../services/apiServices';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { Database, Image as ImageIcon, Plus, Search, Trash2 } from 'lucide-react';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const TABLE = 'wb_lv0077';
const { Text } = Typography;
const empty = { lv002: '', lv003: '', lv004: '', lv005: '', lv008: null, lv009: 1, lv012: '', lv013: '', lv014: null, lv015: '', lv016: 0, lv017: 0, lv018: '', lv019: null };
const versionParts = (version) => {
  const match = String(version ?? '').trim().match(/^[^\d]*(\d+(?:\.\d+)*)/);
  return match ? match[1].split('.').map((part) => Number(part)) : null;
};
const compareVersions = (left, right) => {
  const leftParts = versionParts(left);
  const rightParts = versionParts(right);
  if (!leftParts || !rightParts) return String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' });
  const count = Math.max(leftParts.length, rightParts.length);
  for (let index = 0; index < count; index += 1) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }
  return 0;
};
const bumpVersion = (version, releaseType) => {
  const match = String(version ?? '').trim().match(/^([^\d]*)(\d+(?:\.\d+)*)(.*)$/);
  if (!match) return '';
  const parts = match[2].split('.').map((part) => Number(part));
  while (parts.length < 3) parts.push(0);
  parts.length = 3;
  if (releaseType === 'upgrade') {
    parts[1] += 1;
    parts[2] = 0;
  } else {
    parts[2] += 1;
  }
  return `${match[1]}${parts.join('.')}${match[3]}`;
};

export default function QuanLyDownloads() {
  const [rows, setRows] = useState([]); const [childRows, setChildRows] = useState([]); const [loading, setLoading] = useState(false); const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState(''); const [drawer, setDrawer] = useState(false); const [editing, setEditing] = useState(null);
  const [form] = Form.useForm(); const [quick, setQuick] = useState({ ...empty }); const [selected, setSelected] = useState([]);
  const [quickImageFiles, setQuickImageFiles] = useState([]);
  const [imageFiles, setImageFiles] = useState([]); const [imageLoading, setImageLoading] = useState(false);
  const [platformImageFiles, setPlatformImageFiles] = useState([]); const [platformImageLoading, setPlatformImageLoading] = useState(false);
  const [newPlatform, setNewPlatform] = useState({ lv013: '', lv005: '', lv008: null, lv009: 1, lv014: null, lv015: '', lv017: 0, lv018: '', lv012: '' });
  const [queuedPlatforms, setQueuedPlatforms] = useState([]); const [savedPendingRoot, setSavedPendingRoot] = useState(null);
  const [activeDrawerTab, setActiveDrawerTab] = useState('app');
  const [inlineUploadingImage, setInlineUploadingImage] = useState(false);
  const [parentOptions, setParentOptions] = useState([]); const [softwareOptions, setSoftwareOptions] = useState([]); const [softwareLoading, setSoftwareLoading] = useState(false);
  const [releaseType, setReleaseType] = useState('patch');
  const selectedParentId = Form.useWatch('lv019', form);
  const selectedSoftwareCode = Form.useWatch('lv002', form);
  const selectedSoftwareName = Form.useWatch('lv003', form);
  const familyParent = editing ? (Number(editing.lv019) > 0 ? (rows.find((row) => String(row.lv001) === String(editing.lv019)) || parentOptions.find((row) => String(row.lv001) === String(editing.lv019))) : editing) : null;
  const familyChildren = familyParent ? childRows.filter((row) => String(row.lv019 || '') === String(familyParent.lv001)) : [];
  const isPlatformRecord = Boolean(editing && Number(editing.lv019) > 0);

  const loadData = useCallback(async (curPage = 1, maxRows = 20) => {
    const pageNumber = Number.isFinite(Number(curPage)) ? Math.max(1, Number(curPage)) : 1;
    const rowsPerPage = Number.isFinite(Number(maxRows)) ? Math.max(1, Number(maxRows)) : 20;
    setLoading(true);
    setSoftwareLoading(true);
    try {
      await lv_LoadDataAPI(TABLE, 'listJSON', { prefTable: TABLE, curPage: pageNumber, maxRows: rowsPerPage, searchText: search });
      const [result, parentsResult, platformsResult, softwareResult] = await Promise.all([
        lv_LoadDataAPI(TABLE, 'loadWebsiteData', { searchText: search }),
        lv_LoadDataAPI(TABLE, 'loadDownloadParents', {}),
        lv_LoadDataAPI(TABLE, 'loadDownloadPlatforms', {}),
        lv_LoadDataAPI(TABLE, 'loadDownloadSoftwareOptions', {}),
      ]);
      const list = Array.isArray(result) ? result : Array.isArray(result?.data) ? result.data : [];
      const parents = Array.isArray(parentsResult) ? parentsResult : Array.isArray(parentsResult?.data) ? parentsResult.data : [];
      setRows(list.map((row) => ({ ...row, key: row.lv001 })));
      const platforms = Array.isArray(platformsResult) ? platformsResult : Array.isArray(platformsResult?.data) ? platformsResult.data : [];
      const software = Array.isArray(softwareResult) ? softwareResult : Array.isArray(softwareResult?.data) ? softwareResult.data : [];
      setChildRows(platforms);
      setParentOptions(parents);
      setSoftwareOptions(software);
    } catch (error) { message.error(error?.message || 'Không thể tải danh sách Downloads.'); }
    finally { setLoading(false); setSoftwareLoading(false); }
  }, [search]);
  useEffect(() => { loadData(); }, [loadData]);

  const persist = async (func, payload) => {
    const result = await lv_LoadDataAPI(TABLE, func, payload);
    if (result?.success === false) throw new Error(result.message || 'Không thể lưu dữ liệu.');
    return result;
  };
  const openCreate = () => {
    if (savedPendingRoot) { setEditing(null); setActiveDrawerTab('platform'); setDrawer(true); return; }
    setEditing(null); setReleaseType('patch'); setQueuedPlatforms([]); setSavedPendingRoot(null); setActiveDrawerTab('app'); form.setFieldsValue({ ...empty, lv008: null }); setNewPlatform({ lv013: '', lv005: '', lv008: null, lv009: 1, lv014: null, lv015: '', lv017: 0, lv018: '', lv012: '' }); setImageFiles([]); setPlatformImageFiles([]); setDrawer(true);
  };
  const openEdit = (record) => {
    if (savedPendingRoot) { message.warning('Lưu xong các platform đang chờ trước khi mở bản ghi khác.'); return; }
    setEditing(record); setReleaseType(null); setQueuedPlatforms([]); setSavedPendingRoot(null); setActiveDrawerTab(Number(record.lv019) > 0 ? 'platform' : 'app'); form.setFieldsValue({ ...record, lv008: record.lv008 ? dayjs(record.lv008) : null }); setNewPlatform({ lv013: '', lv005: '', lv008: null, lv009: 1, lv014: null, lv015: '', lv017: 0, lv018: '', lv012: '' }); setPlatformImageFiles([]);
    setImageFiles(record.lv018 ? [{ uid: '-1', name: 'download-image', status: 'done', url: getImageUrlFromToken(record.lv018) }] : []); setDrawer(true);
  };
  const latestVersionFor = (code, name, legacyCode) => parentOptions
    .filter((row) => String(row.lv003) === String(name) && (String(row.lv002) === String(code) || (legacyCode && String(row.lv002) === String(legacyCode))) && row.lv004)
    .map((row) => String(row.lv004))
    .reduce((latest, version) => !latest || compareVersions(version, latest) > 0 ? version : latest, '');
  const chooseSoftware = (code, target, name) => {
    const currentName = target === 'quick' ? quick.lv003 : form.getFieldValue('lv003');
    const app = softwareOptions.find((row) => String(row.lv002) === String(code) && String(row.lv003) === String(currentName))
      || softwareOptions.find((row) => String(row.lv002) === String(code))
      || softwareOptions.find((row) => String(row.lv003) === String(name));
    if (target === 'quick') {
      setQuick((current) => ({ ...current, lv002: app?.lv002 || '', lv003: app?.lv003 || '', lv004: app ? bumpVersion(latestVersionFor(app.lv002, app.lv003, app.productCode), 'patch') : '' }));
      return;
    }
    form.setFieldsValue({ lv002: app?.lv002 || '', lv003: app?.lv003 || '' });
    if (!editing || String(app?.lv002) !== String(editing.lv002) || String(app?.lv003) !== String(editing.lv003)) form.setFieldValue('lv004', app ? bumpVersion(latestVersionFor(app.lv002, app.lv003, app.productCode), releaseType || 'patch') : '');
  };
  const changeReleaseType = (type, checked) => {
    const nextType = checked ? type : null;
    setReleaseType(nextType);
    const selectedSoftware = softwareOptions.find((row) => String(row.lv002) === String(selectedSoftwareCode) && String(row.lv003) === String(selectedSoftwareName));
    const latest = latestVersionFor(selectedSoftwareCode, selectedSoftwareName, selectedSoftware?.productCode);
    if (checked && latest) form.setFieldValue('lv004', bumpVersion(latest, type));
  };
  const doSave = async (values) => {
    if (Number(values.lv019) > 0 && (!values.lv013 || !values.lv005)) { setActiveDrawerTab('platform'); message.warning('Bản ghi thuộc phiên bản cha cần có platform và link download.'); return; }
    if (Number(values.lv019) > 0 && queuedPlatforms.length > 0) { setActiveDrawerTab('platform'); message.warning('Đang có platform chờ gắn vào version mới. Hãy xóa các mục chờ hoặc bỏ chọn phiên bản gốc trước khi lưu.'); return; }
    const save = async () => {
      setSaving(true);
      let rootWasSaved = Boolean(savedPendingRoot);
      let rootForPlatforms = savedPendingRoot;
      let remainingPlatforms = [...queuedPlatforms];
      try {
        const payload = { ...values, lv008: values.lv008 ? values.lv008.format('YYYY-MM-DD HH:mm:ss') : '', lv009: Number(values.lv009 ?? 1), lv016: Number(values.lv016 ?? 0), lv017: Number(values.lv017 ?? 0), lv014: values.lv014 || 0 };
        if (editing) {
          payload.lv001 = editing.lv001;
          await persist('updateWebsiteRecord', payload);
        } else if (savedPendingRoot) {
          payload.lv001 = savedPendingRoot.lv001;
          await persist('updateWebsiteRecord', payload);
        } else {
          const result = await persist('createWebsiteRecord', payload);
          if (Number(payload.lv019) > 0) {
            message.success('Đã thêm platform cho phiên bản gốc.'); setDrawer(false); await loadData(); return;
          }
          if (queuedPlatforms.length > 0) {
            rootWasSaved = true;
            const rootId = Number(result?.lv001 || 0);
            if (!rootId) throw new Error('Version đã được tạo nhưng chưa nhận được mã phiên bản gốc để lưu platform. Hãy tải lại dữ liệu rồi mở version để thêm platform.');
            rootForPlatforms = { ...payload, lv001: rootId };
            setSavedPendingRoot(rootForPlatforms);
          }
        }
        if (queuedPlatforms.length > 0) {
          if (!rootForPlatforms?.lv001) throw new Error('Không tìm thấy mã phiên bản gốc để gắn platform.');
          for (const platform of [...queuedPlatforms]) {
            await persist('createWebsiteRecord', {
              lv002: rootForPlatforms.lv002,
              lv003: rootForPlatforms.lv003,
              lv004: rootForPlatforms.lv004,
              lv005: platform.lv005,
              lv008: platform.lv008 ? platform.lv008.format('YYYY-MM-DD HH:mm:ss') : '',
              lv009: Number(platform.lv009 ?? 1),
              lv012: platform.lv012 || '',
              lv013: platform.lv013,
              lv014: platform.lv014 || 0,
              lv015: platform.lv015 || '',
              lv016: 0,
              lv017: Number(platform.lv017 ?? 0),
              lv018: platform.lv018 || '',
              lv019: Number(rootForPlatforms.lv001),
            });
            remainingPlatforms = remainingPlatforms.filter((item) => item.draftKey !== platform.draftKey);
            setQueuedPlatforms(remainingPlatforms);
          }
        }
        const successMessage = editing ? 'Đã cập nhật download.' : queuedPlatforms.length > 0 ? `Đã tạo version và lưu ${queuedPlatforms.length} platform.` : 'Đã thêm download.';
        message.success(successMessage);
        setQueuedPlatforms([]); setSavedPendingRoot(null); setDrawer(false); await loadData();
      } catch (error) {
        setQueuedPlatforms(remainingPlatforms);
        if (rootWasSaved) {
          setActiveDrawerTab('platform');
          message.error(`Version gốc đã được lưu. Còn ${remainingPlatforms.length} platform chưa lưu; bạn có thể sửa/xóa mục lỗi rồi bấm lưu tiếp. ${error.message || ''}`);
          await loadData();
        } else message.error(error.message || 'Không thể lưu download.');
      }
      finally { setSaving(false); }
    };
    if (editing && Number(editing.lv017) === 1) {
      Modal.confirm({ title: 'Bản ghi đang bị khóa', content: `Bản ghi ${editing.lv001}-${editing.lv002}-${editing.lv004} sẽ được mở khóa để cập nhật dữ liệu. Bạn có muốn tiếp tục không?`, okText: 'Mở khóa và lưu', cancelText: 'Hủy', onOk: async () => {
        setSaving(true);
        try { await persist('setDownloadFlag', { lv001: editing.lv001, field: 'lv017', value: 0 }); editing.lv017 = 0; await doSave(values); }
        catch (error) { message.error(error.message || 'Không thể mở khóa bản ghi.'); setSaving(false); }
      } });
      return;
    }
    await save();
  };
  const setFlag = async (record, field, value) => {
    if (field === 'lv009' && Number(record.lv017) === 1) { message.warning(`Bản ghi ${record.lv001}-${record.lv002}-${record.lv004} đang bị khóa. Hãy mở khóa trước khi đổi trạng thái.`); return; }
    try { const result = await persist('setDownloadFlag', { lv001: record.lv001, field, value: value ? 1 : 0 }); setEditing((current) => current && String(current.lv001) === String(record.lv001) ? { ...current, [field]: value ? 1 : 0 } : current); message.success(result.message || 'Đã cập nhật trạng thái.'); await loadData(); }
    catch (error) { message.error(error.message || 'Không thể cập nhật trạng thái.'); }
  };
  const insertQuick = async () => {
    if (!quick.lv002 || !quick.lv003 || !quick.lv004 || (Number(quick.lv019) > 0 && (!quick.lv005 || !quick.lv013))) { message.warning('Nhập mã ứng dụng, tên, version và link download để thêm nhanh.'); return; }
    setSaving(true); try { await persist('createWebsiteRecord', quick); setQuick({ ...empty }); setQuickImageFiles([]); message.success('Đã thêm download.'); await loadData(); }
    catch (error) { message.error(error.message || 'Không thể thêm download.'); } finally { setSaving(false); }
  };
  const selectParent = (id, target) => {
    const parent = parentOptions.find((row) => String(row.lv001) === String(id));
    if (target === 'quick') {
      setQuick((current) => ({ ...current, lv019: id || null, ...(parent ? { lv002: parent.lv002, lv003: parent.lv003, lv004: parent.lv004 } : {}) }));
      return;
    }
    form.setFieldsValue({ lv019: id || null, ...(parent ? { lv002: parent.lv002, lv003: parent.lv003, lv004: parent.lv004 } : {}) });
  };
  const addPlatform = async () => {
    if (!familyParent) return;
    if (!newPlatform.lv013 || !newPlatform.lv005) { message.warning('Chọn platform và nhập link download.'); return; }
    setSaving(true);
    try {
      await persist('createWebsiteRecord', { lv002: familyParent.lv002, lv003: familyParent.lv003, lv004: familyParent.lv004, lv005: newPlatform.lv005, lv008: newPlatform.lv008 ? newPlatform.lv008.format('YYYY-MM-DD HH:mm:ss') : '', lv009: Number(newPlatform.lv009 ?? 1), lv012: newPlatform.lv012 || '', lv013: newPlatform.lv013, lv014: newPlatform.lv014 || 0, lv015: newPlatform.lv015 || '', lv016: 0, lv017: Number(newPlatform.lv017 ?? 0), lv018: newPlatform.lv018 || '', lv019: familyParent.lv001 });
      setNewPlatform({ lv013: '', lv005: '', lv008: null, lv009: 1, lv014: null, lv015: '', lv017: 0, lv018: '', lv012: '' }); setPlatformImageFiles([]); message.success('\u0110\u00e3 th\u00eam platform cho phi\u00ean b\u1ea3n.'); await loadData();
    } catch (error) { message.error(error.message || 'Kh\u00f4ng th\u1ec3 th\u00eam platform.'); }
    finally { setSaving(false); }
  };
  const queueNewVersionPlatform = () => {
    if (!newPlatform.lv013 || !newPlatform.lv005) { message.warning('Chọn platform và nhập link download trước khi thêm vào danh sách.'); return; }
    setQueuedPlatforms((current) => [...current, { ...newPlatform, draftKey: `${Date.now()}-${current.length}` }]);
    setNewPlatform({ lv013: '', lv005: '', lv008: null, lv009: 1, lv014: null, lv015: '', lv017: 0, lv018: '', lv012: '' });
    setPlatformImageFiles([]);
    message.success('Platform đã được thêm vào danh sách chờ lưu cùng version mới.');
  };
  const handlePlatformImageUpload = async ({ file, onSuccess, onError }) => {
    setPlatformImageLoading(true);
    try {
      const result = await uploadImageToTokenSystem(file, newPlatform.lv018 || '', 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Image upload failed.');
      setNewPlatform((current) => ({ ...current, lv018: result.token }));
      setPlatformImageFiles([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
      onSuccess?.('ok'); message.success('Image uploaded.');
    } catch (error) { onError?.(error); message.error(error.message || 'Could not upload the image.'); }
    finally { setPlatformImageLoading(false); }
  };
  async function submitDelete(ids, confirmCascadeDelete = false, confirmedPlatformIds = []) {
    try {
      const result = await lv_LoadDataAPI(TABLE, 'deleteWebsiteRecord', { ids, confirmCascadeDelete, confirmedPlatformIds });
      if (result?.requiresConfirmation && Array.isArray(result.platforms)) {
        confirmDeleteWithPlatforms(ids, result.platforms);
        return;
      }
      if (result?.success === false) throw new Error(result.message || 'Không thể xóa các bản ghi.');
      const deletedCount = ids.length + (confirmCascadeDelete ? confirmedPlatformIds.length : 0);
      message.success('Đã xóa ' + deletedCount + ' bản ghi.');
      setSelected([]);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa các bản ghi.');
    }
  }

  function confirmDeleteWithPlatforms(ids, platforms) {
    const roots = new Map([...parentOptions, ...rows].map((row) => [String(row.lv001), row]));
    const columns = [
      {
        title: 'Version gốc',
        key: 'root',
        render: (_, row) => {
          const root = roots.get(String(row.lv019));
          return root ? root.lv002 + ' · ' + root.lv004 : 'ID ' + row.lv019;
        },
      },
      { title: 'ID platform', dataIndex: 'lv001', width: 100 },
      { title: 'Platform', dataIndex: 'lv013', width: 150, render: (value) => value || '—' },
      {
        title: 'Trạng thái',
        dataIndex: 'lv017',
        width: 120,
        render: (value) => Number(value) === 1
          ? <Tag color="orange">Đang khóa</Tag>
          : <Tag color="green">Đang mở</Tag>,
      },
    ];

    Modal.confirm({
      title: platforms.length ? 'Version đang có ' + platforms.length + ' platform tải xuống' : 'Danh sách platform đã thay đổi',
      width: 820,
      okText: platforms.length ? 'Xóa ' + ids.length + ' version và ' + platforms.length + ' platform' : 'Xóa version đã chọn',
      okType: 'danger',
      cancelText: 'Hủy',
      content: (
        <div>
          <p>
            Nếu xác nhận, hệ thống sẽ xóa các version đã chọn cùng toàn bộ platform trong bảng,
            kể cả version hoặc platform đang khóa.
          </p>
          <Table
            size="small"
            rowKey="lv001"
            pagination={false}
            locale={{ emptyText: 'Không còn platform con.' }}
            columns={columns}
            dataSource={platforms}
          />
        </div>
      ),
      onOk: () => submitDelete(ids, true, platforms.map((row) => row.lv001)),
    });
  }

  function deleteSelected() {
    const ids = [...selected];
    if (!ids.length) return;
    const selectedIds = new Set(ids.map(String));
    const platforms = childRows.filter((row) => selectedIds.has(String(row.lv019)));

    if (platforms.length) {
      confirmDeleteWithPlatforms(ids, platforms);
      return;
    }

    Modal.confirm({
      title: 'Xóa ' + ids.length + ' bản ghi đã chọn?',
      content: 'Thao tác này không thể hoàn tác.',
      okText: 'Xóa',
      okType: 'danger',
      cancelText: 'Hủy',
      onOk: () => submitDelete(ids),
    });
  }
  const customUpload = async ({ file, onSuccess, onError }) => {
    setImageLoading(true); try { const result = await uploadImageToTokenSystem(file, form.getFieldValue('lv018') || '', 'auto'); if (!result.success || !result.token) throw new Error(result.message || 'Tải ảnh thất bại.'); form.setFieldValue('lv018', result.token); setImageFiles([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]); onSuccess('ok'); message.success('Đã tải ảnh lên.'); } catch (error) { onError(error); message.error(error.message); } finally { setImageLoading(false); }
  };
  const handleQuickImageUpload = async ({ file, onSuccess, onError }) => {
    setImageLoading(true);
    try {
      const result = await uploadImageToTokenSystem(file, quick.lv018 || '', 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Không thể tải ảnh lên.');
      setQuick((current) => ({ ...current, lv018: result.token }));
      setQuickImageFiles([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
      onSuccess?.('ok'); message.success('Đã tải ảnh lên.');
    } catch (error) { onError?.(error); message.error(error.message || 'Không thể tải ảnh lên.'); }
    finally { setImageLoading(false); }
  };
  const saveTableImageToken = async (record, token) => {
    setInlineUploadingImage(true);
    try {
      await persist('updateWebsiteRecord', { lv001: record.lv001, lv018: token });
      setRows((current) => current.map((row) => String(row.lv001) === String(record.lv001) ? { ...row, lv018: token } : row));
      message.success('Đã cập nhật ảnh ứng dụng.');
    } catch (error) { message.error(error.message || 'Không thể cập nhật ảnh ứng dụng.'); }
    finally { setInlineUploadingImage(false); }
  };
  const handleInlineImageUpload = (record) => async ({ file, onSuccess, onError }) => {
    setInlineUploadingImage(true);
    try {
      const result = await uploadImageToTokenSystem(file, record.lv018 || '', 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Không thể tải ảnh lên.');
      await persist('updateWebsiteRecord', { lv001: record.lv001, lv018: result.token });
      setRows((current) => current.map((row) => String(row.lv001) === String(record.lv001) ? { ...row, lv018: result.token } : row));
      onSuccess?.('ok'); message.success('Đã cập nhật ảnh ứng dụng.');
    } catch (error) { message.error(error.message || 'Không thể tải ảnh lên.'); onError?.(error); }
    finally { setInlineUploadingImage(false); }
  };
  const renderEmptyTableImageUpload = (record) => (
    <Popover trigger="click" placement="right" title="Cập nhật ảnh ứng dụng" content={<div onClick={(event) => event.stopPropagation()}><TokenImageUpload fileList={[]} customRequest={handleInlineImageUpload(record)} onTokenApply={(token) => saveTableImageToken(record, token)} loading={inlineUploadingImage} buttonText="Chọn file ảnh" tokenButtonText="Dán token" uploadButtonProps={{ size: 'small' }} tokenButtonProps={{ size: 'small' }} uploadProps={{ showUploadList: false }} /></div>}>
      <Tooltip title="Bấm để tải ảnh hoặc dán token"><button type="button" onClick={(event) => event.stopPropagation()} style={{ width: 44, height: 44, border: '1px dashed #cbd5e1', borderRadius: 8, background: '#f8fafc', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><ImageIcon size={18} /></button></Tooltip>
    </Popover>
  );
  const renderTableImageReplace = (record) => (
    <Popover trigger="click" placement="right" title="Thay ảnh ứng dụng" content={<div onClick={(event) => event.stopPropagation()}><TokenImageUpload fileList={[]} customRequest={handleInlineImageUpload(record)} onTokenApply={(token) => saveTableImageToken(record, token)} loading={inlineUploadingImage} buttonText="Thay ảnh" tokenButtonText="Dán token" uploadButtonProps={{ size: 'small' }} tokenButtonProps={{ size: 'small' }} uploadProps={{ showUploadList: false }} /></div>}>
      <Tooltip title="Thay ảnh"><Button type="text" size="small" icon={<UploadOutlined style={{ fontSize: 12, color: '#722ed1' }} />} onClick={(event) => event.stopPropagation()} style={{ width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }} /></Tooltip>
    </Popover>
  );
  const copyImageUrlToClipboard = async (token) => { try { await navigator.clipboard.writeText(getImageUrlFromToken(token)); message.success('Đã sao chép địa chỉ ảnh.'); } catch { message.error('Không thể sao chép địa chỉ ảnh.'); } };
  const copyImageToClipboard = async (token) => {
    try {
      const response = await fetch(getImageUrlFromToken(token), { mode: 'cors' });
      const blob = await response.blob();
      const sourceUrl = URL.createObjectURL(blob);
      const image = new window.Image();
      image.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = sourceUrl; });
      const pngBlob = await new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Image conversion failed')), 'image/png');
      });
      URL.revokeObjectURL(sourceUrl);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      message.success('Đã sao chép hình ảnh.');
    } catch { message.error('Không thể sao chép hình ảnh vào clipboard.'); }
  };
  const columns = useMemo(() => [
    { title: 'Mã', dataIndex: 'lv001', key: 'lv001', width: 75, sorter: (a,b) => Number(a.lv001)-Number(b.lv001) },
    { title: 'Mã ứng dụng', dataIndex: 'lv002', key: 'lv002', width: 140, sorter: (a,b) => String(a.lv002).localeCompare(String(b.lv002)) },
    { title: 'Tên ứng dụng', dataIndex: 'lv003', key: 'lv003', width: 180, sorter: (a,b) => String(a.lv003).localeCompare(String(b.lv003)) },
    { title: 'Version', dataIndex: 'lv004', key: 'lv004', width: 100 },
    { title: 'Mã cha', dataIndex: 'lv019', key: 'lv019', width: 95, toggleable: false, render: (value) => value || '—' },
    { title: 'Platform', dataIndex: 'lv013', key: 'lv013', width: 110 },
    { title: 'Link download', dataIndex: 'lv005', key: 'lv005', width: 240, render: (url) => url ? <a href={url} target="_blank" rel="noreferrer">Tải xuống <DownloadOutlined /></a> : '—' },
    { title: 'Ghi chú / Release notes', dataIndex: 'lv012', key: 'lv012', width: 240, ellipsis: true, render: (value) => value ? <Tooltip title={value}><span>{value}</span></Tooltip> : <Text type="secondary">—</Text> },
    {
      title: 'Hình ảnh', dataIndex: 'lv018', key: 'lv018', width: 150, align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return null;
        if (!value) return Number(record.lv017) === 1 ? <Tooltip title="Bản ghi đang bị khóa"><Text type="secondary">Đang khóa</Text></Tooltip> : renderEmptyTableImageUpload(record);
        const imageUrl = getImageUrlFromToken(value);
        const openImage = () => window.open(imageUrl, '_blank', 'noopener,noreferrer');
        const menuItems = [
          { key: 'copy-image', label: 'Sao chép hình ảnh', icon: <CopyOutlined />, onClick: () => copyImageToClipboard(value) },
          { key: 'copy-url', label: 'Sao chép địa chỉ hình ảnh', icon: <LinkOutlined />, onClick: () => copyImageUrlToClipboard(value) },
          { key: 'open-image', label: 'Mở trong tab mới', icon: <ExportOutlined />, onClick: openImage },
        ];
        return (
          <div onClick={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Dropdown menu={{ items: menuItems }} trigger={['contextMenu']}>
              <div style={{ cursor: 'context-menu', display: 'inline-block' }}><Image width={50} height={50} src={imageUrl} style={{ borderRadius: 6, objectFit: 'cover' }} /></div>
            </Dropdown>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
              <Tooltip title="Sao chép hình ảnh"><Button type="text" size="small" icon={<CopyOutlined style={{ fontSize: 12, color: '#1890ff' }} />} onClick={(event) => { event.stopPropagation(); copyImageToClipboard(value); }} style={{ width: 22, height: 22, padding: 0 }} /></Tooltip>
              <Tooltip title="Sao chép địa chỉ hình ảnh"><Button type="text" size="small" icon={<LinkOutlined style={{ fontSize: 12, color: '#52c41a' }} />} onClick={(event) => { event.stopPropagation(); copyImageUrlToClipboard(value); }} style={{ width: 22, height: 22, padding: 0 }} /></Tooltip>
              <Tooltip title="Mở trong tab mới"><Button type="text" size="small" icon={<ExportOutlined style={{ fontSize: 12, color: '#fa8c16' }} />} onClick={(event) => { event.stopPropagation(); openImage(); }} style={{ width: 22, height: 22, padding: 0 }} /></Tooltip>
              {Number(record.lv017) === 1 ? <Tooltip title="Mở khóa trước khi thay ảnh"><Text type="secondary">Khóa</Text></Tooltip> : renderTableImageReplace(record)}
            </div>
          </div>
        );
      },
    },
    { title: 'Hoạt động', dataIndex: 'lv009', key: 'lv009', width: 110, render: (v,r) => <Checkbox checked={Number(v)===1} onChange={e=>setFlag(r,'lv009',e.target.checked)} /> },
    { title: 'Latest', dataIndex: 'lv016', key: 'lv016', width: 90, render: (v) => Number(v)===1 ? <Tag color="blue">Mới nhất</Tag> : '—' },
    { title: 'Khóa tải', dataIndex: 'lv017', key: 'lv017', width: 100, render: (v,r) => <Tooltip title={Number(v)===1 ? `Bản ghi ${r.lv001}-${r.lv002}-${r.lv004} đang bị khóa. Mở khóa trước khi sửa thông tin.` : 'Tải xuống đang mở'}><Checkbox checked={Number(v)===1} onChange={e=>setFlag(r,'lv017',e.target.checked)} /></Tooltip> },
    { title: 'Hết hạn', dataIndex: 'lv008', key: 'lv008', width: 150 },
    { title: 'Thao tác', key: 'actions', fixed: 'right', width: 105, render: (_,r) => <Button size="small" icon={<EditOutlined/>} onClick={()=>openEdit(r)}>Chi tiết</Button> },
  ], [inlineUploadingImage, loadData]);
  const cmsTable = useCmsTableColumns({ tableName: TABLE, columns, requiredKeys: ['lv001'], onReload: loadData, pageSize: 20, hasQuickRow: true });
  const pageSize = Number(cmsTable.meta?.maxRows || 20);
  const softwareCodeOptions = Array.from(new Map(softwareOptions.map((app) => [String(app.lv002), {
    value: app.lv002,
    label: `${app.lv002} · ${app.categoryName || 'Phần mềm'}`,
  }])).values());
  const selectedSoftware = softwareOptions.find((app) =>
    String(app.lv003) === String(selectedSoftwareName)
    && (String(app.lv002) === String(selectedSoftwareCode) || String(app.productCode) === String(selectedSoftwareCode))
  );
  const selectedParentRecord = parentOptions.find((row) => String(row.lv001) === String(selectedParentId));
  const parentSelectionDisabled = Boolean(editing && !Number(editing.lv019) && familyChildren.length > 0);
  const parentFieldHelp = parentSelectionDisabled
    ? 'Bản ghi này là phiên bản gốc và đã có platform con nên không thể gắn vào một phiên bản gốc khác.'
    : selectedParentRecord
      ? `Đã chọn bản gốc ${selectedParentRecord.lv002} · ${selectedParentRecord.lv003} · Version ${selectedParentRecord.lv004}. Khi lưu, bản ghi này sẽ là một platform tải xuống thuộc phiên bản đó; mã, tên và version được kế thừa.`
      : 'Chọn một phiên bản gốc hiện có nếu muốn thêm platform download cho ứng dụng/version đó. Để tạo ứng dụng hoặc version mới, hãy để trống, lưu trước rồi thêm platform trong tab Platform.';
  const latestSelectedVersion = latestVersionFor(
    selectedSoftware?.lv002 || selectedSoftwareCode,
    selectedSoftwareName,
    selectedSoftware?.productCode,
  );

  const liveColumns = cmsTable.displayColumns.filter((column) => !['lv019', 'lv013', 'lv005'].includes(column.dataIndex)).map((column) => {
    if (column.key === 'lv001') return { ...column, render: (_, record) => record.isQuickRow ? <Text type="secondary">Tự động</Text> : record.lv001 };
    if (column.dataIndex === 'lv019') return { ...column, render: (_, record) => record.isQuickRow ? <Select size="small" allowClear showSearch optionFilterProp="label" value={quick.lv019 ?? undefined} placeholder="Bản gốc để thêm platform" style={{ width: 190 }} options={parentOptions.map((row) => ({ value: Number(row.lv001), label: `${row.lv002} · ${row.lv003} · Version ${row.lv004} — thêm platform` }))} onChange={(value) => selectParent(value, 'quick')} /> : (record.lv019 || '—') };
    if (column.key === 'lv018') return { ...column, render: (value, record, ...args) => record.isQuickRow ? <TokenImageUpload listType="picture" fileList={quickImageFiles} customRequest={handleQuickImageUpload} onRemove={() => { setQuick((current) => ({ ...current, lv018: '' })); setQuickImageFiles([]); }} onTokenApply={(token) => { setQuick((current) => ({ ...current, lv018: token })); setQuickImageFiles([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]); }} buttonText="Ảnh ứng dụng" uploadButtonProps={{ size: 'small' }} tokenButtonProps={{ size: 'small' }} uploadProps={{ showUploadList: { showPreviewIcon: false } }} /> : column.render(value, record, ...args) };
    if (['lv009', 'lv017'].includes(column.dataIndex)) return { ...column, render: (value, record, ...args) => record.isQuickRow ? <Text type="secondary">—</Text> : column.render(value, record, ...args) };
    if (['lv002', 'lv003', 'lv004', 'lv005', 'lv012', 'lv013'].includes(column.dataIndex)) {
      return { ...column, render: (value, record) => {
        if (!record.isQuickRow) return value;
        const disabledForParent = Number(quick.lv019) > 0 && ['lv002', 'lv003', 'lv004'].includes(column.dataIndex);
        if (column.dataIndex === 'lv002') return <Select size="small" showSearch optionFilterProp="label" value={quick.lv002 || undefined} placeholder={column.title} disabled={disabledForParent} loading={softwareLoading} options={softwareCodeOptions} onChange={(code) => chooseSoftware(code, 'quick')} style={{ width: '100%' }} />;
        if (column.dataIndex === 'lv003') return <Select size="small" showSearch optionFilterProp="label" value={quick.lv003 || undefined} placeholder={column.title} disabled={disabledForParent} loading={softwareLoading} options={softwareOptions.map((app) => ({ value: app.lv003, label: `${app.lv003} · ${app.productCode}` }))} onChange={(name) => chooseSoftware(undefined, 'quick', name)} style={{ width: '100%' }} />;
        return <Input size="small" value={quick[column.dataIndex]} placeholder={column.title} disabled={disabledForParent} onChange={(event) => setQuick((old) => ({ ...old, [column.dataIndex]: event.target.value }))} />;
      } };
    }
    if (column.key === 'actions') return { ...column, render: (_, record) => record.isQuickRow ? <Button size="small" type="primary" loading={saving} onClick={insertQuick}>Thêm</Button> : column.render(_, record) };
    return column;
  });
  const selectedRecord = selected.length === 1 ? rows.find((row) => String(row.lv001) === String(selected[0])) : null;
  const queuedPlatformEditor = (
    <Card bordered={false} className={styles.cardShadow}>
      <Text type="secondary">Nhập thông tin platform tại đây. Khi bấm lưu, hệ thống sẽ tạo version ở tab 1 trước, sau đó lần lượt lưu các platform bên dưới vào version đó.</Text>
      {savedPendingRoot && <Card size="small" style={{ marginTop: 12, borderColor: '#faad14' }}><Text type="warning">Version gốc {savedPendingRoot.lv002} · {savedPendingRoot.lv003} · {savedPendingRoot.lv004} đã được lưu. Còn {queuedPlatforms.length} platform đang chờ.</Text></Card>}
      <Divider orientation="left">Thêm platform vào danh sách</Divider>
      <Row gutter={12}>
        <Col span={8}><Select value={newPlatform.lv013 || undefined} placeholder="Platform" options={['Windows', 'Android', 'Android APK', 'iOS', 'macOS', 'Linux', 'Web'].map((value) => ({ value, label: value }))} onChange={(value) => setNewPlatform((current) => ({ ...current, lv013: value }))} style={{ width: '100%' }} /></Col>
        <Col span={16}><Input value={newPlatform.lv005} placeholder="Link download" onChange={(event) => setNewPlatform((current) => ({ ...current, lv005: event.target.value }))} /></Col>
        <Col span={12}><DatePicker value={newPlatform.lv008} showTime placeholder="Ngày hết hạn" onChange={(value) => setNewPlatform((current) => ({ ...current, lv008: value }))} style={{ width: '100%', marginTop: 8 }} /></Col>
        <Col span={12}><InputNumber value={newPlatform.lv014} min={0} placeholder="Dung lượng file (bytes)" onChange={(value) => setNewPlatform((current) => ({ ...current, lv014: value }))} style={{ width: '100%', marginTop: 8 }} /></Col>
        <Col span={12} style={{ marginTop: 10 }}><Text>Trạng thái hoạt động </Text><Switch checked={Number(newPlatform.lv009) === 1} checkedChildren="Hoạt động" unCheckedChildren="Ngừng" onChange={(value) => setNewPlatform((current) => ({ ...current, lv009: value ? 1 : 0 }))} /></Col>
        <Col span={12} style={{ marginTop: 10 }}><Text>Khóa download </Text><Switch checked={Number(newPlatform.lv017) === 1} checkedChildren="Khóa" unCheckedChildren="Mở" onChange={(value) => setNewPlatform((current) => ({ ...current, lv017: value ? 1 : 0 }))} /></Col>
        <Col span={12}><Input value={newPlatform.lv015} placeholder="Checksum" onChange={(event) => setNewPlatform((current) => ({ ...current, lv015: event.target.value }))} style={{ marginTop: 8 }} /></Col>
        <Col span={12} style={{ marginTop: 8 }}><TokenImageUpload listType="picture" fileList={platformImageFiles} loading={platformImageLoading} customRequest={handlePlatformImageUpload} onRemove={() => { setNewPlatform((current) => ({ ...current, lv018: '' })); setPlatformImageFiles([]); }} onTokenApply={(token) => { setNewPlatform((current) => ({ ...current, lv018: token })); setPlatformImageFiles([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]); }} buttonText="Tải / chọn ảnh" uploadProps={{ showUploadList: { showPreviewIcon: false } }} /></Col>
        <Col span={24}><Input.TextArea value={newPlatform.lv012} rows={2} placeholder="Ghi chú / Release notes" onChange={(event) => setNewPlatform((current) => ({ ...current, lv012: event.target.value }))} style={{ marginTop: 8 }} /></Col>
        <Col span={24} style={{ textAlign: 'right', marginTop: 8 }}><Button type="primary" onClick={queueNewVersionPlatform}>Thêm platform vào danh sách</Button></Col>
      </Row>
      {queuedPlatforms.length > 0 && <>
        <Divider orientation="left">Platform sẽ được lưu cùng version ({queuedPlatforms.length})</Divider>
        <Table size="small" rowKey="draftKey" pagination={false} dataSource={queuedPlatforms} columns={[
          { title: 'Platform', dataIndex: 'lv013', width: 110 },
          { title: 'Link download', dataIndex: 'lv005', ellipsis: true, render: (url) => <Tooltip title={url}>{url}</Tooltip> },
          { title: 'Hạn', dataIndex: 'lv008', width: 145, render: (value) => value?.format?.('YYYY-MM-DD HH:mm') || '—' },
          { title: 'Thao tác', key: 'action', width: 86, render: (_, row) => <Popconfirm title="Xóa platform đang chờ?" onConfirm={() => setQueuedPlatforms((current) => current.filter((item) => item.draftKey !== row.draftKey))}><Button danger size="small">Xóa</Button></Popconfirm> },
        ]} />
      </>}
    </Card>
  );

  return (
    <div className={styles.khoContainer}>
      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}><Database size={15} /><span>Quản lý Downloads</span></div>
        <div className={styles.toolbarDivider} />
        <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>Thao tác:</span>
        <Button size="small" type="primary" icon={<Plus size={13} />} onClick={openCreate}>Thêm</Button>
        <Tooltip title={selectedRecord && Number(selectedRecord.lv017) === 1 ? 'Bản ghi đang khóa; có thể mở drawer và xác nhận mở khóa khi lưu.' : ''}>
          <span><Button size="small" icon={<EditOutlined />} type="primary" disabled={!selectedRecord} onClick={() => selectedRecord && openEdit(selectedRecord)}>Sửa</Button></span>
        </Tooltip>
        <Button size="small" danger icon={<Trash2 size={13} />} disabled={!selected.length} onClick={deleteSelected}>Xóa</Button>
        <Tooltip title="Làm mới dữ liệu"><Button size="small" icon={<ReloadOutlined style={{ fontSize: 12 }} />} onClick={() => loadData()}>Làm mới</Button></Tooltip>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {selected.length > 0 && <span style={{ fontSize: 12, color: '#8c8c8c' }}>Đã chọn <b>{selected.length}</b> dòng</span>}
          {cmsTable.selector}
        </div>
      </div>

      <Card className={styles.mainCard}>
        <div className={styles.filterSection} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Input size="small" allowClear prefix={<Search size={14} />} placeholder="Tìm theo mã ứng dụng, tên, version, platform..." value={search} onChange={(event) => setSearch(event.target.value || '')} style={{ width: 320 }} />
          <Tag color="blue">{rows.length} bản ghi</Tag>
        </div>
        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...rows]}
          columns={liveColumns}
          rowKey={(record) => record.lv001 ?? record.key}
          rowSelection={{ fixed: true, columnWidth: 42, selectedRowKeys: selected, onChange: setSelected, getCheckboxProps: (record) => ({ disabled: record.isQuickRow }) }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 350px)' }}
          tableLayout="fixed"
          onRow={(record) => ({
            onClick: (event) => {
              if (record.isQuickRow || event.target.closest?.('button, a, input, textarea, .ant-dropdown, .ant-popover, .ant-upload')) return;
              openEdit(record);
            },
            title: record.isQuickRow || Number(record.lv017) !== 1 ? undefined : `Bản ghi ${record.lv001}-${record.lv002}-${record.lv004} đang bị khóa. Khi lưu thay đổi, hệ thống sẽ yêu cầu xác nhận mở khóa.`,
            style: record.isQuickRow ? {} : { cursor: 'pointer', opacity: Number(record.lv017) === 1 ? 0.9 : 1 },
          })}
          pagination={{ ...cmsTable.paginationProps, total: cmsTable.totalRows || rows.length + Math.ceil(rows.length / pageSize), pageSize: pageSize + 1, showSizeChanger: true, showQuickJumper: true, pageSizeOptions: ['10', '20', '50', '100'], showTotal: (total) => `Tổng ${total - 1} bản ghi` }}
        />
      </Card>

      <Drawer
        title={<div style={{ fontSize: 18, fontWeight: 700 }}>{editing ? (isPlatformRecord ? `C\u1eadp nh\u1eadt platform: ${editing.lv013 || ''}` : `C\u1eadp nh\u1eadt download: ${editing.lv002} (${editing.lv004})`) : 'Th\u00eam download'}</div>}
        open={drawer}
        onClose={() => setDrawer(false)}
        width={860}
        placement="right"
        className={styles.khoDrawer}
        footer={<div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}><Button size="large" onClick={() => setDrawer(false)}>Hủy</Button><Button type="primary" size="large" loading={saving} onClick={() => form.submit()}>{savedPendingRoot ? `Lưu ${queuedPlatforms.length} platform còn lại` : editing ? 'Cập nhật' : Number(selectedParentId) > 0 ? 'Thêm platform' : 'Lưu version'}</Button></div>}
      >
        {editing && Number(editing.lv017) === 1 && <Card size="small" style={{ marginBottom: 16, borderColor: '#faad14' }}><Text type="warning">Bản ghi {editing.lv001}-{editing.lv002}-{editing.lv004} đang bị khóa. Khi lưu, hệ thống sẽ yêu cầu xác nhận mở khóa trước khi cập nhật.</Text></Card>}
        <Form form={form} layout="vertical" initialValues={empty} onFinish={doSave} className={styles.customForm}>
          <Tabs activeKey={activeDrawerTab} onChange={setActiveDrawerTab} destroyInactiveTabPane={false} items={[
            {
              key: 'app', label: '1. Th\u00f4ng tin \u1ee9ng d\u1ee5ng', children: <div className={styles.drawerTabContent}>
                {isPlatformRecord && familyParent && <Card size="small" className={styles.parentSummary}>
                  <Text type="secondary">{'Th\u00f4ng tin k\u1ebf th\u1eeba t\u1eeb phi\u00ean b\u1ea3n cha'}</Text>
                  <div className={styles.parentSummaryValue}>{familyParent.lv002} {'\u00b7'} {familyParent.lv003} {'\u00b7'} {familyParent.lv004}</div>
                  <Text type="secondary">Hoạt động: {Number(familyParent.lv009) === 1 ? 'Có' : 'Không'} · Latest: {Number(familyParent.lv016) === 1 ? 'Có' : 'Không'} · Khóa: {Number(familyParent.lv017) === 1 ? 'Có' : 'Không'}</Text>
                  {familyParent.lv012 && <div>{familyParent.lv012}</div>}
                  <Text type="secondary">Tạo bởi: {familyParent.lv006 || '—'} · {familyParent.lv007 || '—'} · Cập nhật bởi: {familyParent.lv010 || '—'} · {familyParent.lv011 || '—'}</Text>
                </Card>}
                <Card bordered={false} className={styles.cardShadow}>
                  <Divider orientation="center" className={styles.dividerSolid}>{'Th\u00f4ng tin chung'}</Divider>
                  <Row gutter={16}>
                    {!isPlatformRecord && <Col span={12}><Form.Item label={'M\u00e3 \u0111\u1ecbnh danh'} extra={'T\u1ef1 \u0111\u1ed9ng'}><Input value={editing?.lv001 || 'T\u1ef1 \u0111\u1ed9ng'} disabled /></Form.Item></Col>}
                    {!isPlatformRecord && <Col span={12}><Form.Item name="lv002" label={'M\u00e3 \u1ee9ng d\u1ee5ng'} rules={[{ required: true, message: 'Ch\u1ecdn m\u00e3 \u1ee9ng d\u1ee5ng' }]}><Select showSearch optionFilterProp="label" placeholder="Chọn mã ứng dụng" loading={softwareLoading} options={softwareCodeOptions} onChange={(code) => chooseSoftware(code, 'form')} disabled={Number(selectedParentId) > 0 || Boolean(savedPendingRoot)} /></Form.Item></Col>}
                    {!isPlatformRecord && <Col span={12}><Form.Item name="lv003" label={'T\u00ean \u1ee9ng d\u1ee5ng'} rules={[{ required: true, message: 'Ch\u1ecdn t\u00ean \u1ee9ng d\u1ee5ng' }]}><Select showSearch optionFilterProp="label" placeholder="Chọn tên ứng dụng" loading={softwareLoading} options={softwareOptions.map((app) => ({ value: app.lv003, label: `${app.lv003} · ${app.productCode}` }))} onChange={(name) => chooseSoftware(undefined, 'form', name)} disabled={Number(selectedParentId) > 0 || Boolean(savedPendingRoot)} /></Form.Item></Col>}
                    {!isPlatformRecord && <Col span={12}><Form.Item name="lv004" label="Version" extra={selectedSoftwareName ? <Text type="secondary">{latestSelectedVersion ? `Phiên bản mới nhất hiện tại: ${latestSelectedVersion}` : 'Ứng dụng chưa có phiên bản download trước đó.'}</Text> : 'Chọn ứng dụng để xem phiên bản mới nhất hiện tại.'} rules={[{ required: true, message: 'Nhập version' }, { validator: (_, value) => {
                      if (!value) return Promise.resolve();
                      const unchangedEditingVersion = editing && String(editing.lv003) === String(selectedSoftwareName) && String(editing.lv004) === String(value);
                      if (!latestSelectedVersion || unchangedEditingVersion || compareVersions(value, latestSelectedVersion) >= 0) return Promise.resolve();
                      return Promise.reject(new Error(`Version không được nhỏ hơn phiên bản gần nhất (${latestSelectedVersion}).`));
                    } }]}><Input maxLength={50} disabled={Number(selectedParentId) > 0 || Boolean(savedPendingRoot)} /></Form.Item></Col>}
                    {!isPlatformRecord && !editing && !savedPendingRoot && !(Number(selectedParentId) > 0) && <Col span={24}><Form.Item label="Loại phát hành"><Space size={20}><Checkbox checked={releaseType === 'patch'} onChange={(event) => changeReleaseType('patch', event.target.checked)}>Bản vá</Checkbox><Checkbox checked={releaseType === 'upgrade'} onChange={(event) => changeReleaseType('upgrade', event.target.checked)}>Bản nâng cấp</Checkbox></Space></Form.Item></Col>}
                    {!isPlatformRecord && <Col span={24}><Form.Item name="lv019" label="Phiên bản gốc (chọn để thêm platform)" extra={<Text type={selectedParentRecord ? 'warning' : 'secondary'}>{parentFieldHelp}</Text>}><Select allowClear showSearch optionFilterProp="label" disabled={parentSelectionDisabled || Boolean(savedPendingRoot)} placeholder={savedPendingRoot ? 'Version gốc đã được lưu' : parentSelectionDisabled ? 'Phiên bản gốc có platform con' : 'Để trống nếu đang tạo version mới'} options={parentOptions.filter((row) => String(row.lv001) !== String(editing?.lv001 || '')).map((row) => ({ value: Number(row.lv001), label: `${row.lv002} · ${row.lv003} · Version ${row.lv004} (chọn để thêm platform)` }))} onChange={(value) => selectParent(value, 'form')} /></Form.Item></Col>}
                    {editing && <Col span={24}><Text type="secondary">{'T\u1ea1o b\u1edfi'}: {editing.lv006 || '—'} · {editing.lv007 || '—'} · {'C\u1eadp nh\u1eadt b\u1edfi'}: {editing.lv010 || '—'} · {editing.lv011 || '—'}</Text></Col>}
                  </Row>
                </Card>
                {!isPlatformRecord && !(Number(selectedParentId) > 0) && <Card bordered={false} className={styles.cardShadow} style={{ marginTop: 12 }}>
                  <Divider orientation="center" className={styles.dividerSolid}>Trạng thái và ghi chú</Divider>
                  <Row gutter={12}>
                    <Col span={8}><Form.Item name="lv009" label="Hoạt động" valuePropName="checked" getValueFromEvent={(value) => value ? 1 : 0}><Switch checkedChildren="Bật" unCheckedChildren="Tắt" /></Form.Item></Col>
                    <Col span={8}><Form.Item name="lv016" label="Phiên bản mới nhất" valuePropName="checked" getValueFromEvent={(value) => value ? 1 : 0}><Switch checkedChildren="Mới nhất" unCheckedChildren="Không" /></Form.Item></Col>
                    <Col span={8}><Form.Item label="Khóa download"><Switch checked={Number(editing?.lv017 ?? 0) === 1} checkedChildren="Khóa" unCheckedChildren="Mở" onChange={(value) => editing && setFlag(editing, 'lv017', value)} /></Form.Item></Col>
                    <Col span={24}><Form.Item name="lv012" label="Ghi chú / Release notes"><Input.TextArea rows={3} maxLength={4000} /></Form.Item></Col>
                  </Row>
                </Card>}
              </div>,
            },
            {
              key: 'platform', label: queuedPlatforms.length ? `2. Platform (${queuedPlatforms.length})` : '2. Platform', children: <div className={styles.drawerTabContent}>
                {editing && familyParent && !isPlatformRecord ? <Card bordered={false} className={styles.cardShadow}>
                  <Divider orientation="left">{'Platform c\u1ee7a phi\u00ean b\u1ea3n'} {familyParent.lv002} / {familyParent.lv004}</Divider>
                  {familyChildren.length > 0 ? <Table
                    size="small"
                    rowKey="lv001"
                    pagination={false}
                    tableLayout="fixed"
                    scroll={{ y: 150 }}
                    dataSource={familyChildren}
                    columns={[
                      { title: 'Mã', dataIndex: 'lv001', width: 64, align: 'center' },
                      { title: 'Platform', dataIndex: 'lv013', width: 96, align: 'center', ellipsis: true },
                      { title: 'Link download', dataIndex: 'lv005', ellipsis: true, render: (url) => url ? <Tooltip title={url}><a href={url} target="_blank" rel="noreferrer">{url}</a></Tooltip> : '—' },
                      { title: 'Hạn', dataIndex: 'lv008', width: 145, align: 'center', render: (value) => <span style={{ whiteSpace: 'nowrap' }}>{value || '—'}</span> },
                      { title: 'Hoạt động', dataIndex: 'lv009', width: 92, align: 'center', render: (value, row) => <Checkbox checked={Number(value) === 1} onChange={(event) => setFlag(row, 'lv009', event.target.checked)} /> },
                      { title: 'Khóa', dataIndex: 'lv017', width: 76, align: 'center', render: (value, row) => <Checkbox checked={Number(value) === 1} onChange={(event) => setFlag(row, 'lv017', event.target.checked)} /> },
                      { title: 'Thao tác', key: 'action', width: 78, align: 'center', render: (_, row) => <Button size="small" onClick={() => openEdit(row)}>Sửa</Button> },
                    ]}
                  /> : <Text type="secondary">{'Chưa có platform. Thêm nền tảng đầu tiên bên dưới.'}</Text>}
                  <Divider orientation="left">{'Th\u00eam platform'}</Divider>
                  <Row gutter={12}>
                    <Col span={8}><Select value={newPlatform.lv013 || undefined} placeholder="Platform" options={['Windows', 'Android', 'Android APK', 'iOS', 'macOS', 'Linux', 'Web'].map((value) => ({ value, label: value }))} onChange={(value) => setNewPlatform((current) => ({ ...current, lv013: value }))} style={{ width: '100%' }} /></Col>
                    <Col span={16}><Input value={newPlatform.lv005} placeholder="Link download" onChange={(event) => setNewPlatform((current) => ({ ...current, lv005: event.target.value }))} /></Col>
                    <Col span={12}><DatePicker value={newPlatform.lv008} showTime placeholder={'Ng\u00e0y h\u1ebft h\u1ea1n'} onChange={(value) => setNewPlatform((current) => ({ ...current, lv008: value }))} style={{ width: '100%', marginTop: 8 }} /></Col>
                    <Col span={12}><InputNumber value={newPlatform.lv014} min={0} placeholder={'Dung l\u01b0\u1ee3ng file (bytes)'} onChange={(value) => setNewPlatform((current) => ({ ...current, lv014: value }))} style={{ width: '100%', marginTop: 8 }} /></Col>
                    <Col span={12} style={{ marginTop: 10 }}><Text>{'Tr\u1ea1ng th\u00e1i ho\u1ea1t \u0111\u1ed9ng'} </Text><Switch checked={Number(newPlatform.lv009) === 1} checkedChildren={'Ho\u1ea1t \u0111\u1ed9ng'} unCheckedChildren="Ngừng" onChange={(value) => setNewPlatform((current) => ({ ...current, lv009: value ? 1 : 0 }))} /></Col>
                    <Col span={12} style={{ marginTop: 10 }}><Text>{'Kh\u00f3a download'} </Text><Switch checked={Number(newPlatform.lv017) === 1} checkedChildren="Khóa" unCheckedChildren="Mở" onChange={(value) => setNewPlatform((current) => ({ ...current, lv017: value ? 1 : 0 }))} /></Col>
                    <Col span={12}><Input value={newPlatform.lv015} placeholder="Checksum" onChange={(event) => setNewPlatform((current) => ({ ...current, lv015: event.target.value }))} style={{ marginTop: 8 }} /></Col>
                    <Col span={12} style={{ marginTop: 8 }}><TokenImageUpload listType="picture" fileList={platformImageFiles} loading={platformImageLoading} customRequest={handlePlatformImageUpload} onRemove={() => { setNewPlatform((current) => ({ ...current, lv018: '' })); setPlatformImageFiles([]); }} onTokenApply={(token) => { setNewPlatform((current) => ({ ...current, lv018: token })); setPlatformImageFiles([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]); }} buttonText={'T\u1ea3i / ch\u1ecdn \u1ea3nh'} uploadProps={{ showUploadList: { showPreviewIcon: false } }} /></Col>
                    <Col span={24}><Input.TextArea value={newPlatform.lv012} rows={2} placeholder={'Ghi ch\u00fa / Release notes'} onChange={(event) => setNewPlatform((current) => ({ ...current, lv012: event.target.value }))} style={{ marginTop: 8 }} /></Col>
                    <Col span={24} style={{ textAlign: 'right', marginTop: 8 }}><Button type="primary" onClick={addPlatform} loading={saving}>{'Th\u00eam platform'}</Button></Col>
                  </Row>
                </Card> : (isPlatformRecord || (!editing && Number(selectedParentId) > 0 && queuedPlatforms.length === 0)) ? <Card bordered={false} className={styles.cardShadow}>
                  <Divider orientation="center" className={styles.dividerSolid}>{'Th\u00f4ng tin platform'}</Divider>
                  <Row gutter={16}>
                    <Col span={8}><Form.Item name="lv013" label="Platform"><Select allowClear options={['Windows', 'Android', 'Android APK', 'iOS', 'macOS', 'Linux', 'Web'].map((value) => ({ value, label: value }))} /></Form.Item></Col>
                    <Col span={16}><Form.Item name="lv005" label="Link download"><Input maxLength={1000} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="lv008" label={'Ng\u00e0y h\u1ebft h\u1ea1n'}><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="lv014" label={'Dung l\u01b0\u1ee3ng file (bytes)'}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
                    <Col span={8}><Form.Item name="lv009" label={'Tr\u1ea1ng th\u00e1i'} valuePropName="checked" getValueFromEvent={(value) => value ? 1 : 0}><Switch checkedChildren={'Ho\u1ea1t \u0111\u1ed9ng'} unCheckedChildren="Ngừng" /></Form.Item></Col>
                    <Col span={8}><Form.Item name="lv016" label="Latest" valuePropName="checked" getValueFromEvent={(value) => value ? 1 : 0}><Switch checkedChildren="Latest" unCheckedChildren="Không" /></Form.Item></Col>
                    <Col span={8}><Form.Item name="lv017" label={'Kh\u00f3a download'} valuePropName="checked" getValueFromEvent={(value) => value ? 1 : 0}><Switch checkedChildren="Khóa" unCheckedChildren="Mở" /></Form.Item></Col>
                    <Col span={12}><Form.Item name="lv018" hidden><Input /></Form.Item><Form.Item label={'\u1ea2nh \u1ee9ng d\u1ee5ng'}><TokenImageUpload listType="picture" fileList={imageFiles} loading={imageLoading} disabled={Boolean(editing && Number(editing.lv017) === 1)} customRequest={customUpload} onRemove={() => { if (editing && Number(editing.lv017) === 1) return false; form.setFieldValue('lv018', ''); setImageFiles([]); }} onTokenApply={(token) => { form.setFieldValue('lv018', token); setImageFiles([{ uid: token, name: token, status: 'done', url: getImageUrlFromToken(token) }]); }} buttonText={'T\u1ea3i / c\u1eadp nh\u1eadt \u1ea3nh'} uploadProps={{ showUploadList: { showPreviewIcon: false } }} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="lv015" label="Checksum"><Input maxLength={255} /></Form.Item></Col>
                    <Col span={24}><Form.Item name="lv012" label={'Ghi ch\u00fa / Release notes'}><Input.TextArea rows={2} /></Form.Item></Col>
                  </Row>
                </Card> : queuedPlatformEditor}
              </div>,
            },
          ]} />
        </Form>
      </Drawer>
    </div>
  );

}
