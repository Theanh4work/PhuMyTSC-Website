import {
  DeleteOutlined,
  EditOutlined,
  ReloadOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import {
  Breadcrumb,
  Button,
  Card,
  Col,
  Divider,
  Drawer,
  Form,
  Image,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Row,
  Table,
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

const TABLE_NAME = 'wb_lv0014';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const NhaCungCap = () => {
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
    form.setFieldsValue({ lv006: 0 });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    setFileList(record.lv005 ? [{
      uid: '-1',
      name: 'logo.png',
      status: 'done',
      url: getImageUrlFromToken(record.lv005),
    }] : []);
    form.setFieldsValue({
      ...record,
      lv006: record.lv006 != null ? Number(record.lv006) : 0,
    });
    setDrawerOpen(true);
  };

  const handleCustomUpload = async ({ file, onSuccess, onError }) => {
    setUploadingImage(true);
    try {
      const currentToken = form.getFieldValue('lv005') || '';
      const result = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (result.success && result.token) {
        form.setFieldsValue({ lv005: result.token });
        setFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success('Tải lên hình ảnh nhà cung cấp thành công!');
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
        setQuickRowData((current) => ({
          ...current,
          lv005: result.token,
        }));
        setQuickFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(result.token),
        }]);
        message.success('Tải lên hình ảnh nhà cung cấp thành công!');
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
      const payload = {
        ...values,
        lv006: values.lv006 != null ? Number(values.lv006) : 0,
      };
      if (editingRecord) {
        payload[ROW_KEY] = editingRecord[ROW_KEY];
      } else {
        if (!payload.lv001?.trim()) {
          delete payload.lv001;
        }
      }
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

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv002?.trim()) {
      message.warning('Vui lòng nhập tên nhà cung cấp');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = {
        ...quickRowData,
        lv006: quickRowData.lv006 != null && quickRowData.lv006 !== '' ? Number(quickRowData.lv006) : 0,
      };
      if (!payload.lv001?.trim()) {
        delete payload.lv001;
      }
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

  const renderQuickInput = (fieldName, label, type = 'text') => {
    const value = quickRowData[fieldName] ?? '';
    const onEnter = (event) => {
      if (event.key === 'Enter') submitQuickInsert();
    };
    if (type === 'number') {
      return (
        <InputNumber
          size="small"
          style={{ width: '100%' }}
          value={value === '' ? undefined : Number(value)}
          placeholder={label}
          onChange={(val) => updateQuickValue(fieldName, val)}
          onKeyDown={onEnter}
        />
      );
    }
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
    if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể cập nhật logo');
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
      title: 'Mã nhà cung cấp',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 150,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv001', 'Mã NCC (tự động)');
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Tên nhà cung cấp',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 220,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv002', 'Tên NCC');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Logo/Hình ảnh',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 140,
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
                setQuickRowData((current) => ({ ...current, lv005: token }));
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
          return <InlineTokenImageCell token={value} label="logo" onSaveToken={(token) => saveInlineImageToken(record, token)} />;
        }
        return value ? (
          <Image width={48} height={48} src={getImageUrlFromToken(value)} style={{ borderRadius: '6px', objectFit: 'cover' }} />
        ) : (
          <ImageIcon size={18} color="#bfbfbf" />
        );
      },
    },
    {
      title: 'Điện thoại',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 140,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv004', 'Điện thoại');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Địa chỉ',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 250,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv003', 'Địa chỉ');
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Thứ tự',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 90,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return renderQuickInput('lv006', 'Thứ tự', 'number');
        return value != null ? <b>{value}</b> : <Text type="secondary">—</Text>;
      },
    },
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData,
  });

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Nhà cung cấp' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Nhà cung cấp</span>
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
            title={editingRecord ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp'}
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
              <Col span={24}>
                <Form.Item
                  name="lv001"
                  label="Mã nhà cung cấp (tự động tăng nếu để trống)"
                >
                  <Input placeholder="Nhập mã nhà cung cấp hoặc để trống..." disabled={!!editingRecord} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv002"
                  label="Tên nhà cung cấp"
                  rules={[{ required: true, message: 'Vui lòng nhập tên nhà cung cấp' }]}
                >
                  <Input placeholder="Nhập tên nhà cung cấp..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Số điện thoại"
                >
                  <Input placeholder="Nhập số điện thoại..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv003"
                  label="Địa chỉ"
                >
                  <Input.TextArea rows={3} placeholder="Nhập địa chỉ nhà cung cấp..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv006"
                  label="Thứ tự hiển thị"
                >
                  <InputNumber style={{ width: '100%' }} placeholder="Nhập thứ tự..." min={0} />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="lv005" hidden>
                  <Input />
                </Form.Item>
                <Form.Item label="Logo/Hình ảnh">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <TokenImageUpload
                      listType="picture"
                      fileList={fileList}
                      customRequest={handleCustomUpload}
                      onRemove={() => {
                        form.setFieldsValue({ lv005: '' });
                        setFileList([]);
                      }}
                      onTokenApply={(token) => {
                        form.setFieldsValue({ lv005: token });
                        setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                      }}
                      buttonText="Tải ảnh lên"
                      loading={uploadingImage}
                    />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Ảnh logo đại diện của nhà cung cấp. Dung lượng tối đa 1.5MB.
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

export default NhaCungCap;
