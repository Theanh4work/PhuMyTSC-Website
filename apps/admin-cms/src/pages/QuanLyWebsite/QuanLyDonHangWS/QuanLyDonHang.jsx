import {
  EditOutlined,
  EyeOutlined,
  FilterOutlined,
  ReloadOutlined,
  LockOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import {
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Divider,
  Drawer,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popover,
  Popconfirm,
  Row,
  Select,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import DrawerHeaderTitle from '../../../components/common/DrawerHeaderTitle';
import dayjs from 'dayjs';
import { Database, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import useCmsTableColumns from '../../../hooks/useCmsTableColumns';
import { lv_LoadDataAPI } from '../../../services/apiServices';
import SelectLoaiSanPham from '../../../components/DropDown/SelectSanPhamWebsite';
import styles from '../QuanLyNoiDung/QLWeb.module.css';
import { sameHighlightValue } from '../../../utils/notificationStorage';

const { Text } = Typography;

const TABLE_NAME = 'wb_lv0016';
const ROW_KEY = 'lv001';
const TABLE_PREF_KEY = TABLE_NAME;

const formatCurrency = (value) => Number(value || 0).toLocaleString('vi-VN');
const normalizeFilterText = (value) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D')
  .toLowerCase()
  .trim();

const parseOrderNote = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;

  try {
    return JSON.parse(value);
  } catch (_error) {
    return null;
  }
};

const parsePaymentStatus = (value) => {
  if (!value) return {};
  if (typeof value === 'object' && !Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (_error) {
    return {};
  }
};

const formatPaymentAmount = (amount) => (
  amount === null || amount === undefined || amount === ''
    ? '—'
    : `${formatCurrency(amount)} đ`
);

const PaymentStatusDetails = ({ paymentData }) => {
  const status = String(paymentData?.status || 'unpaid').trim().toLowerCase();
  const isPaid = status === 'paid';
  const note = paymentData?.note;
  const noteText = note && typeof note === 'object' ? JSON.stringify(note) : note;

  return (
    <div style={{ minWidth: 220, maxWidth: 360 }}>
      <div><b>Trạng thái:</b> {isPaid ? 'Đã thanh toán' : (status === 'unpaid' ? 'Chưa thanh toán' : status)}</div>
      <div style={{ marginTop: 6 }}><b>Số tiền:</b> {formatPaymentAmount(paymentData?.amount)}</div>
      <div style={{ marginTop: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        <b>Mã giao dịch / ghi chú:</b> {noteText || '—'}
      </div>
    </div>
  );
};

const OrderNoteDetails = ({ noteData }) => {
  const items = Array.isArray(noteData?.items) ? noteData.items : [];

  return (
    <div style={{ maxWidth: 560 }}>
      <Row gutter={[12, 6]}>
        <Col span={12}><b>Mã đơn ERP:</b> {noteData.erpOrderId || '—'}</Col>
        <Col span={12}><b>Mã đơn:</b> {noteData.orderCode || '—'}</Col>
        <Col span={12}><b>Mã giảm giá:</b> {noteData.voucherCode || '—'}</Col>
        <Col span={12}><b>Số tiền giảm:</b> {formatCurrency(noteData.discountAmount)} đ</Col>
      </Row>
      {items.map((item, itemIndex) => (
        <div key={`${item.productCode || 'item'}-${itemIndex}`} style={{ marginTop: 10, padding: 10, background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 6 }}>
          <div><b>Sản phẩm:</b> {item.productName || item.productCode || '—'}</div>
          <div><b>Mã SP:</b> {item.productCode || '—'} · <b>Số lượng:</b> {item.quantity || 0}</div>
          <div><b>Đơn giá:</b> {formatCurrency(item.price)} đ</div>
          {item.note && <div><b>Ghi chú:</b> {item.note}</div>}
        </div>
      ))}
    </div>
  );
};

const isPendingOrder = (record) => {
  const statusText = String(record?.lv018_name ?? record?.lv018 ?? "").trim().toLowerCase();
  if (statusText.includes("hủy") || statusText.includes("huy") || statusText.includes("cancel")) return false;
  if (statusText.includes("thành công") || statusText.includes("thanh cong") || statusText.includes("xác nhận") || statusText.includes("xac nhan") || statusText.includes("hoàn thành") || statusText.includes("hoan thanh") || statusText.includes("đã giao") || statusText.includes("da giao")) return false;
  return true;
};

const QuanLyDonHang = ({ initialFilterStatus = null }) => {
  const location = useLocation();
  const tableContainerRef = useRef(null);
  const highlightId = new URLSearchParams(location.search).get('highlight');
  const isHighlighted = (record) => [record?.lv001, record?.lv002, record?.key, record?.id, record?.code, record?.orderCode]
    .some((value) => sameHighlightValue(value, highlightId));
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [pendingFilter, setPendingFilter] = useState(initialFilterStatus === 'pending');
  const [advancedFiltersExpanded, setAdvancedFiltersExpanded] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    dateRange: null,
    customerName: '',
    email: '',
    address: '',
    paymentMethod: undefined,
    amountFrom: null,
    amountTo: null,
    orderStatus: undefined,
    paymentStatus: undefined,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [quickRowData, setQuickRowData] = useState({});
  const [quickSaving, setQuickSaving] = useState(false);
  const [products, setProducts] = useState([]);
  const [originalDetails, setOriginalDetails] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [form] = Form.useForm();

  const loadProducts = useCallback(async () => {
    try {
      const response = await lv_LoadDataAPI('wb_lv0006', 'loadWebsiteData');
      const list = Array.isArray(response) ? response : response?.data || response?.rows || [];
      setProducts(list);
    } catch (error) {
      console.error("Lỗi khi load danh sách sản phẩm:", error);
    }
  }, []);

  const loadStatuses = useCallback(async () => {
    try {
      const response = await lv_LoadDataAPI('wb_lv0019', 'loadWebsiteData');
      const list = Array.isArray(response) ? response : response?.data || response?.rows || [];
      setStatusList(list);
    } catch (error) {
      console.error("Lỗi khi load danh sách trạng thái:", error);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadStatuses();
  }, [loadProducts, loadStatuses]);

  const normalizeRecord = (record) => {
    return {
      ...record,
      lv002: record.lv002 ? dayjs(record.lv002, ['YYYY-MM-DD', 'DD/MM/YYYY', 'YYYY-MM-DD HH:mm:ss']) : null,
      lv018: record.lv018 != null ? String(record.lv018) : undefined,
      lv020: record.lv020 != null ? Number(record.lv020) : 0,
      lv027: record.lv027 != null ? Number(record.lv027) : 0,
      lv028: record.lv028 != null ? Number(record.lv028) : 0,
      lv029: record.lv029 != null ? Number(record.lv029) : 0,
      lv032: record.lv032 ? dayjs(record.lv032, ['YYYY-MM-DD', 'DD/MM/YYYY']) : null,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv002: values.lv002 ? dayjs(values.lv002).format('YYYY-MM-DD') : '',
      lv018: values.lv018 != null ? String(values.lv018) : '',
      lv020: values.lv020 != null ? Number(values.lv020) : 0,
      lv027: values.lv027 != null ? Number(values.lv027) : 0,
      lv028: values.lv028 != null ? Number(values.lv028) : 0,
      lv029: values.lv029 != null ? Number(values.lv029) : 0,
      lv032: values.lv032 ? dayjs(values.lv032).format('YYYY-MM-DD') : '',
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
    form.resetFields();
  };

  const generateNextOrderCode = (existingData) => {
    const codes = existingData
      .map(item => item.lv001)
      .filter(code => typeof code === 'string' && code.trim().length > 0);

    if (codes.length === 0) {
      return 'DH0001';
    }

    let maxNumber = 0;
    let prefix = 'DH';
    let numberLength = 4;

    codes.forEach(code => {
      const match = code.match(/^([A-Za-z]+)(\d+)$/);
      if (match) {
        const currentPrefix = match[1];
        const currentNum = parseInt(match[2], 10);
        if (currentNum > maxNumber) {
          maxNumber = currentNum;
          prefix = currentPrefix;
          numberLength = match[2].length;
        }
      } else {
        const num = parseInt(code, 10);
        if (!isNaN(num) && num > maxNumber) {
          maxNumber = num;
          prefix = '';
          numberLength = code.length;
        }
      }
    });

    const nextNumber = maxNumber + 1;
    const nextNumStr = String(nextNumber).padStart(numberLength, '0');
    return `${prefix}${nextNumStr}`;
  };

  const recalculateOrderTotals = () => {
    const details = form.getFieldValue("details") || [];
    let total = 0;
    details.forEach(item => {
      const qty = Number(item?.lv004 || 0);
      const price = Number(item?.lv006 || 0);
      total += qty * price;
    });
    form.setFieldsValue({
      lv020: total,
      lv027: total
    });
  };

  const handleSelectProduct = (index, productId, option) => {
    const product = option?.item;
    if (!product) return;

    const unitPrice = Number(product.lv007 || 0);
    form.setFieldValue(["details", index, "lv006"], unitPrice);

    const quantity = form.getFieldValue(["details", index, "lv004"]) || 1;
    form.setFieldValue(["details", index, "lv003"], quantity * unitPrice);

    if (!form.getFieldValue(["details", index, "lv007"])) {
      form.setFieldValue(["details", index, "lv007"], dayjs());
    }

    recalculateOrderTotals();
  };

  const handleQuantityOrPriceChange = (index) => {
    const quantity = Number(form.getFieldValue(["details", index, "lv004"]) || 0);
    const price = Number(form.getFieldValue(["details", index, "lv006"]) || 0);
    form.setFieldValue(["details", index, "lv003"], quantity * price);
    recalculateOrderTotals();
  };

  const openCreate = () => {
    setEditingRecord(null);
    setOriginalDetails([]);
    form.resetFields();

    const nextOrderCode = generateNextOrderCode(data);

    form.setFieldsValue({
      lv001: nextOrderCode,
      lv002: dayjs(),
      lv018: undefined,
      lv020: 0,
      lv027: 0,
      lv028: 0,
      lv029: 0,
      details: [{
        lv004: 1,
        lv006: 0,
        lv003: 0,
        lv007: dayjs(),
      }]
    });
    setDrawerOpen(true);
  };

  const openEdit = async (record) => {
    setEditingRecord(record);
    setOriginalDetails([]);
    setDrawerOpen(true);

    try {
      const result = await lv_LoadDataAPI('wb_lv0017', 'loadWebsiteData', { searchText: record.lv001 });
      const rows = Array.isArray(result) ? result : (result?.data || []);
      const filteredRows = rows.filter(row => String(row.lv009) === String(record.lv001));

      const mappedRows = filteredRows.map(row => {
        const matchedProduct = products.find(p => String(p.lv002) === String(row.lv002));
        return {
          ...row,
          lv002_id: matchedProduct ? matchedProduct.lv001 : row.lv002,
          lv007: row.lv007 ? dayjs(row.lv007, ['YYYY-MM-DD', 'DD/MM/YYYY']) : null,
          lv003: row.lv003 != null ? Number(row.lv003) : 0,
          lv004: row.lv004 != null ? Number(row.lv004) : 0,
          lv006: row.lv006 != null ? Number(row.lv006) : 0,
        };
      });

      setOriginalDetails(mappedRows);
      form.setFieldsValue({
        ...normalizeRecord(record),
        details: mappedRows
      });
    } catch (error) {
      console.error("Lỗi khi load chi tiết đơn hàng:", error);
      form.setFieldsValue(normalizeRecord(record));
    }
  };

  const proceedSaveRecord = async (values) => {
    setSaving(true);
    try {
      const details = values.details || [];
      let calculatedTotal = 0;
      details.forEach(item => {
        const qty = Number(item?.lv004 || 0);
        const price = Number(item?.lv006 || 0);
        calculatedTotal += qty * price;
      });

      const valuesToSave = {
        ...values,
        lv020: calculatedTotal,
        lv027: calculatedTotal
      };

      const payload = serializeValues(valuesToSave);
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
      const action = editingRecord ? 'updateWebsiteRecord' : 'createWebsiteRecord';

      const result = await lv_LoadDataAPI(TABLE_NAME, action, payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Thao tác không thành công');
      }

      const orderId = editingRecord ? editingRecord[ROW_KEY] : values.lv001;

      const formDetails = values.details || [];
      const normalizedFormDetails = formDetails
        .filter(item => item.lv002_id)
        .map(item => {
          const product = products.find(p => String(p.lv001) === String(item.lv002_id));
          return {
            lv001: item.lv001,
            lv002: product ? product.lv002 : item.lv002_id,
            lv003: Number(item.lv003 || 0),
            lv004: Number(item.lv004 || 1),
            lv005: values.lv003 || '',
            lv006: Number(item.lv006 || 0),
            lv007: item.lv007 ? dayjs(item.lv007).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
            lv008: item.lv008 || '',
            lv009: orderId,
          };
        });

      if (editingRecord) {
        const originalIds = originalDetails.map(d => d.lv001).filter(Boolean);
        const currentIds = normalizedFormDetails.map(d => d.lv001).filter(Boolean);
        const deletedIds = originalIds.filter(id => !currentIds.includes(id));

        if (deletedIds.length > 0) {
          const delRes = await lv_LoadDataAPI('wb_lv0017', 'deleteWebsiteRecord', { ids: deletedIds });
          if (delRes !== true && delRes?.success !== true) {
            throw new Error(delRes?.message || 'Không thể xóa chi tiết sản phẩm cũ');
          }
        }

        for (const item of normalizedFormDetails) {
          if (item.lv001) {
            const updateRes = await lv_LoadDataAPI('wb_lv0017', 'updateWebsiteRecord', item);
            if (updateRes !== true && updateRes?.success !== true) {
              throw new Error(updateRes?.message || `Không thể cập nhật sản phẩm ${item.lv002}`);
            }
          } else {
            const createRes = await lv_LoadDataAPI('wb_lv0017', 'createWebsiteRecord', item);
            if (createRes !== true && createRes?.success !== true) {
              throw new Error(createRes?.message || `Không thể thêm sản phẩm ${item.lv002}`);
            }
          }
        }
      } else {
        for (const item of normalizedFormDetails) {
          const createRes = await lv_LoadDataAPI('wb_lv0017', 'createWebsiteRecord', item);
          if (createRes !== true && createRes?.success !== true) {
            throw new Error(createRes?.message || `Không thể thêm sản phẩm ${item.lv002}`);
          }
        }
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

  const saveRecord = async (values) => {
    if (editingRecord && editingRecord.lv018 != null && Number(editingRecord.lv018) > 0) {
      const statusName = editingRecord.lv018_name || editingRecord.lv018;
      Modal.confirm({
        title: 'Đơn hàng đang bị khóa',
        content: `Đơn hàng đang bị khóa với trạng thái: "${statusName}". Bạn có muốn đưa trạng thái về Hủy để cập nhật không?`,
        okText: 'Đồng ý',
        cancelText: 'Hủy bỏ',
        onOk: async () => {
          const updatedValues = { ...values, lv018: '0' };
          await proceedSaveRecord(updatedValues);
        },
      });
      return;
    }

    await proceedSaveRecord(values);
  };

  const showDeleteConfirmModal = (keys, details) => {
    const detailColumns = [
      {
        title: 'Tên sản phẩm',
        dataIndex: 'lv002_name',
        key: 'lv002_name',
        render: (text, record) => text || record.lv002 || '—',
      },
      {
        title: 'Đơn giá',
        dataIndex: 'lv006',
        key: 'lv006',
        align: 'right',
        render: (val) => val != null ? `${Number(val).toLocaleString('vi-VN')} đ` : '—',
      },
      {
        title: 'Số lượng',
        dataIndex: 'lv004',
        key: 'lv004',
        align: 'center',
        render: (val) => val != null ? Number(val).toLocaleString('vi-VN') : '—',
      },
      {
        title: 'Thành tiền',
        dataIndex: 'lv003',
        key: 'lv003',
        align: 'right',
        render: (val) => val != null ? <span style={{ fontWeight: 600, color: '#d32f2f' }}>{Number(val).toLocaleString('vi-VN')} đ</span> : '—',
      }
    ];

    Modal.confirm({
      title: 'Đơn hàng đang chứa chi tiết sản phẩm!',
      width: 700,
      content: (
        <div>
          <p style={{ marginBottom: '12px', color: '#e53935', fontWeight: 500 }}>
            Cảnh báo: Đơn hàng này có các sản phẩm chi tiết dưới đây. Khi xóa, trạng thái thanh toán sẽ bị hủy và toàn bộ chi tiết sản phẩm cũng sẽ bị xóa. Bạn có chắc chắn muốn xóa không?
          </p>
          <Table
            dataSource={details.map((item, idx) => ({ ...item, key: idx }))}
            columns={detailColumns}
            pagination={{ pageSize: 5 }}
            size="small"
            bordered
          />
        </div>
      ),
      okText: 'Xác nhận xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy bỏ',
      onOk: () => {
        deleteRecords(keys, true);
      }
    });
  };

  const deleteRecords = async (keys, confirmDelete = false) => {
    const hasLockedOrder = keys.some(key => {
      const order = data.find(item => String(item[ROW_KEY]) === String(key));
      return order && order.lv018 != null && Number(order.lv018) > 0;
    });

    const executeDelete = async (isConfirmed) => {
      setLoading(true);
      try {
        const result = await lv_LoadDataAPI(TABLE_NAME, 'deleteWebsiteRecord', {
          ids: keys,
          confirmDelete: isConfirmed ? 1 : 0
        });

        if (result?.success === false) {
          if (result?.hasDetails) {
            showDeleteConfirmModal(keys, result.details);
            return;
          }
          throw new Error(result?.message || 'Không thể xóa dữ liệu');
        }

        if (result === true || result?.success === true) {
          message.success(`Đã xóa ${keys.length} bản ghi thành công`);
          await loadData();
        } else {
          throw new Error(result?.message || 'Không thể xóa dữ liệu');
        }
      } catch (error) {
        message.error(error.message || 'Không thể xóa dữ liệu');
      } finally {
        setLoading(false);
      }
    };

    if (!confirmDelete && hasLockedOrder) {
      Modal.confirm({
        title: 'Xác nhận xóa đơn hàng',
        content: `Trong số đơn hàng bạn chọn có đơn hàng đã có trạng thái thanh toán (đang bị khóa). Khi xóa, trạng thái thanh toán của đơn hàng sẽ bị hủy. Bạn có chắc chắn muốn tiếp tục không?`,
        okText: 'Xác nhận',
        cancelText: 'Hủy bỏ',
        onOk: () => executeDelete(false),
      });
      return;
    }

    await executeDelete(confirmDelete);
  };

  const handleStatusChange = async (record, newValue) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
        lv001: record[ROW_KEY],
        lv018: newValue,
      });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Thao tác không thành công');
      }
      message.success('Cập nhật trạng thái thành công');
      await loadData();
    } catch (error) {
      console.error("Lỗi khi cập nhật trạng thái:", error);
      message.error(error.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleCheckboxChange = async (record, checked) => {
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
        lv001: record[ROW_KEY],
        lv018: checked ? 1 : 0,
      });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể cập nhật trạng thái hoàn thành');
      }
      message.success(checked ? 'Đánh dấu hoàn thành thành công' : 'Bỏ hoàn thành thành công');
      await loadData();
    } catch (error) {
      console.error("Lỗi khi cập nhật hoàn thành:", error);
      message.error(error.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleLockUnlockChange = (record, checked) => {
    const title = checked ? 'Khóa đơn hàng' : 'Mở khóa đơn hàng';
    const content = checked
      ? 'Đơn hàng sẽ khóa và không thể chỉnh sửa'
      : 'Nếu mở khóa trạng thái thanh toán sẽ bị hủy';

    Modal.confirm({
      title,
      content,
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          const newValue = checked ? '1' : '0';
          const result = await lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
            lv001: record[ROW_KEY],
            lv018: newValue,
          });
          if (result !== true && result?.success !== true) {
            throw new Error(result?.message || 'Không thể cập nhật trạng thái khóa/mở');
          }
          if (!checked) {
            message.warning('Đơn hàng đã mở khóa. Trạng thái thanh toán đã được chuyển thành Hủy.');
          } else {
            message.success('Khóa đơn hàng thành công');
          }
          await loadData();
        } catch (error) {
          console.error("Lỗi khi cập nhật khóa/mở đơn hàng:", error);
          message.error(error.message || 'Không thể cập nhật trạng thái khóa/mở');
        }
      }
    });
  };

  const handleBatchLockUnlock = (keys, lock) => {
    if (!keys || keys.length === 0) return;

    const title = lock ? 'Khóa đơn hàng hàng loạt' : 'Mở khóa đơn hàng hàng loạt';
    const content = lock
      ? `Bạn có chắc chắn muốn khóa ${keys.length} đơn hàng đã chọn? Đơn hàng sẽ khóa và không thể chỉnh sửa.`
      : `Bạn có chắc chắn muốn mở khóa ${keys.length} đơn hàng đã chọn? Nếu mở khóa trạng thái thanh toán sẽ bị hủy.`;

    Modal.confirm({
      title,
      content,
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: async () => {
        setLoading(true);
        try {
          const newValue = lock ? '1' : '0';
          const promises = keys.map(key =>
            lv_LoadDataAPI(TABLE_NAME, 'updateWebsiteRecord', {
              lv001: key,
              lv018: newValue,
            })
          );
          await Promise.all(promises);

          if (!lock) {
            message.warning('Các đơn hàng đã được mở khóa. Trạng thái thanh toán đã được chuyển thành Hủy.');
          } else {
            message.success('Khóa các đơn hàng thành công');
          }
          await loadData();
        } catch (error) {
          console.error("Lỗi khi cập nhật khóa/mở hàng loạt:", error);
          message.error('Không thể cập nhật trạng thái khóa/mở một số đơn hàng');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const updateQuickValue = (field, value) => {
    setQuickRowData((current) => ({ ...current, [field]: value }));
  };

  const submitQuickInsert = async () => {
    if (!quickRowData.lv001?.trim()) {
      message.warning('Vui lòng nhập mã đơn hàng');
      return;
    }
    setQuickSaving(true);
    try {
      const payload = serializeValues({
        lv002: dayjs().format('YYYY-MM-DD'),
        lv018: undefined,
        lv020: 0,
        lv027: 0,
        lv028: 0,
        lv029: 0,
        ...quickRowData,
      });
      const result = await lv_LoadDataAPI(TABLE_NAME, 'createWebsiteRecord', payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || 'Không thể thêm nhanh');
      }
      message.success('Thêm nhanh thành công');
      setQuickRowData({});
      await loadData();
    } catch (error) {
      message.error(error.message || 'Không thể thêm nhanh');
    } finally {
      setQuickSaving(false);
    }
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
      title: 'Mã tự động',
      dataIndex: 'lv001',
      key: 'lv001',
      width: 110,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Tự động</Text>;
        return <b style={{ color: '#197dd3' }}>{value}</b>;
      },
    },
    {
      title: 'Ngày tạo đơn',
      dataIndex: 'lv002',
      key: 'lv002',
      width: 170,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">Hôm nay</Text>;
        return value ? dayjs(value).format('DD/MM/YYYY HH:mm:ss') : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Mã hóa đơn',
      dataIndex: 'lv003',
      key: 'lv003',
      width: 180,
      render: (value, record) => record.isQuickRow
        ? <Text type="secondary">—</Text>
        : (value || <Text type="secondary">—</Text>),
    },
    {
      title: 'Tên khách hàng',
      dataIndex: 'lv005',
      key: 'lv005',
      width: 180,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Địa chỉ nhận',
      dataIndex: 'lv007',
      key: 'lv007',
      width: 260,
      ellipsis: true,
      render: (value, record) => record.isQuickRow
        ? <Text type="secondary">—</Text>
        : (value || <Text type="secondary">—</Text>),
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'lv008',
      key: 'lv008',
      width: 140,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        // Một số bản ghi cũ đang lưu số điện thoại ở lv009; ưu tiên lv008 theo mapping mới.
        return value || record.lv009 || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Email',
      dataIndex: 'lv015',
      key: 'lv015',
      width: 180,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value || <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Ghi chú',
      dataIndex: 'lv017',
      key: 'lv017',
      width: 150,
      ellipsis: true,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        if (!value) return <Text type="secondary">—</Text>;

        const noteData = parseOrderNote(value);
        const noteContent = noteData
          ? <OrderNoteDetails noteData={noteData} />
          : <div style={{ maxWidth: 460, whiteSpace: 'pre-wrap' }}>{value}</div>;

        return (
          <Popover title="Thông tin ghi chú đơn hàng" content={noteContent} trigger="hover" placement="bottomLeft">
            <Button type="link" size="small" style={{ padding: 0 }}>Xem ghi chú</Button>
          </Popover>
        );
      },
    },
    {
      title: 'Số tiền hóa đơn',
      dataIndex: 'lv020',
      key: 'lv020',
      width: 150,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value != null ? <span style={{ fontWeight: 600, color: '#d32f2f' }}>{Number(value).toLocaleString('vi-VN')} đ</span> : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Loại thanh toán',
      dataIndex: 'lv021',
      key: 'lv021',
      width: 150,
      render: (value, record) => record.isQuickRow
        ? <Text type="secondary">—</Text>
        : (value || <Text type="secondary">—</Text>),
    },
    {
      title: 'Số tiền thực tế',
      dataIndex: 'lv027',
      key: 'lv027',
      width: 160,
      align: 'right',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return value != null
          ? <span style={{ fontWeight: 600, color: '#389e0d' }}>{formatCurrency(value)} đ</span>
          : <Text type="secondary">—</Text>;
      },
    },
    {
      title: 'Trạng thái thanh toán',
      dataIndex: 'lv035',
      key: 'lv035',
      width: 180,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;

        const paymentData = parsePaymentStatus(value);
        const isPaid = String(paymentData.status || 'unpaid').trim().toLowerCase() === 'paid';

        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Checkbox checked={isPaid} disabled aria-label={isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'} />
            <Text type={isPaid ? 'success' : 'secondary'} style={{ fontSize: 12 }}>
              {isPaid ? 'Đã trả' : 'Chưa trả'}
            </Text>
            <Popover
              title="Thông tin thanh toán"
              content={<PaymentStatusDetails paymentData={paymentData} />}
              trigger="hover"
              placement="bottom"
            >
              <Button
                type="text"
                size="small"
                icon={<EyeOutlined />}
                aria-label="Xem thông tin thanh toán"
                title="Xem thông tin thanh toán"
              />
            </Popover>
          </div>
        );
      },
    },
    {
      title: 'Trạng thái đơn hàng',
      dataIndex: 'lv018',
      key: 'lv018',
      width: 180,
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return (
          <Select
            value={value != null ? String(value) : undefined}
            style={{ width: '100%' }}
            onChange={(newValue) => handleStatusChange(record, newValue)}
            placeholder="Chọn trạng thái"
            showSearch
            allowClear
            optionFilterProp="children"
            filterOption={(input, option) =>
              (option?.children ?? '').toLowerCase().includes(input.toLowerCase())
            }
          >
            {statusList.map((status) => (
              <Select.Option key={status.lv001} value={status.lv001}>
                {status.lv002}
              </Select.Option>
            ))}
          </Select>
        );
      },
    },
    {
      title: 'Khóa/mở đơn hàng',
      dataIndex: 'lv018',
      key: 'lockUnlock',
      width: 150,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return (
          <Checkbox
            checked={Number(value) > 0}
            onChange={(e) => handleLockUnlockChange(record, e.target.checked)}
          />
        );
      },
    },
    {
      title: 'Đã hoàn thành',
      dataIndex: 'lv018',
      key: 'lv018_done',
      width: 130,
      align: 'center',
      render: (value, record) => {
        if (record.isQuickRow) return <Text type="secondary">—</Text>;
        return (
          <Checkbox
            checked={Number(value) === 1}
            onChange={(e) => handleCheckboxChange(record, e.target.checked)}
          />
        );
      },
    },
  ];

  const cmsMainTableColumns = useCmsTableColumns({
    tableName: TABLE_NAME,
    prefTable: TABLE_PREF_KEY,
    columns,
    requiredKeys: [],
    onReload: loadData,
    pageSize,
    currentPage,
  });

  useEffect(() => {
    if (cmsMainTableColumns.meta?.maxRows) {
      setPageSize(cmsMainTableColumns.meta.maxRows);
    }
    if (cmsMainTableColumns.meta?.curPage) {
      setCurrentPage(cmsMainTableColumns.meta.curPage);
    }
  }, [cmsMainTableColumns.meta?.maxRows, cmsMainTableColumns.meta?.curPage]);

  const paymentMethodOptions = useMemo(() => (
    Array.from(new Set(
      data
        .map((record) => String(record.lv021 || '').trim())
        .filter(Boolean),
    )).map((method) => ({ value: method, label: method }))
  ), [data]);

  const advancedFilterCount = Object.entries(advancedFilters).filter(([key, value]) => {
    if (key === 'dateRange') return Array.isArray(value) && value.some(Boolean);
    return value !== '' && value !== null && value !== undefined;
  }).length;

  const filteredData = useMemo(() => data.filter((record) => {
    if (pendingFilter && !isPendingOrder(record)) return false;

    const { dateRange, customerName, email, address, paymentMethod, amountFrom, amountTo, orderStatus, paymentStatus } = advancedFilters;
    const [startDate, endDate] = dateRange || [];
    if (startDate || endDate) {
      const orderDate = dayjs(record.lv002);
      if (!orderDate.isValid()) return false;
      if (startDate && orderDate.isBefore(startDate.startOf('day'))) return false;
      if (endDate && orderDate.isAfter(endDate.endOf('day'))) return false;
    }

    const containsFilterText = (value, query) => (
      !query || normalizeFilterText(value).includes(normalizeFilterText(query))
    );
    if (!containsFilterText(record.lv005, customerName)) return false;
    if (!containsFilterText(record.lv015, email)) return false;
    if (!containsFilterText(record.lv007, address)) return false;
    if (paymentMethod && String(record.lv021 || '').trim() !== paymentMethod) return false;

    const amount = record.lv020 === null || record.lv020 === undefined || record.lv020 === ''
      ? Number.NaN
      : Number(record.lv020);
    if (amountFrom !== null && amountFrom !== undefined && (!Number.isFinite(amount) || amount < amountFrom)) return false;
    if (amountTo !== null && amountTo !== undefined && (!Number.isFinite(amount) || amount > amountTo)) return false;

    if (orderStatus !== null && orderStatus !== undefined && String(record.lv018 ?? '') !== String(orderStatus)) return false;
    if (paymentStatus) {
      const isPaid = String(parsePaymentStatus(record.lv035).status || 'unpaid').trim().toLowerCase() === 'paid';
      if (paymentStatus === 'paid' && !isPaid) return false;
      if (paymentStatus === 'unpaid' && isPaid) return false;
    }

    return true;
  }), [advancedFilters, data, pendingFilter]);

  const updateAdvancedFilter = (field, value) => {
    setAdvancedFilters((current) => ({ ...current, [field]: value }));
    setCurrentPage(1);
    setSelectedRowKeys([]);
  };

  const clearAdvancedFilters = () => {
    setAdvancedFilters({
      dateRange: null,
      customerName: '',
      email: '',
      address: '',
      paymentMethod: undefined,
      amountFrom: null,
      amountTo: null,
      orderStatus: undefined,
      paymentStatus: undefined,
    });
    setCurrentPage(1);
    setSelectedRowKeys([]);
  };

  const selectedCount = selectedRowKeys.length;
  const highlightedIndex = highlightId
    ? filteredData.findIndex((record) => isHighlighted(record))
    : -1;
  const highlightedPage = highlightedIndex >= 0
    ? Math.floor(highlightedIndex / Number(pageSize || 20)) + 1
    : undefined;

  useEffect(() => {
    if (!highlightId || loading) return undefined;
    const timer = window.setTimeout(() => {
      tableContainerRef.current?.querySelectorAll('.ant-table-row.notification-highlight-row').forEach((row) => {
        row.classList.remove('notification-highlight-row');
      });
      const targetRow = Array.from(tableContainerRef.current?.querySelectorAll('.ant-table-row[data-row-key]') || [])
        .find((row) => sameHighlightValue(row.getAttribute('data-row-key'), highlightId));
      if (targetRow) {
        targetRow.classList.add('notification-highlight-row');
        targetRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [data, highlightId, loading, currentPage, pageSize]);

  return (
    <div ref={tableContainerRef} className={styles.khoContainer}>
      <Breadcrumb
        className={styles.pageBreadcrumb}
        items={[{ title: 'Quản lý Website' }, { title: 'Quản lý đơn hàng' }]}
      />

      <div className={styles.compactToolbar}>
        <div className={styles.toolbarTitle}>
          <Database size={15} />
          <span>Quản lý đơn hàng</span>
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
        <Button
          size="small"
          icon={<LockOutlined style={{ fontSize: 12 }} />}
          disabled={!selectedCount}
          onClick={() => handleBatchLockUnlock(selectedRowKeys, true)}
        >
          Khóa
        </Button>
        <Button
          size="small"
          icon={<UnlockOutlined style={{ fontSize: 12 }} />}
          disabled={!selectedCount}
          onClick={() => handleBatchLockUnlock(selectedRowKeys, false)}
        >
          Mở khóa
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
          {cmsMainTableColumns.selector}
        </div>
      </div>

      <Card className={styles.mainCard}>
        <div className={`${styles.filterSection} ${styles.orderFilterSection}`} style={{ display: 'flex', flexDirection: 'column' }}>
          <div className={styles.orderFilterControls}>
            <Input
              size="small"
              allowClear
              prefix={<Search size={14} />}
              placeholder="Tìm theo mã đơn hàng, người nhận..."
              value={searchText}
              onChange={(event) => setSearchText(event.target.value || '')}
              style={{ width: 320 }}
            />
            <Button
              size="small"
              icon={<FilterOutlined />}
              aria-expanded={advancedFiltersExpanded}
              onClick={() => setAdvancedFiltersExpanded((expanded) => !expanded)}
            >
              {advancedFiltersExpanded ? 'Ẩn bộ lọc nâng cao' : 'Bộ lọc nâng cao'}
              {advancedFilterCount ? ` (${advancedFilterCount})` : ''}
            </Button>
            {pendingFilter && (
              <Tag color="gold" closable onClose={() => setPendingFilter(false)}>
                Đang lọc: Đơn hàng đang xử lý
              </Tag>
            )}
          </div>
          <div
            className={`${styles.orderFilterExpansion} ${advancedFiltersExpanded ? styles.orderFilterExpansionExpanded : ''}`}
            aria-hidden={!advancedFiltersExpanded}
          >
            <div className={styles.orderFilterExpansionContent}>
              <div style={{ width: '100%', padding: 12, border: '1px solid #f0f0f0', borderRadius: 8, background: '#fafafa' }}>
                <Row gutter={[12, 12]}>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Ngày tạo đơn</div>
                    <DatePicker.RangePicker
                      value={advancedFilters.dateRange}
                      onChange={(value) => updateAdvancedFilter('dateRange', value)}
                      format="DD/MM/YYYY"
                      style={{ width: '100%' }}
                      placeholder={['Từ ngày', 'Đến ngày']}
                    />
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Tên khách hàng</div>
                    <Input
                      allowClear
                      value={advancedFilters.customerName}
                      onChange={(event) => updateAdvancedFilter('customerName', event.target.value)}
                      placeholder="Nhập tên khách hàng"
                    />
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Email</div>
                    <Input
                      allowClear
                      value={advancedFilters.email}
                      onChange={(event) => updateAdvancedFilter('email', event.target.value)}
                      placeholder="Nhập email"
                    />
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Địa chỉ nhận</div>
                    <Input
                      allowClear
                      value={advancedFilters.address}
                      onChange={(event) => updateAdvancedFilter('address', event.target.value)}
                      placeholder="Nhập địa chỉ"
                    />
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Phương thức thanh toán</div>
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="children"
                      value={advancedFilters.paymentMethod}
                      onChange={(value) => updateAdvancedFilter('paymentMethod', value)}
                      placeholder="Tất cả phương thức"
                      style={{ width: '100%' }}
                    >
                      {paymentMethodOptions.map((option) => (
                        <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>
                      ))}
                    </Select>
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Trạng thái đơn hàng</div>
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="children"
                      value={advancedFilters.orderStatus}
                      onChange={(value) => updateAdvancedFilter('orderStatus', value)}
                      placeholder="Tất cả trạng thái"
                      style={{ width: '100%' }}
                    >
                      {statusList.map((status) => (
                        <Select.Option key={status.lv001} value={String(status.lv001)}>{status.lv002}</Select.Option>
                      ))}
                    </Select>
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Trạng thái thanh toán</div>
                    <Select
                      allowClear
                      value={advancedFilters.paymentStatus}
                      onChange={(value) => updateAdvancedFilter('paymentStatus', value)}
                      placeholder="Tất cả trạng thái thanh toán"
                      style={{ width: '100%' }}
                    >
                      <Select.Option value="paid">Đã thanh toán</Select.Option>
                      <Select.Option value="unpaid">Chưa thanh toán</Select.Option>
                    </Select>
                  </Col>
                  <Col span={12}>
                    <div style={{ marginBottom: 4 }}>Số tiền hóa đơn</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <InputNumber
                        min={0}
                        value={advancedFilters.amountFrom}
                        onChange={(value) => updateAdvancedFilter('amountFrom', value)}
                        placeholder="Từ"
                        style={{ width: '100%' }}
                      />
                      <InputNumber
                        min={0}
                        value={advancedFilters.amountTo}
                        onChange={(value) => updateAdvancedFilter('amountTo', value)}
                        placeholder="Đến"
                        style={{ width: '100%' }}
                      />
                    </div>
                  </Col>
                </Row>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                  <Text type="secondary">{advancedFilterCount ? `Đang dùng ${advancedFilterCount} tiêu chí` : 'Chưa áp dụng tiêu chí nâng cao'}</Text>
                  <Button size="small" onClick={clearAdvancedFilters}>Xóa bộ lọc</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <Table
          loading={loading}
          dataSource={[{ isQuickRow: true, key: '__QUICK_INSERT__' }, ...filteredData]}
          columns={cmsMainTableColumns.displayColumns}
          rowKey={(record) => record[ROW_KEY] ?? record.key}
          rowClassName={(record) => {
            if (record.isQuickRow) return '';
            if (highlightId && isHighlighted(record)) return 'notification-highlight-row';
            const statusVal = record.lv018 != null ? Number(record.lv018) : 0;
            return statusVal === 0 ? styles.editableRow : styles.disabledRow;
          }}
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({ disabled: record.isQuickRow }),
          }}
          scroll={{ x: 'max-content', y: 'calc(100vh - 420px)' }}
          onRow={(record) => ({
            className: highlightId && isHighlighted(record) ? 'notification-highlight-row' : undefined,
            onDoubleClick: () => {
              if (!record.isQuickRow) openEdit(record);
            },
          })}
          pagination={{
            ...cmsMainTableColumns.paginationProps,
            current: highlightedPage || currentPage,
            pageSize,
            total: filteredData.length + 1,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50', '100'],
            showTotal: (total) => `Tổng ${total - 1} bản ghi`,
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            },
          }}
        />
      </Card>

      <Drawer
        title={(
          <DrawerHeaderTitle
            title={editingRecord ? 'Cập nhật thông tin đơn hàng' : 'Tạo mới đơn hàng'}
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
        width={isDrawerExpanded ? 'calc(100vw - var(--sidebar-width, 270px))' : 1000}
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
          <Tabs
            defaultActiveKey="1"
            type="card"
            items={[
              {
                key: '1',
                label: '1. Thông tin chung & Sản phẩm',
                children: (
                  <div style={{ padding: '8px 0' }}>
                    <Card bordered className={styles.cardShadow}>
                      <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN CHUNG ĐƠN HÀNG</Divider>
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv001"
                            label="Mã đơn hàng"
                            rules={[{ required: true, message: 'Vui lòng nhập mã đơn hàng' }]}
                          >
                            <Input placeholder="Nhập mã đơn hàng..." disabled={!!editingRecord} />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv002"
                            label="Ngày lập đơn"
                            rules={[{ required: true, message: 'Vui lòng nhập ngày lập đơn' }]}
                          >
                            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv003"
                            label="Mã người dùng đặt hàng"
                          >
                            <Input placeholder="Mã tài khoản người dùng..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv019"
                            label="Mã hóa đơn"
                          >
                            <Input placeholder="Nhập mã hóa đơn..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv018"
                            label="Trạng thái đơn hàng"
                          >
                            <Select
                              placeholder="Chọn trạng thái..."
                              showSearch
                              allowClear
                              optionFilterProp="children"
                              filterOption={(input, option) =>
                                (option?.children ?? '').toLowerCase().includes(input.toLowerCase())
                              }
                            >
                              {statusList.map((status) => (
                                <Select.Option key={status.lv001} value={status.lv001}>
                                  {status.lv002}
                                </Select.Option>
                              ))}
                            </Select>
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv034"
                            label="Người sửa đổi đơn hàng"
                          >
                            <Input disabled placeholder="Tự sinh bởi hệ thống..." />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Divider orientation="center" className={styles.dividerSolid}>DANH SÁCH SẢN PHẨM CHI TIẾT</Divider>
                      <Form.List name="details">
                        {(fields, { add, remove }) => (
                          <div className="order-details-wrapper" style={{ border: '1px solid #d9d9d9', borderRadius: '8px', padding: '16px', background: '#fafafa' }}>
                            <div className="order-detail-header" style={{ marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid #f0f0f0' }}>
                              <Row gutter={12}>
                                <Col span={8}>
                                  <Typography.Text strong>Sản phẩm</Typography.Text>
                                </Col>
                                <Col span={3}>
                                  <Typography.Text strong>Số lượng</Typography.Text>
                                </Col>
                                <Col span={4}>
                                  <Typography.Text strong>Đơn giá</Typography.Text>
                                </Col>
                                <Col span={4}>
                                  <Typography.Text strong>Thành tiền</Typography.Text>
                                </Col>
                                <Col span={4}>
                                  <Typography.Text strong>Mã hàng kho</Typography.Text>
                                </Col>
                                <Col span={1}></Col>
                              </Row>
                            </div>
                            <div className="order-fields-list" style={{ maxHeight: '350px', overflowY: 'auto', overflowX: 'hidden' }}>
                              {fields.map((field, index) => (
                                <div key={field.key} className="order-detail-row" style={{ marginBottom: '12px' }}>
                                  <Row gutter={12} align="middle">
                                    <Col span={8}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv002_id"]}
                                        rules={[{ required: true, message: "Chọn sản phẩm" }]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <SelectLoaiSanPham
                                          placeholder="Chọn sản phẩm..."
                                          onChange={(val, option) => handleSelectProduct(field.name, val, option)}
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={3}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv004"]}
                                        rules={[{ required: true, message: "SL" }]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <InputNumber
                                          min={1}
                                          style={{ width: "100%" }}
                                          placeholder="SL"
                                          onChange={() => handleQuantityOrPriceChange(field.name)}
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={4}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv006"]}
                                        rules={[{ required: true, message: "Giá" }]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <InputNumber
                                          min={0}
                                          style={{ width: "100%" }}
                                          placeholder="Giá"
                                          formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : ""}
                                          parser={(value) => value.replace(/,/g, "")}
                                          onChange={() => handleQuantityOrPriceChange(field.name)}
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={4}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv003"]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <InputNumber
                                          disabled
                                          min={0}
                                          style={{ width: "100%", backgroundColor: '#f5f5f5', color: '#d32f2f', fontWeight: '600' }}
                                          placeholder="Thành tiền"
                                          formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : ""}
                                          parser={(value) => value.replace(/,/g, "")}
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={4}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv008"]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <Input placeholder="Mã hàng kho" />
                                      </Form.Item>
                                    </Col>
                                    <Col span={1} style={{ textAlign: "center" }}>
                                      {fields.length > 1 && (
                                        <Button
                                          type="text"
                                          danger
                                          icon={<Trash2 size={16} />}
                                          onClick={() => {
                                            remove(field.name);
                                            setTimeout(recalculateOrderTotals, 0);
                                          }}
                                          style={{ padding: 0 }}
                                        />
                                      )}
                                    </Col>
                                  </Row>
                                </div>
                              ))}
                            </div>
                            <div className="order-actions" style={{ marginTop: '12px' }}>
                              <Button
                                type="dashed"
                                block
                                onClick={() => add({ lv004: 1, lv006: 0, lv003: 0, lv007: dayjs() })}
                                icon={<Plus size={16} />}
                              >
                                Thêm sản phẩm
                              </Button>
                            </div>
                          </div>
                        )}
                      </Form.List>

                      <Divider style={{ margin: '16px 0' }} />
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv020"
                            label="Tổng số tiền đơn hàng"
                          >
                            <InputNumber
                              disabled
                              style={{
                                width: '100%',
                                backgroundColor: '#f0f5ff',
                                border: '1px solid #adc6ff',
                                color: '#1d39c4',
                                fontWeight: 'bold',
                                fontSize: '15px'
                              }}
                              min={0}
                              formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                              parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                              placeholder="0"
                            />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv027"
                            label="Tổng số tiền thực tế cần thanh toán"
                          >
                            <InputNumber
                              disabled
                              style={{
                                width: '100%',
                                backgroundColor: '#fff0f6',
                                border: '1px solid #ffadd2',
                                color: '#c41d7f',
                                fontWeight: 'bold',
                                fontSize: '15px'
                              }}
                              min={0}
                              formatter={(value) => value ? `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0'}
                              parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                              placeholder="0"
                            />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Card>
                  </div>
                )
              },
              {
                key: '2',
                label: '2. Khách hàng & Thanh toán',
                children: (
                  <div style={{ padding: '8px 0' }}>
                    <Card bordered className={styles.cardShadow}>
                      <Divider orientation="center" className={styles.dividerSolid}>THÔNG TIN KHÁCH HÀNG & GIAO NHẬN</Divider>
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv004"
                            label="Tên người nhận hàng"
                          >
                            <Input placeholder="Tên người nhận..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv005"
                            label="Họ tên lót & Tên đệm (1)"
                          >
                            <Input placeholder="Nhập họ tên 1..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv006"
                            label="Họ tên lót & Tên đệm (2)"
                          >
                            <Input placeholder="Nhập họ tên 2..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv009"
                            label="Số điện thoại chính (1)"
                          >
                            <Input placeholder="Nhập số điện thoại 1..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv010"
                            label="Số điện thoại phụ (2)"
                          >
                            <Input placeholder="Nhập số điện thoại 2..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv015"
                            label="Địa chỉ email chính (1)"
                          >
                            <Input placeholder="Nhập email 1..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv016"
                            label="Địa chỉ email phụ (2)"
                          >
                            <Input placeholder="Nhập email 2..." />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item
                            name="lv007"
                            label="Địa chỉ giao hàng chính (1)"
                          >
                            <Input.TextArea rows={2} placeholder="Nhập địa chỉ giao nhận chính..." />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item
                            name="lv008"
                            label="Địa chỉ giao hàng phụ (2)"
                          >
                            <Input.TextArea rows={2} placeholder="Nhập địa chỉ giao nhận phụ..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv011"
                            label="Tỉnh / Thành phố chính (1)"
                          >
                            <Input placeholder="VD: TP. Hồ Chí Minh..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv012"
                            label="Tỉnh / Thành phố phụ (2)"
                          >
                            <Input placeholder="VD: Bình Dương..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv013"
                            label="Quận / Huyện chính (1)"
                          >
                            <Input placeholder="VD: Quận 1..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv014"
                            label="Quận / Huyện phụ (2)"
                          >
                            <Input placeholder="VD: Dĩ An..." />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item label="Thông tin ghi chú giao hàng">
                            <Form.Item noStyle shouldUpdate={(prevValues, currentValues) => prevValues.lv017 !== currentValues.lv017}>
                              {({ getFieldValue }) => {
                                const noteValue = getFieldValue('lv017');
                                const noteData = parseOrderNote(noteValue);

                                // Ghi chú được hệ thống website tạo ở dạng JSON sẽ hiển thị cùng cấu trúc với bảng.
                                // Giá trị lv017 vẫn được giữ nguyên trong form để không làm thay đổi dữ liệu khi lưu.
                                if (noteData) {
                                  return <OrderNoteDetails noteData={noteData} />;
                                }

                                return (
                                  <Form.Item name="lv017" noStyle>
                                    <Input.TextArea rows={3} placeholder="Ghi chú thêm về đơn hàng hoặc giao nhận..." />
                                  </Form.Item>
                                );
                              }}
                            </Form.Item>
                          </Form.Item>
                        </Col>
                      </Row>

                      <Divider orientation="center" className={styles.dividerSolid}>THÀNH TIỀN & PHƯƠNG THỨC THANH TOÁN</Divider>
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv028"
                            label="Số tiền thực nhận (đã trừ phí)"
                          >
                            <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Số tiền thực nhận..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv029"
                            label="Phí dịch vụ giao dịch"
                          >
                            <InputNumber style={{ width: '100%' }} min={0} formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} parser={(value) => value.replace(/\$\s?|(,*)/g, '')} placeholder="Phí dịch vụ..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv021"
                            label="Hình thức thanh toán (Giỏ hàng)"
                          >
                            <Input placeholder="VD: COD, BankTransfer, Online..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv030"
                            label="Hình thức kết nối (NL/BK/Bank)"
                          >
                            <Input placeholder="VD: Ngân Lượng, Bảo Kim..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv022"
                            label="Tên ngân hàng thanh toán"
                          >
                            <Input placeholder="VD: Vietcombank..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv023"
                            label="Số tài khoản ngân hàng"
                          >
                            <Input placeholder="Nhập số tài khoản..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv024"
                            label="Tên chủ tài khoản"
                          >
                            <Input placeholder="Nhập tên chủ tài khoản..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv025"
                            label="Địa chỉ email nhận hóa đơn"
                          >
                            <Input placeholder="Nhập email nhận hóa đơn..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv031"
                            label="Trạng thái giao dịch"
                          >
                            <Input placeholder="VD: Chờ thanh toán, Đã thanh toán..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv032"
                            label="Ngày hoàn thành/đóng đơn hàng"
                          >
                            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item
                            name="lv026"
                            label="Nội dung/Dữ liệu phản hồi từ cổng thanh toán"
                          >
                            <Input.TextArea rows={3} placeholder="Phản hồi hệ thống..." />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Card>
                  </div>
                )
              }
            ]}
          />
        </Form>
      </Drawer>
    </div>
  );
};

export default QuanLyDonHang;
