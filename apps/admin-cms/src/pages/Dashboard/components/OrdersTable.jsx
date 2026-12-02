import React, { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { Eye, Lock, Unlock, Trash2, Plus } from "lucide-react";
import dayjs from "dayjs";
import { formatCurrency, getStatusMeta } from "../dashboardData";
import { useTabs } from "../../../contexts/TabContext";
import { lv_LoadDataAPI } from "../../../services/apiServices";
import SelectLoaiSanPham from "../../../components/DropDown/SelectSanPhamWebsite";
import DrawerHeaderTitle from "../../../components/common/DrawerHeaderTitle";
import styles from "../DashboardNew.module.css";
import drawerStyles from "../../QuanLyWebsite/QuanLyNoiDung/QLWeb.module.css";

const { Text } = Typography;
const TABLE_NAME = "wb_lv0016";
const ROW_KEY = "lv001";

const OrdersTable = ({ data = [], onRefresh }) => {
  const { addTab } = useTabs();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState([]);
  const [originalDetails, setOriginalDetails] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [form] = Form.useForm();

  const loadProducts = useCallback(async () => {
    try {
      const response = await lv_LoadDataAPI("wb_lv0006", "loadWebsiteData", {
        __skipCmsPrefs: true,
      });
      const list = Array.isArray(response)
        ? response
        : response?.data || response?.rows || [];
      setProducts(list);
    } catch (error) {
      console.error("Lỗi khi load danh sách sản phẩm:", error);
    }
  }, []);

  const loadStatuses = useCallback(async () => {
    try {
      const response = await lv_LoadDataAPI("wb_lv0019", "loadWebsiteData", {
        __skipCmsPrefs: true,
      });
      const list = Array.isArray(response)
        ? response
        : response?.data || response?.rows || [];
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
      lv002: record.lv002
        ? dayjs(record.lv002, ["YYYY-MM-DD", "DD/MM/YYYY", "YYYY-MM-DD HH:mm:ss"])
        : null,
      lv018: record.lv018 != null ? String(record.lv018) : undefined,
      lv020: record.lv020 != null ? Number(record.lv020) : 0,
      lv027: record.lv027 != null ? Number(record.lv027) : 0,
      lv028: record.lv028 != null ? Number(record.lv028) : 0,
      lv029: record.lv029 != null ? Number(record.lv029) : 0,
      lv032: record.lv032
        ? dayjs(record.lv032, ["YYYY-MM-DD", "DD/MM/YYYY"])
        : null,
    };
  };

  const serializeValues = (values) => {
    return {
      ...values,
      lv002: values.lv002 ? dayjs(values.lv002).format("YYYY-MM-DD") : "",
      lv018: values.lv018 != null ? String(values.lv018) : "",
      lv020: values.lv020 != null ? Number(values.lv020) : 0,
      lv027: values.lv027 != null ? Number(values.lv027) : 0,
      lv028: values.lv028 != null ? Number(values.lv028) : 0,
      lv029: values.lv029 != null ? Number(values.lv029) : 0,
      lv032: values.lv032 ? dayjs(values.lv032).format("YYYY-MM-DD") : "",
    };
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    form.resetFields();
  };

  const recalculateOrderTotals = () => {
    const details = form.getFieldValue("details") || [];
    let total = 0;
    details.forEach((item) => {
      const qty = Number(item?.lv004 || 0);
      const price = Number(item?.lv006 || 0);
      total += qty * price;
    });
    form.setFieldsValue({
      lv020: total,
      lv027: total,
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
    const quantity = Number(
      form.getFieldValue(["details", index, "lv004"]) || 0
    );
    const price = Number(form.getFieldValue(["details", index, "lv006"]) || 0);
    form.setFieldValue(["details", index, "lv003"], quantity * price);
    recalculateOrderTotals();
  };

  const openEdit = async (item) => {
    const record = item.rawRecord || item;
    setEditingRecord(record);
    setOriginalDetails([]);
    setDrawerOpen(true);

    try {
      const result = await lv_LoadDataAPI("wb_lv0017", "loadWebsiteData", {
        searchText: record.lv001 || item.code,
      });
      const rows = Array.isArray(result) ? result : result?.data || [];
      const filteredRows = rows.filter(
        (row) => String(row.lv009) === String(record.lv001 || item.code)
      );

      const mappedRows = filteredRows.map((row) => {
        const matchedProduct = products.find(
          (p) => String(p.lv002) === String(row.lv002)
        );
        return {
          ...row,
          lv002_id: matchedProduct ? matchedProduct.lv001 : row.lv002,
          lv007: row.lv007
            ? dayjs(row.lv007, ["YYYY-MM-DD", "DD/MM/YYYY"])
            : null,
          lv003: row.lv003 != null ? Number(row.lv003) : 0,
          lv004: row.lv004 != null ? Number(row.lv004) : 0,
          lv006: row.lv006 != null ? Number(row.lv006) : 0,
        };
      });

      setOriginalDetails(mappedRows);
      form.setFieldsValue({
        ...normalizeRecord(record),
        details: mappedRows,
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
      details.forEach((item) => {
        const qty = Number(item?.lv004 || 0);
        const price = Number(item?.lv006 || 0);
        calculatedTotal += qty * price;
      });

      const valuesToSave = {
        ...values,
        lv020: calculatedTotal,
        lv027: calculatedTotal,
      };

      const payload = serializeValues(valuesToSave);
      if (editingRecord) payload[ROW_KEY] = editingRecord[ROW_KEY];
      const action = editingRecord
        ? "updateWebsiteRecord"
        : "createWebsiteRecord";

      const result = await lv_LoadDataAPI(TABLE_NAME, action, payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || "Thao tác không thành công");
      }

      const orderId = editingRecord ? editingRecord[ROW_KEY] : values.lv001;

      const formDetails = values.details || [];
      const normalizedFormDetails = formDetails
        .filter((item) => item.lv002_id)
        .map((item) => {
          const product = products.find(
            (p) => String(p.lv001) === String(item.lv002_id)
          );
          return {
            lv001: item.lv001,
            lv002: product ? product.lv002 : item.lv002_id,
            lv003: Number(item.lv003 || 0),
            lv004: Number(item.lv004 || 1),
            lv005: values.lv003 || "",
            lv006: Number(item.lv006 || 0),
            lv007: item.lv007
              ? dayjs(item.lv007).format("YYYY-MM-DD")
              : dayjs().format("YYYY-MM-DD"),
            lv008: item.lv008 || "",
            lv009: orderId,
          };
        });

      if (editingRecord) {
        const originalIds = originalDetails
          .map((d) => d.lv001)
          .filter(Boolean);
        const currentIds = normalizedFormDetails
          .map((d) => d.lv001)
          .filter(Boolean);
        const deletedIds = originalIds.filter((id) => !currentIds.includes(id));

        if (deletedIds.length > 0) {
          const delRes = await lv_LoadDataAPI(
            "wb_lv0017",
            "deleteWebsiteRecord",
            { ids: deletedIds }
          );
          if (delRes !== true && delRes?.success !== true) {
            throw new Error(
              delRes?.message || "Không thể xóa chi tiết sản phẩm cũ"
            );
          }
        }

        for (const item of normalizedFormDetails) {
          if (item.lv001) {
            const updateRes = await lv_LoadDataAPI(
              "wb_lv0017",
              "updateWebsiteRecord",
              item
            );
            if (updateRes !== true && updateRes?.success !== true) {
              throw new Error(
                updateRes?.message ||
                  `Không thể cập nhật sản phẩm ${item.lv002}`
              );
            }
          } else {
            const createRes = await lv_LoadDataAPI(
              "wb_lv0017",
              "createWebsiteRecord",
              item
            );
            if (createRes !== true && createRes?.success !== true) {
              throw new Error(
                createRes?.message || `Không thể thêm sản phẩm ${item.lv002}`
              );
            }
          }
        }
      }

      message.success("Cập nhật đơn hàng thành công");
      closeDrawer();
      onRefresh?.();
    } catch (error) {
      message.error(error.message || "Không thể lưu dữ liệu");
    } finally {
      setSaving(false);
    }
  };

  const saveRecord = async (values) => {
    if (
      editingRecord &&
      editingRecord.lv018 != null &&
      Number(editingRecord.lv018) > 0
    ) {
      const statusName = editingRecord.lv018_name || editingRecord.lv018;
      Modal.confirm({
        title: "Đơn hàng đang bị khóa",
        content: `Đơn hàng đang bị khóa với trạng thái: "${statusName}". Bạn có muốn đưa trạng thái về Hủy để cập nhật không?`,
        okText: "Đồng ý",
        cancelText: "Hủy bỏ",
        onOk: async () => {
          const updatedValues = { ...values, lv018: "0" };
          await proceedSaveRecord(updatedValues);
        },
      });
      return;
    }

    await proceedSaveRecord(values);
  };

  const handleLockUnlockChange = (item) => {
    const record = item.rawRecord || item;
    const isLocked = Number(record.lv018) > 0;
    const nextLocked = !isLocked;

    const title = nextLocked ? "Khóa đơn hàng" : "Mở khóa đơn hàng";
    const content = nextLocked
      ? `Đơn hàng ${item.code} sẽ khóa và không thể chỉnh sửa.`
      : `Nếu mở khóa đơn hàng ${item.code}, trạng thái thanh toán sẽ bị hủy.`;

    Modal.confirm({
      title,
      content,
      okText: "Xác nhận",
      cancelText: "Hủy",
      onOk: async () => {
        try {
          const newValue = nextLocked ? "1" : "0";
          const result = await lv_LoadDataAPI(
            TABLE_NAME,
            "updateWebsiteRecord",
            {
              lv001: record.lv001 || item.code,
              lv018: newValue,
            }
          );
          if (result !== true && result?.success !== true) {
            throw new Error(
              result?.message || "Không thể cập nhật trạng thái khóa/mở"
            );
          }
          if (!nextLocked) {
            message.warning(
              "Đơn hàng đã mở khóa. Trạng thái thanh toán đã được chuyển thành Hủy."
            );
          } else {
            message.success("Khóa đơn hàng thành công");
          }
          onRefresh?.();
        } catch (error) {
          console.error("Lỗi khi cập nhật khóa/mở đơn hàng:", error);
          message.error(error.message || "Không thể cập nhật trạng thái");
        }
      },
    });
  };

  const showDeleteConfirmModal = (keys, details) => {
    const detailColumns = [
      {
        title: "Tên sản phẩm",
        dataIndex: "lv002_name",
        key: "lv002_name",
        render: (text, record) => text || record.lv002 || "—",
      },
      {
        title: "Đơn giá",
        dataIndex: "lv006",
        key: "lv006",
        align: "right",
        render: (val) =>
          val != null ? `${Number(val).toLocaleString("vi-VN")} đ` : "—",
      },
      {
        title: "Số lượng",
        dataIndex: "lv004",
        key: "lv004",
        align: "center",
        render: (val) =>
          val != null ? Number(val).toLocaleString("vi-VN") : "—",
      },
      {
        title: "Thành tiền",
        dataIndex: "lv003",
        key: "lv003",
        align: "right",
        render: (val) =>
          val != null ? (
            <span style={{ fontWeight: 600, color: "#d32f2f" }}>
              {Number(val).toLocaleString("vi-VN")} đ
            </span>
          ) : (
            "—"
          ),
      },
    ];

    Modal.confirm({
      title: "Đơn hàng đang chứa chi tiết sản phẩm!",
      width: 700,
      content: (
        <div>
          <p
            style={{
              marginBottom: "12px",
              color: "#e53935",
              fontWeight: 500,
            }}
          >
            Cảnh báo: Đơn hàng này có các sản phẩm chi tiết dưới đây. Khi xóa,
            trạng thái thanh toán sẽ bị hủy và toàn bộ chi tiết sản phẩm cũng
            sẽ bị xóa. Bạn có chắc chắn muốn xóa không?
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
      okText: "Xác nhận xóa",
      okButtonProps: { danger: true },
      cancelText: "Hủy bỏ",
      onOk: () => {
        deleteRecord(keys, true);
      },
    });
  };

  const deleteRecord = async (item, confirmDelete = false) => {
    const record = item.rawRecord || item;
    const code = record.lv001 || item.code;
    const isLocked = record.lv018 != null && Number(record.lv018) > 0;

    const executeDelete = async (isConfirmed) => {
      try {
        const result = await lv_LoadDataAPI(
          TABLE_NAME,
          "deleteWebsiteRecord",
          {
            ids: [code],
            confirmDelete: isConfirmed ? 1 : 0,
          }
        );

        if (result?.success === false) {
          if (result?.hasDetails) {
            showDeleteConfirmModal(item, result.details);
            return;
          }
          throw new Error(result?.message || "Không thể xóa dữ liệu");
        }

        if (result === true || result?.success === true) {
          message.success(`Đã xóa đơn hàng ${code} thành công`);
          onRefresh?.();
        } else {
          throw new Error(result?.message || "Không thể xóa dữ liệu");
        }
      } catch (error) {
        message.error(error.message || "Không thể xóa dữ liệu");
      }
    };

    if (!confirmDelete && isLocked) {
      Modal.confirm({
        title: "Xác nhận xóa đơn hàng",
        content: `Đơn hàng ${code} đã có trạng thái thanh toán (đang bị khóa). Khi xóa, trạng thái thanh toán của đơn hàng sẽ bị hủy. Bạn có chắc chắn muốn tiếp tục không?`,
        okText: "Xác nhận",
        cancelText: "Hủy bỏ",
        onOk: () => executeDelete(false),
      });
      return;
    }

    await executeDelete(confirmDelete);
  };

  const handleStatusChange = async (item, newValue) => {
    const record = item.rawRecord || item;
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, "updateWebsiteRecord", {
        lv001: record[ROW_KEY] || item.code,
        lv018: newValue,
      });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || "Thao tác không thành công");
      }
      message.success("Cập nhật trạng thái thành công");
      onRefresh?.();
    } catch (error) {
      console.error("Lỗi khi cập nhật trạng thái:", error);
      message.error(error.message || "Không thể cập nhật trạng thái");
    }
  };

  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "code",
      key: "code",
      width: 110,
      render: (value) => <strong>{value}</strong>,
    },
    {
      title: "Khách hàng",
      dataIndex: "customer",
      key: "customer",
      width: 130,
    },
    {
      title: "Sản phẩm",
      dataIndex: "product",
      key: "product",
      ellipsis: true,
    },
    {
      title: "Tổng tiền",
      dataIndex: "total",
      key: "total",
      width: 130,
      render: (value) => formatCurrency(value),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (value) => {
        const meta = getStatusMeta(value);
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Trạng thái TT",
      dataIndex: "lv018",
      key: "statusSelect",
      width: 170,
      render: (_, record) => {
        const statusVal = record.rawRecord?.lv018 != null ? String(record.rawRecord.lv018) : undefined;
        return (
          <Select
            popupMatchSelectWidth={false}
            value={statusVal}
            style={{ width: "100%" }}
            onChange={(newValue) => handleStatusChange(record, newValue)}
            placeholder="Chọn trạng thái"
            showSearch
            allowClear
            size="small"
            optionFilterProp="children"
            filterOption={(input, option) =>
              (option?.children ?? "").toLowerCase().includes(input.toLowerCase())
            }
          >
            {statusList.map((status) => (
              <Select.Option key={status.lv001} value={String(status.lv001)}>
                {status.lv002}
              </Select.Option>
            ))}
          </Select>
        );
      },
    },
    {
      title: "Thời gian",
      dataIndex: "time",
      key: "time",
      width: 86,
    },
    {
      title: "Thao tác",
      key: "action",
      width: 120,
      render: (_, record) => {
        const isLocked =
          record.rawRecord?.lv018 != null && Number(record.rawRecord.lv018) > 0;
        return (
          <Space size="small">
            <Tooltip title="Xem & Sửa đơn hàng">
              <Button
                size="small"
                type="text"
                icon={<Eye size={16} />}
                onClick={() => openEdit(record)}
                className={styles.tableActionButton}
              />
            </Tooltip>
            <Tooltip title={isLocked ? "Mở khóa đơn hàng" : "Khóa đơn hàng"}>
              <Button
                size="small"
                type="text"
                icon={
                  isLocked ? (
                    <Unlock size={15} style={{ color: "#fa8c16" }} />
                  ) : (
                    <Lock size={15} style={{ color: "#1890ff" }} />
                  )
                }
                onClick={() => handleLockUnlockChange(record)}
              />
            </Tooltip>
            <Popconfirm
              title={`Xóa đơn hàng ${record.code}?`}
              description="Bạn có chắc chắn muốn xóa đơn hàng này không?"
              onConfirm={() => deleteRecord(record)}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Tooltip title="Xóa đơn hàng">
                <Button
                  size="small"
                  type="text"
                  danger
                  icon={<Trash2 size={16} />}
                />
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div className={`${styles.dataCard} ${styles.tableCard}`}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Đơn hàng mới nhất</h3>
          <div className={styles.cardSubtitle}>
            Các đơn hàng thực tế mới nhất từ hệ thống website
          </div>
        </div>
        <Button
          type="link"
          className={styles.linkButton}
          onClick={() => addTab("/quan-ly-don-hang-website")}
        >
          Xem tất cả
        </Button>
      </div>
      <div className={styles.cardBody}>
        {data.length === 0 ? (
          <Empty description="Chưa có đơn hàng để hiển thị" />
        ) : (
          <Table
            columns={columns}
            dataSource={data}
            rowKey="code"
            size="middle"
            pagination={false}
            scroll={{ x: 900 }}
            onRow={(record) => ({
              onDoubleClick: () => openEdit(record),
            })}
          />
        )}
      </div>

      <Drawer
        title={
          <DrawerHeaderTitle
            title={
              editingRecord
                ? "Cập nhật thông tin đơn hàng"
                : "Tạo mới đơn hàng"
            }
            onBack={() => {
              setIsDrawerExpanded(false);
              closeDrawer();
            }}
            isExpanded={isDrawerExpanded}
            onToggleExpand={() => setIsDrawerExpanded((current) => !current)}
            styles={drawerStyles}
          />
        }
        open={drawerOpen}
        onClose={() => {
          setIsDrawerExpanded(false);
          closeDrawer();
        }}
        width={
          isDrawerExpanded ? "calc(100vw - var(--sidebar-width, 270px))" : 1000
        }
        placement="right"
        className={`${drawerStyles.khoDrawer} ${
          isDrawerExpanded ? drawerStyles.fullContentDrawer : ""
        }`}
        footer={
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
            }}
          >
            <Button size="large" onClick={closeDrawer}>
              Hủy
            </Button>
            <Button
              type="primary"
              size="large"
              loading={saving}
              onClick={() => form.submit()}
            >
              {editingRecord ? "Cập nhật" : "Đồng ý"}
            </Button>
          </div>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveRecord}
          className={drawerStyles.customForm}
        >
          <Tabs
            defaultActiveKey="1"
            type="card"
            items={[
              {
                key: "1",
                label: "1. Thông tin chung & Sản phẩm",
                children: (
                  <div style={{ padding: "8px 0" }}>
                    <Card bordered className={drawerStyles.cardShadow}>
                      <Divider
                        orientation="center"
                        className={drawerStyles.dividerSolid}
                      >
                        THÔNG TIN CHUNG ĐƠN HÀNG
                      </Divider>
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv001"
                            label="Mã đơn hàng"
                            rules={[
                              {
                                required: true,
                                message: "Vui lòng nhập mã đơn hàng",
                              },
                            ]}
                          >
                            <Input
                              placeholder="Nhập mã đơn hàng..."
                              disabled={!!editingRecord}
                            />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv002"
                            label="Ngày lập đơn"
                            rules={[
                              {
                                required: true,
                                message: "Vui lòng nhập ngày lập đơn",
                              },
                            ]}
                          >
                            <DatePicker
                              style={{ width: "100%" }}
                              format="DD/MM/YYYY"
                            />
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
                          <Form.Item name="lv019" label="Mã hóa đơn">
                            <Input placeholder="Nhập mã hóa đơn..." />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item name="lv018" label="Trạng thái đơn hàng">
                            <Select
                              placeholder="Chọn trạng thái..."
                              showSearch
                              allowClear
                              optionFilterProp="children"
                              filterOption={(input, option) =>
                                (option?.children ?? "")
                                  .toLowerCase()
                                  .includes(input.toLowerCase())
                              }
                            >
                              {statusList.map((status) => (
                                <Select.Option
                                  key={status.lv001}
                                  value={status.lv001}
                                >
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
                            <Input
                              disabled
                              placeholder="Tự sinh bởi hệ thống..."
                            />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Divider
                        orientation="center"
                        className={drawerStyles.dividerSolid}
                      >
                        DANH SÁCH SẢN PHẨM CHI TIẾT
                      </Divider>
                      <Form.List name="details">
                        {(fields, { add, remove }) => (
                          <div
                            className="order-details-wrapper"
                            style={{
                              border: "1px solid #d9d9d9",
                              borderRadius: "8px",
                              padding: "16px",
                              background: "#fafafa",
                            }}
                          >
                            <div
                              className="order-detail-header"
                              style={{
                                marginBottom: "12px",
                                paddingBottom: "8px",
                                borderBottom: "1px solid #f0f0f0",
                              }}
                            >
                              <Row gutter={12}>
                                <Col span={8}>
                                  <Typography.Text strong>
                                    Sản phẩm
                                  </Typography.Text>
                                </Col>
                                <Col span={3}>
                                  <Typography.Text strong>
                                    Số lượng
                                  </Typography.Text>
                                </Col>
                                <Col span={4}>
                                  <Typography.Text strong>
                                    Đơn giá
                                  </Typography.Text>
                                </Col>
                                <Col span={4}>
                                  <Typography.Text strong>
                                    Thành tiền
                                  </Typography.Text>
                                </Col>
                                <Col span={4}>
                                  <Typography.Text strong>
                                    Mã hàng kho
                                  </Typography.Text>
                                </Col>
                                <Col span={1}></Col>
                              </Row>
                            </div>
                            <div
                              className="order-fields-list"
                              style={{
                                maxHeight: "350px",
                                overflowY: "auto",
                                overflowX: "hidden",
                              }}
                            >
                              {fields.map((field, index) => (
                                <div
                                  key={field.key}
                                  className="order-detail-row"
                                  style={{ marginBottom: "12px" }}
                                >
                                  <Row gutter={12} align="middle">
                                    <Col span={8}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv002_id"]}
                                        rules={[
                                          {
                                            required: true,
                                            message: "Chọn sản phẩm",
                                          },
                                        ]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <SelectLoaiSanPham
                                          placeholder="Chọn sản phẩm..."
                                          onChange={(val, option) =>
                                            handleSelectProduct(
                                              field.name,
                                              val,
                                              option
                                            )
                                          }
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={3}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv004"]}
                                        rules={[
                                          { required: true, message: "SL" },
                                        ]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <InputNumber
                                          min={1}
                                          style={{ width: "100%" }}
                                          placeholder="SL"
                                          onChange={() =>
                                            handleQuantityOrPriceChange(
                                              field.name
                                            )
                                          }
                                        />
                                      </Form.Item>
                                    </Col>
                                    <Col span={4}>
                                      <Form.Item
                                        {...field}
                                        name={[field.name, "lv006"]}
                                        rules={[
                                          { required: true, message: "Giá" },
                                        ]}
                                        style={{ marginBottom: 0 }}
                                      >
                                        <InputNumber
                                          min={0}
                                          style={{ width: "100%" }}
                                          placeholder="Giá"
                                          formatter={(value) =>
                                            value
                                              ? `${value}`.replace(
                                                  /\B(?=(\d{3})+(?!\d))/g,
                                                  ","
                                                )
                                              : ""
                                          }
                                          parser={(value) =>
                                            value.replace(/,/g, "")
                                          }
                                          onChange={() =>
                                            handleQuantityOrPriceChange(
                                              field.name
                                            )
                                          }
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
                                          style={{
                                            width: "100%",
                                            backgroundColor: "#f5f5f5",
                                            color: "#d32f2f",
                                            fontWeight: "600",
                                          }}
                                          placeholder="Thành tiền"
                                          formatter={(value) =>
                                            value
                                              ? `${value}`.replace(
                                                  /\B(?=(\d{3})+(?!\d))/g,
                                                  ","
                                                )
                                              : ""
                                          }
                                          parser={(value) =>
                                            value.replace(/,/g, "")
                                          }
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
                                    <Col
                                      span={1}
                                      style={{ textAlign: "center" }}
                                    >
                                      {fields.length > 1 && (
                                        <Button
                                          type="text"
                                          danger
                                          icon={<Trash2 size={16} />}
                                          onClick={() => {
                                            remove(field.name);
                                            setTimeout(
                                              recalculateOrderTotals,
                                              0
                                            );
                                          }}
                                          style={{ padding: 0 }}
                                        />
                                      )}
                                    </Col>
                                  </Row>
                                </div>
                              ))}
                            </div>
                            <div
                              className="order-actions"
                              style={{ marginTop: "12px" }}
                            >
                              <Button
                                type="dashed"
                                block
                                onClick={() =>
                                  add({
                                    lv004: 1,
                                    lv006: 0,
                                    lv003: 0,
                                    lv007: dayjs(),
                                  })
                                }
                                icon={<Plus size={16} />}
                              >
                                Thêm sản phẩm
                              </Button>
                            </div>
                          </div>
                        )}
                      </Form.List>

                      <Divider style={{ margin: "16px 0" }} />
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv020"
                            label="Tổng số tiền đơn hàng"
                          >
                            <InputNumber
                              disabled
                              style={{
                                width: "100%",
                                backgroundColor: "#f0f5ff",
                                border: "1px solid #adc6ff",
                                color: "#1d39c4",
                                fontWeight: "bold",
                                fontSize: "15px",
                              }}
                              min={0}
                              formatter={(value) =>
                                value
                                  ? `${value}`.replace(
                                      /\B(?=(\d{3})+(?!\d))/g,
                                      ","
                                    )
                                  : "0"
                              }
                              parser={(value) =>
                                value.replace(/\$\s?|(,*)/g, "")
                              }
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
                                width: "100%",
                                backgroundColor: "#fff0f6",
                                border: "1px solid #ffadd2",
                                color: "#c41d7f",
                                fontWeight: "bold",
                                fontSize: "15px",
                              }}
                              min={0}
                              formatter={(value) =>
                                value
                                  ? `${value}`.replace(
                                      /\B(?=(\d{3})+(?!\d))/g,
                                      ","
                                    )
                                  : "0"
                              }
                              parser={(value) =>
                                value.replace(/\$\s?|(,*)/g, "")
                              }
                              placeholder="0"
                            />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Card>
                  </div>
                ),
              },
              {
                key: "2",
                label: "2. Khách hàng & Thanh toán",
                children: (
                  <div style={{ padding: "8px 0" }}>
                    <Card bordered className={drawerStyles.cardShadow}>
                      <Divider
                        orientation="center"
                        className={drawerStyles.dividerSolid}
                      >
                        THÔNG TIN KHÁCH HÀNG & GIAO NHẬN
                      </Divider>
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
                            <Input.TextArea
                              rows={2}
                              placeholder="Nhập địa chỉ giao nhận chính..."
                            />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item
                            name="lv008"
                            label="Địa chỉ giao hàng phụ (2)"
                          >
                            <Input.TextArea
                              rows={2}
                              placeholder="Nhập địa chỉ giao nhận phụ..."
                            />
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
                          <Form.Item
                            name="lv017"
                            label="Thông tin ghi chú giao hàng"
                          >
                            <Input.TextArea
                              rows={3}
                              placeholder="Ghi chú thêm về đơn hàng hoặc giao nhận..."
                            />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Divider
                        orientation="center"
                        className={drawerStyles.dividerSolid}
                      >
                        THÀNH TIỀN & PHƯƠNG THỨC THANH TOÁN
                      </Divider>
                      <Row gutter={24}>
                        <Col span={12}>
                          <Form.Item
                            name="lv028"
                            label="Số tiền thực nhận (đã trừ phí)"
                          >
                            <InputNumber
                              style={{ width: "100%" }}
                              min={0}
                              formatter={(value) =>
                                `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                              }
                              parser={(value) =>
                                value.replace(/\$\s?|(,*)/g, "")
                              }
                              placeholder="Số tiền thực nhận..."
                            />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item
                            name="lv029"
                            label="Phí dịch vụ giao dịch"
                          >
                            <InputNumber
                              style={{ width: "100%" }}
                              min={0}
                              formatter={(value) =>
                                `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                              }
                              parser={(value) =>
                                value.replace(/\$\s?|(,*)/g, "")
                              }
                              placeholder="Phí dịch vụ..."
                            />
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
                            <DatePicker
                              style={{ width: "100%" }}
                              format="DD/MM/YYYY"
                            />
                          </Form.Item>
                        </Col>
                        <Col span={24}>
                          <Form.Item
                            name="lv026"
                            label="Nội dung/Dữ liệu phản hồi từ cổng thanh toán"
                          >
                            <Input.TextArea
                              rows={3}
                              placeholder="Phản hồi hệ thống..."
                            />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Card>
                  </div>
                ),
              },
            ]}
          />
        </Form>
      </Drawer>
    </div>
  );
};

export default OrdersTable;
