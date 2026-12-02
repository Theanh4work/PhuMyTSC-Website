import {
  EditOutlined,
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
  Form,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Row,
  Switch,
  Table,
  Tag,
  Typography,
  Upload,
  Image,
} from 'antd';
import { Database, Plus, Search, Trash2, Award } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import TokenImageUpload from '../../../components/common/TokenImageUpload';
import InlineTokenImageCell from '../../../components/common/InlineTokenImageCell';
import { getImageUrlFromToken, lv_LoadDataAPI, uploadImageToTokenSystem } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0120';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const QuanLyChungNhan = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  // Image Upload state
  const [uploading, setUploading] = useState(false);
  const [imageToken, setImageToken] = useState('');
  const [fileList, setFileList] = useState([]);

  const [form] = Form.useForm();

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv009: record.lv009 === 'active',
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv002: 1, // Default tenantId
      lv003: 'ELH', // Default companyCode
      lv006: imageToken || values.lv006 || '', // Image path or token
      lv009: values.lv009 ? 'active' : 'inactive',
    };
  };

  const loadData = useCallback(async (page = currentPage, size = pageSize) => {
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadWebsiteData', {
        prefTable: TABLE_PREF_KEY,
        curPage: page,
        maxRows: size,
        searchText,
      });
      if (result?.success === false) throw new Error(result.message);
      const rows = Array.isArray(result) ? result : (result?.data || []);
      setData(rows.map((row, index) => ({ ...row, key: row[ROW_KEY] ?? index })));
      setCurrentPage(Number(result?.curPage) || page);
      setPageSize(Number(result?.maxRows) || size);
      setSelectedRowKeys([]);
    } catch (error) {
      console.error(`Không thể tải ${TABLE_NAME}:`, error);
      message.error(error.message || 'Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchText]);

  useEffect(() => {
    loadData(1, pageSize);
    // Page changes are loaded by useCmsTableColumns.onReload. Search starts a
    // fresh backend query from page 1 without triggering a second request when
    // the response updates the pagination state.
  }, [searchText, pageSize]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    setImageToken('');
    setFileList([]);
    form.resetFields();
  };

  const openCreate = () => {
    setEditingRecord(null);
    setImageToken('');
    setFileList([]);
    form.resetFields();
    form.setFieldsValue({ lv009: true, lv008: 1 });
    setDrawerOpen(true);
  };

  const openEdit = (record) => {
    setEditingRecord(record);
    setImageToken(record.lv006 || '');
    setFileList(record.lv006 ? [{
      uid: '-1',
      name: 'certificate.png',
      status: 'done',
      url: getImageUrlFromToken(record.lv006),
    }] : []);
    form.setFieldsValue(normalizeRecord(record));
    setDrawerOpen(true);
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

  const handleToggleActive = async (record, checked) => {
    try {
      const payload = {
        ...record,
        lv009: checked ? 'active' : 'inactive',
      };
      const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể cập nhật trạng thái');
      }
      message.success('Cập nhật trạng thái thành công');
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleImageUpload = async ({ file, onSuccess, onError }) => {
    setUploading(true);
    try {
      const currentToken = form.getFieldValue('lv006') || imageToken || '';
      const res = await uploadImageToTokenSystem(file, currentToken, 'auto');
      if (res.success && res.token) {
        setImageToken(res.token);
        form.setFieldsValue({ lv006: res.token });
        setFileList([{
          uid: file.uid,
          name: file.name,
          status: 'done',
          url: getImageUrlFromToken(res.token),
        }]);
        message.success('Tải ảnh chứng nhận thành công!');
        onSuccess?.('ok');
      } else {
        message.error(res.message || 'Lỗi tải ảnh');
        onError?.(new Error(res.message || 'Upload failed'));
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      message.error('Lỗi khi tải ảnh lên server');
      onError?.(error);
    } finally {
      setUploading(false);
    }
  };

  const saveInlineImageToken = async (record, token) => {
    const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
      ...record,
      lv006: token,
      [ROW_KEY]: record[ROW_KEY],
    });
    if (result !== true && result?.success !== true) throw new Error(result?.message || 'Không thể cập nhật hình ảnh');
    setData((current) => current.map((item) => String(item[ROW_KEY]) === String(record[ROW_KEY]) ? { ...item, lv006: token } : item));
  };

  const columns = [
    {
      title: <div style={{ textAlign: 'center' }}>STT</div>,
      key: 'stt',
      width: 68,
      fixed: 'left',
      render: (_value, record, index) => (
        <div style={{ textAlign: 'center' }}>
          {(currentPage - 1) * pageSize + index + 1}
        </div>
      ),
    },
    {
      title: 'Hình ảnh',
      dataIndex: 'lv006',
      key: 'lv006',
      width: 100,
      align: 'center',
      render: (value, record) => {
        return <InlineTokenImageCell token={value} label="ảnh chứng nhận" width={56} height={50} onSaveToken={(token) => saveInlineImageToken(record, token)} />;
        /* Legacy preview kept below for reference. */
        const url = getImageUrlFromToken(value);
        return url ? (
          <Image
            src={url}
            alt="Chứng nhận"
            style={{ width: '48px', height: '48px', objectFit: 'contain', borderRadius: '4px' }}
            fallback="https://placehold.co/100x100?text=No+Image"
          />
        ) : (
          <Tag color="default">Không có ảnh</Tag>
        );
      },
    },
    {
      title: 'Tên chứng nhận',
      dataIndex: 'lv004',
      key: 'lv004',
      width: 250,
      render: (value, record) => {
        return (
          <button
            type="button"
            onClick={() => openEdit(record)}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 0,
              fontWeight: 600,
              color: '#197dd3',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            {value}
          </button>
        );
      },
    },
    {
      title: 'Tổ chức cấp',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 200,
      render: (value) => value || <Text type="secondary">—</Text>,
    },
    {
      title: 'Thứ tự',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 90,
      align: 'center',
      render: (value) => <b>{value}</b>,
    },
    {
      title: 'Bật/Tắt',
      dataIndex: 'lv009',
      key: 'lv009',
      width: 120,
      align: 'center',
      render: (value, record) => {
        return (
          <Checkbox
            checked={value === 'active'}
            onChange={(e) => handleToggleActive(record, e.target.checked)}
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
    onReload: loadData,
    pageSize,
    currentPage,
    hasQuickRow: false,
  });

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Quản lý chứng nhận' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Award size={15} color="#ff7a00" />
          <span>Quản lý Chứng nhận</span>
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
          title={`Xóa ${selectedCount} chứng nhận đã chọn?`}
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
            placeholder="Tìm theo tên, tổ chức cấp..."
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value || '');
              setCurrentPage(1);
            }}
            style={{ width: 320 }}
          />
        </div>
        <Table
          loading={loading}
          dataSource={data}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          onRow={(record) => ({
            onDoubleClick: () => {
              openEdit(record);
            },
          })}
          pagination={{
            ...cmsTableColumns.paginationProps,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `Tổng ${total} chứng nhận`,
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={editingRecord ? 'Cập nhật chứng nhận' : 'Thêm chứng nhận mới'}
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
              Đồng ý
            </Button>
          </div>
        )}
      >
        <Form form={form} layout="vertical" onFinish={saveRecord} className={styles.customForm}>
          <Card bordered className={styles.cardShadow}>
            <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHỨNG NHẬN</Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Tên chứng nhận / Bằng khen"
                  rules={[{ required: true, message: 'Vui lòng nhập tên chứng nhận' }]}
                >
                  <Input placeholder="Nhập tên chứng nhận..." />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  name="lv005"
                  label="Tổ chức / Cơ quan cấp"
                >
                  <Input placeholder="Nhập tên tổ chức cấp..." />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  name="lv006"
                  label="Hình ảnh chứng nhận"
                >
                  <Input
                    placeholder="Chọn tệp hoặc dán token hình ảnh..."
                    value={imageToken}
                    onChange={(e) => {
                      const nextToken = e.target.value;
                      setImageToken(nextToken);
                      form.setFieldsValue({ lv006: nextToken });
                      if (!nextToken) {
                        setFileList([]);
                      }
                    }}
                    style={{ marginBottom: 8 }}
                  />
                  <TokenImageUpload
                    customRequest={handleImageUpload}
                    fileList={fileList}
                    onRemove={() => {
                      setImageToken('');
                      setFileList([]);
                      form.setFieldsValue({ lv006: '' });
                    }}
                    disabled={uploading}
                    onTokenApply={(token) => {
                      setImageToken(token);
                      form.setFieldsValue({ lv006: token });
                      setFileList([{ uid: `token-${token}`, name: token, status: 'done', url: getImageUrlFromToken(token) }]);
                    }}
                    buttonText="Tải ảnh lên"
                    loading={uploading}
                    uploadProps={{ showUploadList: { showPreviewIcon: false } }}
                  />
                  {imageToken ? (
                    <div style={{ marginTop: 8 }}>
                      <Button
                        danger
                        onClick={() => {
                          setImageToken('');
                          setFileList([]);
                          form.setFieldsValue({ lv006: '' });
                        }}
                      >
                        Xóa ảnh cũ
                      </Button>
                    </div>
                  ) : null}
                  {imageToken && (
                    <div style={{ marginTop: 12, textAlign: 'center' }}>
                      <Image
                        src={getImageUrlFromToken(imageToken)}
                        alt="Preview"
                        style={{ maxWidth: '100%', maxHeight: '180px', objectFit: 'contain', border: '1px solid #ddd', borderRadius: '4px', padding: '4px' }}
                      />
                    </div>
                  )}
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item
                  name="lv008"
                  label="Thứ tự hiển thị"
                >
                  <InputNumber min={0} style={{ width: '100%' }} placeholder="Thứ tự..." />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item
                  name="lv009"
                  label="Trạng thái"
                  valuePropName="checked"
                >
                  <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  name="lv007"
                  label="Ghi chú thêm"
                >
                  <Input.TextArea rows={4} placeholder="Nhập ghi chú hoặc mô tả ngắn..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyChungNhan;
