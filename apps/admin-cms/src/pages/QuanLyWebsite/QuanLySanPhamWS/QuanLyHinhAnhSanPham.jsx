import { DeleteOutlined, EditOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Drawer, Form, Image, Input, InputNumber, message, Popconfirm, Space, Table, Tooltip, Typography } from 'antd';
import { Image as ImageIcon, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import InlineTokenImageCell from '../../../components/common/InlineTokenImageCell';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;
const TABLE_NAME = 'wb_lv0023';
const CHILD_API_TABLE_NAME = 'wb_lv0006_child';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const isServerApiError = (error) => Number(error?.response?.status) >= 500;
const isUnsupportedLoadDataMessage = (messageText) =>
  String(messageText || '').toLowerCase().includes('dao chưa triển khai loaddata') ||
  String(messageText || '').toLowerCase().includes('dao chua trien khai loaddata');

const filterGalleryRows = (rows = [], productId, searchText = '') => {
  const keyword = String(searchText || '').trim().toLowerCase();
  return rows
    .filter((row) => String(row.lv002 || '') === String(productId || ''))
    .filter((row) => {
      if (!keyword) return true;
      return `${row.lv003 || ''} ${row.lv004 || ''}`.toLowerCase().includes(keyword);
    })
    .sort((left, right) => {
      const leftOrder = Number(left.lv004);
      const rightOrder = Number(right.lv004);
      if (Number.isFinite(leftOrder) && Number.isFinite(rightOrder) && leftOrder !== rightOrder) {
        return leftOrder - rightOrder;
      }
      return Number(right.lv001 || 0) - Number(left.lv001 || 0);
    });
};

const getRowsFromApiResult = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.rows)) return result.rows;
  if (Array.isArray(result?.data)) return result.data;
  return [];
};

const getGalleryCacheKey = (productId) => `sof_product_gallery_${productId || ''}`;

const readGalleryCache = (productId) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(getGalleryCacheKey(productId)) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
};

const writeGalleryCache = (productId, rows = []) => {
  try {
    localStorage.setItem(getGalleryCacheKey(productId), JSON.stringify(rows));
  } catch (_error) {
    // Browser storage can be unavailable in private mode; the server flow still works.
  }
};

const mergeGalleryRows = (serverRows = [], cachedRows = []) => {
  const merged = [];
  const seen = new Set();
  [...serverRows, ...cachedRows].forEach((row) => {
    const identity = row.lv001 && !String(row.lv001).startsWith('local-')
      ? `id:${row.lv001}`
      : `image:${row.lv002 || ''}:${row.lv003 || ''}:${row.lv004 || ''}`;
    if (seen.has(identity)) return;
    seen.add(identity);
    merged.push(row);
  });
  return merged;
};

const QuanLyHinhAnhSanPham = ({ embedded = false, productId, productRecord }) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [fileList, setFileList] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [form] = Form.useForm();

  const [quickRowData, setQuickRowData] = useState(() => embedded && productId ? { lv002: productId } : {});
  const [quickFileList, setFileListQuick] = useState([]);
  const [quickUploading, setQuickUploading] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);

  useEffect(() => {
    setQuickRowData(embedded && productId ? { lv002: productId } : {});
  }, [productId, embedded]);

  const productName = productRecord?.lv005 || productRecord?.lv002 || productId || '';

  const loadData = useCallback(async ({ preserveCurrentOnEmpty = false } = {}) => {
    if (!productId) {
      setData([]);
      return;
    }
    setLoading(true);
    try {
      let rows = [];
      let lastError = null;
      const loaders = [
        () => lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', { searchText, __skipCmsPrefs: true }),
        () => lv_LoadDataAPI(TABLE_NAME, 'listJSON', { searchText, __skipCmsPrefs: true }),
        () => lv_LoadDataAPI(CHILD_API_TABLE_NAME, 'loadProductGallery', { productId, searchText }),
      ];

      for (const loadGallery of loaders) {
        try {
          const result = await loadGallery();
          if (result?.success === false) {
            const error = new Error(result.message || 'Không thể tải hình ảnh sản phẩm');
            error.recoverable = isUnsupportedLoadDataMessage(result.message);
            throw error;
          }
          rows = filterGalleryRows(getRowsFromApiResult(result), productId, searchText);
          break;
        } catch (error) {
          lastError = error;
          if (!isServerApiError(error) && !error?.recoverable) break;
        }
      }

      if (!rows.length && lastError && !isServerApiError(lastError) && !lastError?.recoverable) {
        throw lastError;
      }
      const cachedRows = readGalleryCache(productId);
      const mergedRows = mergeGalleryRows(rows, cachedRows);
      const mappedRows = mergedRows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index }));
      if (rows.length > 0) {
        writeGalleryCache(productId, mappedRows);
      }
      setData((current) => (preserveCurrentOnEmpty && mappedRows.length === 0 && current.length > 0 ? current : mappedRows));
      setSelectedRowKeys([]);
    } catch (error) {
      message.error(error.message || 'Không thể tải hình ảnh sản phẩm');
    } finally {
      setLoading(false);
    }
  }, [productId, searchText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    setFileList([]);
    form.resetFields();
  };

  const openCreate = () => {
    setEditingRecord(null);
    setFileList([]);
    form.resetFields();
    form.setFieldsValue({ lv002: productId, lv003: '', lv004: '' });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    form.setFieldsValue({ ...record, lv002: productId });
    setFileList(record.lv003 ? [{ uid: '-1', name: 'image.png', status: 'done', url: getImageUrlFromToken(record.lv003) }] : []);
    setDrawerOpen(true);
  };

  const handleCustomUpload = async ({ file, onSuccess, onError }) => {
    setUploading(true);
    try {
      const currentToken = form.getFieldValue('lv003') || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Upload failed');
      form.setFieldsValue({ lv003: result.token });
      setFileList([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
      message.success('Tải hình ảnh thành công');
      onSuccess('ok');
    } catch (error) {
      message.error(error.message || 'Không thể tải hình ảnh');
      onError(error);
    } finally {
      setUploading(false);
    }
  };

  const handleQuickUpload = async ({ file, onSuccess, onError }) => {
    setQuickUploading(true);
    try {
      const currentToken = quickRowData.lv003 || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (!result.success || !result.token) throw new Error(result.message || 'Upload failed');
      setQuickRowData(prev => ({ ...prev, lv003: result.token }));
      setFileListQuick([{ uid: file.uid, name: file.name, status: 'done', url: getImageUrlFromToken(result.token) }]);
      message.success('Tải hình ảnh thành công');
      onSuccess('ok');
    } catch (error) {
      message.error(error.message || 'Không thể tải hình ảnh');
      onError(error);
    } finally {
      setQuickUploading(false);
    }
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv003) {
      message.warning('Vui lòng tải lên hình ảnh');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = {
        lv002: productId,
        lv003: quickRowData.lv003,
        lv004: Number(quickRowData.lv004) || data.length + 1,
      };
      let result;
      try {
        result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', payload);
      } catch (error) {
        if (!isServerApiError(error)) throw error;
        result = await lv_LoadDataAPI(CHILD_API_TABLE_NAME, 'createProductGallery', payload);
      }
      if (result?.success !== true && result !== true) throw new Error(result?.message || 'Thao tác không thành công');
      message.success('Thêm nhanh hình ảnh thành công');
      const optimisticKey = result?.lv001 || result?.id || `local-${Date.now()}`;
      const optimisticRecord = {
        ...payload,
        lv001: optimisticKey,
        key: optimisticKey,
      };
      setData((current) => filterGalleryRows([optimisticRecord, ...current], productId, searchText));
      writeGalleryCache(productId, filterGalleryRows([optimisticRecord, ...readGalleryCache(productId)], productId, ''));
      setQuickRowData(embedded && productId ? { lv002: productId } : {});
      setFileListQuick([]);
      loadData({ preserveCurrentOnEmpty: true });
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh hình ảnh');
    } finally {
      setQuickSaving(false);
    }
  };

  const saveRecord = async (values) => {
    if (!productId) return;
    setSaving(true);
    try {
      const payload = {
        ...values,
        lv002: productId,
        lv004: Number(values.lv004) || data.length + 1,
      };
      if (editingRecord) payload.lv001 = editingRecord.lv001;
      let result;
      try {
        result = await lv_LoadDataAPI(TABLE_NAME, editingRecord ? 'updateWebsiteRecord' : 'createWebsiteRecord', payload);
      } catch (error) {
        if (!isServerApiError(error)) throw error;
        result = await lv_LoadDataAPI(CHILD_API_TABLE_NAME, editingRecord ? 'updateProductGallery' : 'createProductGallery', payload);
      }
      if (result?.success !== true && result !== true) throw new Error(result?.message || 'Thao tác không thành công');
      message.success(editingRecord ? 'Cập nhật hình ảnh thành công' : 'Thêm hình ảnh thành công');
      const optimisticKey = payload.lv001 || result?.lv001 || result?.id || `local-${Date.now()}`;
      const optimisticRecord = {
        ...payload,
        lv001: optimisticKey,
        key: optimisticKey,
      };
      setData((current) => {
        const nextRows = editingRecord
          ? current.map((item) => String(item.lv001) === String(editingRecord.lv001) ? { ...item, ...optimisticRecord } : item)
          : [optimisticRecord, ...current];
        writeGalleryCache(productId, filterGalleryRows(nextRows, productId, ''));
        if (editingRecord) {
          return filterGalleryRows(
            nextRows,
            productId,
            searchText,
          );
        }
        return filterGalleryRows(nextRows, productId, searchText);
      });
      closeDrawer();
      loadData({ preserveCurrentOnEmpty: true });
    } catch (error) {
      message.error(error.message || 'Không thể lưu hình ảnh');
    } finally {
      setSaving(false);
    }
  };

  const saveInlineImageToken = async (record, token) => {
    const imageToken = String(token || '').trim();
    const payload = {
      lv001: record[ROW_KEY],
      lv002: productId,
      lv003: imageToken,
    };
    let result;
    try {
      result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', payload);
    } catch (error) {
      if (!isServerApiError(error)) throw error;
      result = await lv_LoadDataAPI(CHILD_API_TABLE_NAME, 'updateProductGallery', payload);
    }
    if (result?.success !== true && result !== true) {
      throw new Error(result?.message || 'Không thể cập nhật hình ảnh');
    }
    setData((current) => current.map((item) => (
      String(item[ROW_KEY]) === String(record[ROW_KEY])
        ? { ...item, lv003: imageToken }
        : item
    )));
  };

  const deleteRecords = async (keys) => {
    try {
      let result;
      try {
        result = await lv_LoadDataAPI(TABLE_NAME, 'deleteWebsiteRecord', { ids: keys });
      } catch (error) {
        if (!isServerApiError(error)) throw error;
        result = await lv_LoadDataAPI(CHILD_API_TABLE_NAME, 'deleteProductGallery', { ids: keys, productId });
      }
      if (result?.success !== true && result !== true) throw new Error(result?.message || 'Không thể xóa hình ảnh');
      message.success(`Đã xóa ${keys.length} hình ảnh`);
      writeGalleryCache(
        productId,
        readGalleryCache(productId).filter((item) => !keys.some((key) => String(key) === String(item.lv001))),
      );
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa hình ảnh');
    }
  };

  const columns = [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 70,
      align: 'center',
      render: (_value, record, index) => record.isQuickRow
        ? <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} loading={quickSaving} onClick={submitQuickInsert} title="Thêm nhanh" />
        : <div style={{ textAlign: 'center' }}>{index}</div>,
    },
    {
      title: 'Hình ảnh',
      dataIndex: 'lv003',
      width: 140,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <TokenImageUpload
              listType="picture"
              fileList={quickFileList}
              customRequest={handleQuickUpload}
              onRemove={() => {
                setQuickRowData(prev => ({ ...prev, lv003: '' }));
                setFileListQuick([]);
              }}
              onTokenApply={(token) => {
                setQuickRowData(prev => ({ ...prev, lv003: token }));
                setFileListQuick([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
              }}
              buttonText="Tải ảnh"
              loading={quickUploading}
              uploadButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
              tokenButtonProps={{ size: 'small', style: { fontSize: '11px' } }}
              uploadProps={{ showUploadList: { showPreviewIcon: false } }}
            />
          );
        }
        return (
          <InlineTokenImageCell
            token={value}
            label="hình ảnh"
            fallbackText="Chưa có ảnh"
            width={76}
            height={76}
            onSaveToken={(token) => saveInlineImageToken(record, token)}
          />
        );
      },
    },

    {
      title: 'Thứ tự hiển thị',
      dataIndex: 'lv004',
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) {
          const onEnter = (e) => { if (e.key === 'Enter') submitQuickInsert(); };
          return (
            <InputNumber
              size="small"
              min={1}
              value={quickRowData.lv004}
              placeholder={`${data.length + 1}`}
              onChange={(value) => setQuickRowData(prev => ({ ...prev, lv004: value }))}
              onKeyDown={onEnter}
              style={{ width: '100%' }}
            />
          );
        }
        return value || <Text type="secondary">-</Text>;
      },
    },
    {
      title: 'Thao tác',
      width: 120,
      align: 'center',
      render: (_value, record) => {
        if (record.isQuickRow) return null;
        return (
          <Space>
            <Button type="text" icon={<EditOutlined />} onClick={() => openEdit(record)} />
            <Popconfirm title="Xóa hình ảnh này?" onConfirm={() => deleteRecords([record.lv001])}>
              <Button type="text" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        );
      },
    }
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData
  });


  const selectedCount = selectedRowKeys.length;

  return (
    <div className={embedded ? undefined : styles.khoContainer}>
      {/* 1. COMPACT TOOLBAR */}
      <div className={styles.compactToolbar}>
        {/* Tiêu đề & Icon */}
        <div className={styles.toolbarTitle}>
          <ImageIcon size={15} />
          <span>Quản lý hình ảnh sản phẩm</span>
        </div>

        {/* Phân tách dọc */}
        <div className={styles.toolbarDivider} />

        {/* Nhóm Thao Tác */}
        <span style={{ fontSize: 12, color: '#197dd3', fontWeight: 600, whiteSpace: 'nowrap', marginRight: 4 }}>
          Thao tác:
        </span>

        <Button
          size="small"
          type="primary"
          icon={<Plus size={13} />}
          onClick={openCreate}
          disabled={!productId}
        >
          Thêm
        </Button>

        <Button
          size="small"
          icon={<EditOutlined style={{ fontSize: 12 }} />}
          disabled={selectedCount !== 1}
          onClick={() => openEdit(data.find((item) => item[ROW_KEY] === selectedRowKeys[0]))}
          type="primary"
        >
          Sửa
        </Button>

        <Popconfirm
          title={`Xóa ${selectedCount} hình ảnh đã chọn?`}
          onConfirm={() => deleteRecords(selectedRowKeys)}
          disabled={!selectedCount}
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

        {/* Làm mới dữ liệu */}
        <Tooltip title="Làm mới dữ liệu">
          <Button
            size="small"
            icon={<ReloadOutlined style={{ fontSize: 12 }} />}
            onClick={loadData}
          >
            Làm mới
          </Button>
        </Tooltip>

        {/* Cố định góc bên phải: Đếm số dòng đã chọn & selector */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {selectedCount > 0 && (
            <span style={{ fontSize: 12, color: '#8c8c8c' }}>
              Đã chọn <b>{selectedCount}</b> dòng
            </span>
          )}
          {cmsTableColumns.selector}
        </div>
      </div>

      {/* 2. CARD CHỨA BỘ LỌC VÀ BẢNG DỮ LIỆU */}
      <Card className={styles.mainCard} title={embedded ? 'Hình ảnh: ' + productName : undefined}>
        <div className={styles.filterSection}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm token hoặc thứ tự..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
        </div>
        <Table
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...data]}
          columns={cmsTableColumns.displayColumns}
          loading={loading}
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
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `Tổng ${total} hình ảnh`,
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={editingRecord ? 'Cập nhật hình ảnh' : 'Thêm hình ảnh'}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 560}
        className={`${styles.khoDrawer} ${isDrawerExpanded ? styles.fullContentDrawer : ''}`}
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button onClick={closeDrawer}>Hủy</Button>
            <Button type="primary" loading={saving} onClick={() => form.submit()}>Đồng ý</Button>
          </div>
        )}
      >
        <Form form={form} layout="vertical" onFinish={saveRecord} className={styles.customForm}>
          <Form.Item name="lv002" label="Mã sản phẩm">
            <Input disabled />
          </Form.Item>
          <Form.Item name="lv003" hidden>
            <Input />
          </Form.Item>
          <Form.Item label="Hình ảnh" required>
            <TokenImageUpload
              listType="picture"
              fileList={fileList}
              customRequest={handleCustomUpload}
              onRemove={() => { form.setFieldsValue({ lv003: '' }); setFileList([]); }}
              onTokenApply={(token) => {
                form.setFieldsValue({ lv003: token });
                setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
              }}
              buttonText="Tải hình ảnh"
              loading={uploading}
            />
          </Form.Item>
          <Form.Item name="lv004" label="Thứ tự hiển thị">
            <InputNumber min={1} placeholder={`${data.length + 1}`} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyHinhAnhSanPham;
