import {
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  ExportOutlined,
  LinkOutlined,
  ReloadOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import {
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Drawer,
  Dropdown,
  Form,
  Image,
  Input,
  message,
  Popconfirm,
  Row,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
  Upload,
} from 'antd';
import { Database, Image as ImageIcon, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import InlineTokenImageCell from '../../../components/common/InlineTokenImageCell';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const copyImageUrlToClipboard = async (token) => {
  const imageUrl = getImageUrlFromToken(token);
  if (!imageUrl) return;
  try {
    await navigator.clipboard.writeText(imageUrl);
    message.success('Đã sao chép địa chỉ hình ảnh!');
  } catch (error) {
    console.error('Failed to copy URL:', error);
    message.error('Không thể sao chép địa chỉ hình ảnh.');
  }
};

const copyImageToClipboard = async (token) => {
  const imageUrl = getImageUrlFromToken(token);
  if (!imageUrl) return;

  try {
    const response = await fetch(imageUrl, { mode: 'cors' });
    const blob = await response.blob();

    const img = new Image();
    img.crossOrigin = 'anonymous';

    await new Promise((resolve, reject) => {
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          canvas.toBlob(async (pngBlob) => {
            if (pngBlob) {
              try {
                await navigator.clipboard.write([
                  new ClipboardItem({ 'image/png': pngBlob })
                ]);
                message.success('Đã sao chép hình ảnh vào clipboard!');
                resolve();
              } catch (e) {
                reject(e);
              }
            } else {
              reject(new Error('Chuyển đổi ảnh sang PNG thất bại.'));
            }
          }, 'image/png');
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error('Không thể tải ảnh để sao chép.'));
      img.src = URL.createObjectURL(blob);
    });
  } catch (error) {
    console.warn('Direct image copy failed, trying alternative selector copy method...', error);
    try {
      const div = document.createElement('div');
      div.contentEditable = 'true';
      div.style.position = 'absolute';
      div.style.left = '-9999px';

      const img = document.createElement('img');
      img.src = imageUrl;
      img.style.width = 'auto';
      img.style.height = 'auto';

      div.appendChild(img);
      document.body.appendChild(div);

      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });

      const range = document.createRange();
      range.selectNode(img);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);

      const successful = document.execCommand('copy');
      selection.removeAllRanges();
      document.body.removeChild(div);

      if (successful) {
        message.success('Đã sao chép hình ảnh vào clipboard!');
      } else {
        throw new Error('execCommand returned false');
      }
    } catch (fallbackError) {
      console.error('Fallback image copy failed:', fallbackError);
      try {
        await navigator.clipboard.writeText(imageUrl);
        message.info('Không thể copy ảnh trực tiếp do giới hạn bảo mật (CORS). Đã sao chép địa chỉ hình ảnh thay thế!');
      } catch (clipErr) {
        message.error('Không thể sao chép hình ảnh hoặc đường dẫn.');
      }
    }
  }
};

const TABLE_NAME = 'wb_lv0021';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const DanhSachHinhAnh = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState({});
  const [quickSaving, setQuickSaving] = useState(false);
  const [fileList, setFileList] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [quickFileList, setQuickFileList] = useState([]);
  const [quickUploadingImage, setQuickUploadingImage] = useState(false);
  const [form] = Form.useForm();

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv006: Number(record.lv006) === 1,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv006: values.lv006 ? 1 : 0,
    };
  };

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
    setFileList([]);
    form.resetFields();
  };

  const openCreate = () => {
    setEditingRecord(null);
    setFileList([]);
    form.resetFields();
    form.setFieldsValue({ lv006: true });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    setFileList(record.lv005 ? [{
      uid: '-1',
      name: 'image.' + (record.lv004 || 'png'),
      status: 'done',
      url: getImageUrlFromToken(record.lv005),
    }] : []);
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
  };

  const handleCustomUpload = async ({ file, onSuccess, onError }) => {
    const isLt15M = file.size / 1024 / 1024 < 1.5;
    if (!isLt15M) {
      message.error('Hình ảnh tải lên phải nhỏ hơn 1.5MB!');
      onError(new Error('Hình ảnh tải lên phải nhỏ hơn 1.5MB!'));
      return;
    }
    setUploadingImage(true);
    try {
      const currentToken = form.getFieldValue('lv005') || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        const sizeVal = file.size.toFixed(2);
        const extensionVal = file.name.split('.').pop() || '';
        form.setFieldsValue({
          lv005: result.token,
          lv003: sizeVal,
          lv004: extensionVal,
        });
        setFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success('Tải lên hình ảnh thành công!');
        onSuccess('ok');
      } else {
        message.error(result.message || 'Lỗi khi tải ảnh lên.');
        onError(new Error(result.message || 'Upload failed'));
      }
    } catch (error) {
      console.error('Upload error:', error);
      message.error('Có lỗi xảy ra khi tải ảnh lên.');
      onError(error);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickUpload = async ({ file, onSuccess, onError }) => {
    const isLt15M = file.size / 1024 / 1024 < 1.5;
    if (!isLt15M) {
      message.error('Hình ảnh tải lên phải nhỏ hơn 1.5MB!');
      onError(new Error('Hình ảnh tải lên phải nhỏ hơn 1.5MB!'));
      return;
    }
    setQuickUploadingImage(true);
    try {
      const currentToken = quickRowData.lv005 || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        const sizeVal = file.size.toFixed(2);
        const extensionVal = file.name.split('.').pop() || '';
        setQuickRowData((current) => ({
          ...current,
          lv005: result.token,
          lv003: sizeVal,
          lv004: extensionVal,
        }));
        setQuickFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success('Tải lên hình ảnh thành công!');
        onSuccess('ok');
      } else {
        message.error(result.message || 'Lỗi khi tải ảnh lên.');
        onError(new Error(result.message || 'Upload failed'));
      }
    } catch (error) {
      console.error('Upload error:', error);
      message.error('Có lỗi xảy ra khi tải ảnh lên.');
      onError(error);
    } finally {
      setQuickUploadingImage(false);
    }
  };

  const saveRecord = async (values) => {
    setSaving(true);
    try {
      const payload = serializeValues(values);
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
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
      message.success(`Đã xóa ${keys.length} bản ghi`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa dữ liệu');
    }
  };

  const toggleActiveStatus = async (record, checked) => {
    setLoading(true);
    try {
      const payload = {
        ...record,
        lv006: checked ? 1 : 0,
      };
      delete payload.key;
      delete payload.isQuickRow;

      const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Cập nhật trạng thái thất bại');
      }
      message.success('Cập nhật trạng thái thành công');
      await loadData();
    } catch (error) {
      console.error('Lỗi cập nhật trạng thái:', error);
      message.error(error.message || 'Không thể cập nhật trạng thái');
      setLoading(false);
    }
  };

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv002?.trim()) {
      message.warning('Vui lòng nhập tên hình ảnh');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv006: true,
        ...quickRowData,
      });
      const result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData({});
      setQuickFileList([]);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
  };

  const renderQuickInput = (fieldName, label) => {
    const value = quickRowData[fieldName] || '';
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };
    return (
      <Input
        size="small"
        value={value}
        placeholder={label}
        onChange={(event) => updateQuickValue(fieldName, event.target.value)}
        onKeyDown={onEnter}
      />
    );
  };

  const saveInlineImageToken = async (record, token) => {
    const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
      ...record,
      lv005: token,
      [ROW_KEY]: record[ROW_KEY],
    });
    if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể cập nhật hình ảnh');
    setData((current) => current.map((item) => String(item[ROW_KEY]) === String(record[ROW_KEY]) ? { ...item, lv005: token } : item));
  };

  const columns = [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, record, index) => record.isQuickRow
        ? <Button type="primary" size="small" shape="circle" icon={<Plus size={14} />} loading={quickSaving} onClick={submitQuickInsert} title="Thêm nhanh" />
        : <div style={{ textAlign: 'center' }}>{index}</div>,
    },
    {
      title: 'Mã hình ảnh',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 150,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">(Tự động tạo)</Text>;
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Tên hình ảnh',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv002', 'Tên ảnh');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Hình ảnh',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 160,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          if (quickRowData.lv005) {
            return (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <Image width={32} height={32} src={getImageUrlFromToken(quickRowData.lv005)} style={{ borderRadius: '4px', objectFit: 'cover' }} />
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined style={{ fontSize: '12px' }} />}
                  onClick={() => {
                    setQuickRowData((current) => ({
                      ...current,
                      lv005: '',
                      lv003: '',
                      lv004: '',
                    }));
                    setQuickFileList([]);
                  }}
                />
              </div>
            );
          }
          return (
            <TokenImageUpload
              customRequest={handleQuickUpload}
              onTokenApply={(token) => {
                setQuickRowData((current) => ({
                  ...current,
                  lv005: token,
                  lv003: current.lv003 || '',
                  lv004: current.lv004 || '',
                }));
                setQuickFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
              }}
              buttonText="Tải ảnh"
              loading={quickUploadingImage}
              uploadButtonProps={{ size: 'small' }}
              tokenButtonProps={{ size: 'small' }}
              uploadProps={{
                showUploadList: false,
                beforeUpload: (file) => {
                  const isLt15M = file.size / 1024 / 1024 < 1.5;
                  if (!isLt15M) {
                    message.error('Hình ảnh tải lên phải nhỏ hơn 1.5MB!');
                    return false;
                  }
                  return true;
                },
              }}
            />
          );
        }

        if (!record.isQuickRow) {
          return <InlineTokenImageCell token={value} label="hình ảnh" onSaveToken={(token) => saveInlineImageToken(record, token)} />;
        }
        if (!value) return <ImageIcon size={18} color="#bfbfbf" />;

        const imageUrl = getImageUrlFromToken(value);

        const handleCopyImage = () => {
          copyImageToClipboard(value);
        };

        const handleCopyLink = () => {
          copyImageUrlToClipboard(value);
        };

        const handleOpenLink = () => {
          window.open(imageUrl, '_blank');
        };

        const contextMenuItems = [
          {
            key: 'copy-img',
            label: 'Sao chép hình ảnh',
            icon: <CopyOutlined />,
            onClick: handleCopyImage,
          },
          {
            key: 'copy-link',
            label: 'Sao chép địa chỉ hình ảnh',
            icon: <LinkOutlined />,
            onClick: handleCopyLink,
          },
          {
            key: 'open-tab',
            label: 'Mở trong tab mới',
            icon: <ExportOutlined />,
            onClick: handleOpenLink,
          },
        ];

        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
              <div style={{ cursor: 'context-menu', display: 'inline-block' }}>
                <Image
                  width={48}
                  height={48}
                  src={imageUrl}
                  style={{ borderRadius: '6px', objectFit: 'cover' }}
                />
              </div>
            </Dropdown>
            <div style={{ display: 'flex', flexDirection: 'row', gap: '6px', justifyContent: 'center' }}>
              <Tooltip title="Sao chép hình ảnh">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<CopyOutlined style={{ fontSize: '12px', color: '#1890ff' }} />}
                  onClick={handleCopyImage}
                />
              </Tooltip>
              <Tooltip title="Sao chép địa chỉ hình ảnh">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<LinkOutlined style={{ fontSize: '12px', color: '#52c41a' }} />}
                  onClick={handleCopyLink}
                />
              </Tooltip>
              <Tooltip title="Mở trong tab mới">
                <Button
                  type="text"
                  size="small"
                  style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  icon={<ExportOutlined style={{ fontSize: '12px', color: '#fa8c16' }} />}
                  onClick={handleOpenLink}
                />
              </Tooltip>
            </div>
          </div>
        );
      },
    },
    {
      title: 'Định dạng',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 120,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <Input
              size="small"
              placeholder="Định dạng"
              value={quickRowData.lv004 ? String(quickRowData.lv004).toUpperCase() : ''}
              disabled
            />
          );
        }
        return value ? <Tag color="blue">{String(value).toUpperCase()}</Tag> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Kích thước',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 140,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) {
          return (
            <Input
              size="small"
              placeholder="Kích thước"
              value={quickRowData.lv003 ? Number(quickRowData.lv003).toLocaleString() + ' B' : ''}
              disabled
              style={{ textAlign: 'right' }}
            />
          );
        }
        return value ? <b>{Number(value).toLocaleString()} B</b> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Hoạt động',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 110,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) {
          const isChecked = quickRowData.lv006 !== undefined ? quickRowData.lv006 : true;
          return (
            <Checkbox
              checked={isChecked}
              onChange={(e) => updateQuickValue('lv006', e.target.checked)}
            />
          );
        }
        return (
          <Checkbox
            checked={Number(value) === 1}
            onChange={(e) => toggleActiveStatus(record, e.target.checked)}
          />
        );
      },
    },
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
    <div className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Danh sách hình ảnh' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Danh sách hình ảnh</span>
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
          title={`Xóa ${selectedCount} bản ghi đã chọn?`}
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
            placeholder="Tìm theo mã, tên..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
        </div>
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
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `Tổng ${total} bản ghi`,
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 600}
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
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHI TIẾT</Divider>
            <Row gutter={24}>
              <Col span={12}>
                <Form.Item
                  name="lv001"
                  label="Mã hình ảnh"
                >
                  <Input placeholder="(Tự động tạo)" disabled />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv002"
                  label="Tên hình ảnh"
                  rules={[{ required: true, message: 'Vui lòng nhập tên hình ảnh' }]}
                >
                  <Input placeholder="Nhập tên hình ảnh..." />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv003"
                  label="Kích thước (bytes)"
                >
                  <Input placeholder="Tự động tính khi tải ảnh..." disabled />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="lv004"
                  label="Định dạng"
                >
                  <Input placeholder="Tự động lấy khi tải ảnh..." disabled />
                </Form.Item>
              </Col>
              <Col span={12} style={{ display: 'flex', alignItems: 'center', paddingTop: '24px' }}>
                <Form.Item
                  name="lv006"
                  label=""
                  valuePropName="checked"
                >
                  <Switch checkedChildren="Hoạt động" unCheckedChildren="Tạm ẩn" />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="lv005" hidden>
                  <Input />
                </Form.Item>
                <Form.Item label="Tải ảnh lên">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <TokenImageUpload
                      listType="picture"
                      fileList={fileList}
                      customRequest={handleCustomUpload}
                      onRemove={() => {
                        form.setFieldsValue({ lv005: '', lv003: '', lv004: '' });
                        setFileList([]);
                      }}
                      onTokenApply={(token) => {
                        form.setFieldsValue({ lv005: token });
                        setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                      }}
                      buttonText="Tải ảnh lên"
                      loading={uploadingImage}
                      uploadProps={{
                        beforeUpload: (file) => {
                          const isLt15M = file.size / 1024 / 1024 < 1.5;
                          if (!isLt15M) {
                            message.error('Hình ảnh tải lên phải nhỏ hơn 1.5MB!');
                            return false;
                          }
                          return true;
                        },
                      }}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Hình ảnh đại diện hoặc banner phụ trên website. Dung lượng dưới 1.5MB.
                    </Text>
                  </div>
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default DanhSachHinhAnh;
