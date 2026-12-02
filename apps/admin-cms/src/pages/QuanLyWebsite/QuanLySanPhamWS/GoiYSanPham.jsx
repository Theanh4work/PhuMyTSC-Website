import { DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Input, message, Modal, Popconfirm, Space, Table, Tooltip, Typography } from 'antd';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import styles from '../QuanLyNoiDung/QLWeb.module.css';

const { Text, Title } = Typography;
const TABLE_NAME = 'wb_lv0006_child';
const TABLE_PREF_KEY = TABLE_NAME;

const GoiYSanPham = ({ embedded = false, productId, productRecord }) => {
  const [data, setData] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [modalSearchText, setModalSearchText] = useState('');
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [saving, setSaving] = useState(false);

  const productName = productRecord?.lv005 || productRecord?.lv002 || productId || '';

  const loadData = useCallback(async () => {
    if (!productId) {
      setData([]);
      setAllProducts([]);
      return;
    }
    setLoading(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'loadProductSuggestions', { productId, searchText });
      if (result?.success === false) throw new Error(result.message);
      const rows = result?.data || [];
      const products = result?.products || [];
      setData(rows.map((row, index) => ({ ...row, key: row.code || index })));
      setAllProducts(products.map((row) => ({ ...row, key: row.lv001 })));
      setSelectedRowKeys([]);
    } catch (error) {
      message.error(error.message || 'Không thể tải gợi ý sản phẩm');
    } finally {
      setLoading(false);
    }
  }, [productId, searchText]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addSuggestion = async (code) => {
    if (!productId || !code) return;
    setSaving(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'addProductSuggestion', { productId, suggestionCode: code });
      if (result?.success !== true && result !== true) throw new Error(result?.message || 'Không thể thêm sản phẩm gợi ý');
      message.success('Đã thêm sản phẩm gợi ý');
      setModalOpen(false);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm sản phẩm gợi ý');
    } finally {
      setSaving(false);
    }
  };

  const deleteSuggestions = async (codes) => {
    if (!productId || !codes.length) return;
    setSaving(true);
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteProductSuggestions', { productId, suggestionCodes: codes });
      if (result?.success !== true && result !== true) throw new Error(result?.message || 'Không thể xóa sản phẩm gợi ý');
      message.success(`Đã xóa ${codes.length} sản phẩm gợi ý`);
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể xóa sản phẩm gợi ý');
    } finally {
      setSaving(false);
    }
  };

  const productMap = useMemo(() => new Set(data.map((item) => String(item.code))), [data]);

  const modalProducts = useMemo(() => {
    const q = modalSearchText.trim().toLowerCase();
    return allProducts.filter((item) => {
      if (productMap.has(String(item.lv001))) return false;
      if (!q) return true;
      return [item.lv001, item.lv002].some((value) => String(value || '').toLowerCase().includes(q));
    });
  }, [allProducts, modalSearchText, productMap]);

  const columns = [
    {
      title: 'STT',
      width: 70,
      align: 'center',
      render: (_value, _record, index) => index + 1,
    },
    {
      title: 'Mã sản phẩm',
      dataIndex: 'code',
      width: 180,
      render: (value) => <b style={{ color: '#197dd3' }}>{value}</b>,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      render: (value) => value || <Text type="secondary">N/A</Text>,
    },
    {
      title: 'Thao tác',
      width: 110,
      align: 'center',
      render: (_value, record) => (
        <Popconfirm title="Xóa sản phẩm gợi ý này?" onConfirm={() => deleteSuggestions([record.code])}>
          <Button type="text" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  const cmsTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData,
    hasQuickRow: false,
  });
  const modalColumns = [
    {
      title: 'Mã sản phẩm',
      dataIndex: 'lv001',
      width: 180,
      render: (value) => <b>{value}</b>,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'lv002',
    },
    {
      title: 'Chọn',
      width: 100,
      align: 'center',
      render: (_value, record) => <Button type="link" loading={saving} onClick={() => addSuggestion(record.lv001)}>Chọn</Button>,
    },
  ];

  const selectedCount = selectedRowKeys.length;

  return (
    <div className={embedded ? undefined : styles.khoContainer}>
      {/* 1. COMPACT TOOLBAR */}
      <div className={styles.compactToolbar}>
        {/* Tiêu đề & Icon */}
        <div className={styles.toolbarTitle}>
          <Plus size={15} />
          <span>Gợi ý sản phẩm</span>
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
          onClick={() => setModalOpen(true)}
          disabled={!productId}
        >
          Thêm
        </Button>

        <Popconfirm
          title={`Xóa ${selectedCount} sản phẩm gợi ý đã chọn?`}
          onConfirm={() => deleteSuggestions(selectedRowKeys)}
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
      <Card className={styles.mainCard} title={embedded ? 'Gợi ý sản phẩm: ' + productName : undefined}>
        <div className={styles.filterSection}>
          <Input
            size="small"
            allowClear
            prefix={<Search size={14} />}
            placeholder="Tìm mã hoặc tên sản phẩm..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value || '')}
            style={{ width: 320 }}
          />
        </div>
        <Table
          loading={loading}
          dataSource={data}
          columns={cmsTableColumns.displayColumns}
          rowKey={(record) => record.code}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          pagination={{
            ...cmsTableColumns.paginationProps,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `Tổng ${total} sản phẩm`,
          }}
        />
      </Card>

      <Modal
        title="Chọn sản phẩm gợi ý"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={760}
      >
        <Input
          allowClear
          prefix={<Search size={16} />}
          placeholder="Nhập mã hoặc tên sản phẩm..."
          value={modalSearchText}
          onChange={(event) => setModalSearchText(event.target.value || '')}
          style={{ marginBottom: 12 }}
        />
        <Table
          loading={loading}
          dataSource={modalProducts}
          columns={modalColumns}
          rowKey="lv001"
          size="small"
          scroll={{ y: 420 }}
          pagination={{
            ...cmsTableColumns.paginationProps, pageSize: 10, showSizeChanger: true }}
        />
      </Modal>
    </div>
  );
};

export default GoiYSanPham;