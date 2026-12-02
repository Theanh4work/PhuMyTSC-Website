import React, { useState, useMemo } from "react";
import {
  Avatar,
  Button,
  Card,
  Col,
  Divider,
  Drawer,
  Empty,
  Form,
  Input,
  message,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  Eye,
  MessageSquareReply,
  Plus,
  Search,
  Trash2,
  Edit,
  Filter,
} from "lucide-react";
import { useTabs } from "../../../contexts/TabContext";
import { lv_LoadDataAPI } from "../../../services/apiServices";
import SelectSanPhamWebsite from "../../../components/DropDown/SelectSanPhamWebsite";
import DrawerHeaderTitle from "../../../components/common/DrawerHeaderTitle";
import { getStatusMeta } from "../dashboardData";
import styles from "../DashboardNew.module.css";
import drawerStyles from "../../QuanLyWebsite/QuanLyNoiDung/QLWeb.module.css";

const { Text } = Typography;
const TABLE_NAME = "wb_lv0099";

const ConsultationList = ({ data = [], onRefresh }) => {
  const { addTab } = useTabs();

  // Filter States
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState("all");

  // Edit/View Drawer States
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Direct Reply Modal States
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyItem, setReplyItem] = useState(null);
  const [savingReply, setSavingReply] = useState(false);
  const [replyForm] = Form.useForm();

  // Extract unique products list for product filter
  const productOptions = useMemo(() => {
    const map = new Map();
    data.forEach((item) => {
      const prodId = item.lv003 || item.rawRecord?.lv003;
      const prodName = item.productName || item.lv003_name || prodId;
      if (prodId && prodName) {
        map.set(String(prodId), prodName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({
      value: id,
      label: name,
    }));
  }, [data]);

  // Filtered Data
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      // Search text filter
      if (searchText.trim()) {
        const term = searchText.toLowerCase().trim();
        const matchQ = (item.question || "").toLowerCase().includes(term);
        const matchA = (item.answer || "").toLowerCase().includes(term);
        const matchP = (item.productName || "").toLowerCase().includes(term);
        const matchCode = String(item.code || "").toLowerCase().includes(term);
        const matchAutoId = String(item.lv001 || item.id || "").toLowerCase().includes(term);

        if (!matchQ && !matchA && !matchP && !matchCode && !matchAutoId) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === "new" && item.status !== "new") return false;
      if (statusFilter === "resolved" && item.status !== "resolved") return false;

      // Product filter
      if (selectedProduct && selectedProduct !== "all") {
        const itemProdId = String(item.lv003 || item.rawRecord?.lv003 || "");
        if (itemProdId !== selectedProduct) return false;
      }

      return true;
    });
  }, [data, searchText, statusFilter, selectedProduct]);

  // Handle Edit/View Drawer
  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRecord(null);
    form.resetFields();
  };

  const openCreate = () => {
    setEditingRecord(null);
    form.resetFields();
    setDrawerOpen(true);
  };

  const openEdit = (item) => {
    const raw = item.rawRecord || item;
    const record = {
      lv001: item.lv001 || item.id,
      lv002: raw.lv002 || item.code,
      lv003: raw.lv003 || item.lv003,
      lv004: raw.lv004 || item.question,
      lv005: raw.lv005 || item.answer,
    };
    setEditingRecord(record);
    form.setFieldsValue(record);
    setDrawerOpen(true);
  };

  const saveRecord = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values };
      if (editingRecord) payload.lv001 = editingRecord.lv001;
      const action = editingRecord ? "updateWebsiteRecord" : "createWebsiteRecord";
      const result = await lv_LoadDataAPI(TABLE_NAME, action, payload);

      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || "Thao tác không thành công");
      }

      message.success(editingRecord ? "Cập nhật thành công" : "Thêm mới thành công");
      closeDrawer();
      onRefresh?.();
    } catch (error) {
      message.error(error.message || "Không thể lưu dữ liệu");
    } finally {
      setSaving(false);
    }
  };

  // Handle Delete Record
  const handleDelete = async (item) => {
    const autoId = item.lv001 || item.id || item.rawRecord?.lv001;
    try {
      const result = await lv_LoadDataAPI(TABLE_NAME, "deleteWebsiteRecord", {
        ids: [autoId],
      });
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || "Không thể xóa câu hỏi");
      }
      message.success(`Đã xóa câu hỏi ${autoId} thành công`);
      onRefresh?.();
    } catch (error) {
      message.error(error.message || "Không thể xóa câu hỏi");
    }
  };

  // Handle Direct Reply Modal
  const openReplyModal = (item) => {
    setReplyItem(item);
    replyForm.setFieldsValue({
      answer: item.answer || "",
    });
    setReplyModalOpen(true);
  };

  const closeReplyModal = () => {
    setReplyModalOpen(false);
    setReplyItem(null);
    replyForm.resetFields();
  };

  const submitReply = async (values) => {
    if (!replyItem) return;
    setSavingReply(true);
    try {
      const raw = replyItem.rawRecord || replyItem;
      const payload = {
        lv001: replyItem.lv001 || replyItem.id,
        lv002: raw.lv002 || replyItem.code,
        lv003: raw.lv003 || replyItem.lv003,
        lv004: raw.lv004 || replyItem.question,
        lv005: values.answer,
      };

      const result = await lv_LoadDataAPI(TABLE_NAME, "updateWebsiteRecord", payload);
      if (result !== true && result?.success !== true) {
        throw new Error(result?.message || "Không thể gửi phản hồi");
      }

      message.success("Đã phản hồi câu hỏi thành công");
      closeReplyModal();
      onRefresh?.();
    } catch (error) {
      message.error(error.message || "Không thể gửi phản hồi");
    } finally {
      setSavingReply(false);
    }
  };

  return (
    <div className={styles.dataCard}>
      {/* Header with Title and "Xem tất cả" link */}
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Câu hỏi sản phẩm</h3>
          <div className={styles.cardSubtitle}>
            Danh sách câu hỏi thực tế đang có trong hệ thống ({filteredData.length}/{data.length})
          </div>
        </div>
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<Plus size={13} />}
            onClick={openCreate}
          >
            Thêm mới
          </Button>
          <Button
            type="link"
            className={styles.linkButton}
            onClick={() => addTab("/quan-ly-hoi-dap")}
          >
            Xem tất cả
          </Button>
        </Space>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          padding: "10px 18px",
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
          alignItems: "center",
          borderBottom: "1px solid #eef4fb",
          backgroundColor: "#fafcff",
        }}
      >
        <Input
          size="small"
          placeholder="Tìm câu hỏi, câu trả lời..."
          prefix={<Search size={14} style={{ color: "#8c8c8c" }} />}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          allowClear
          style={{ width: 180 }}
        />

        <Select
          size="small"
          value={statusFilter}
          onChange={setStatusFilter}
          popupMatchSelectWidth={false}
          style={{ width: 130 }}
        >
          <Select.Option value="all">Tất cả trạng thái</Select.Option>
          <Select.Option value="new">Chưa phản hồi</Select.Option>
          <Select.Option value="resolved">Đã phản hồi</Select.Option>
        </Select>

        <Select
          size="small"
          value={selectedProduct}
          onChange={setSelectedProduct}
          popupMatchSelectWidth={false}
          style={{ minWidth: 160, maxWidth: 220 }}
          showSearch
          optionFilterProp="children"
        >
          <Select.Option value="all">Tất cả sản phẩm</Select.Option>
          {productOptions.map((opt) => (
            <Select.Option key={opt.value} value={opt.value}>
              {opt.label}
            </Select.Option>
          ))}
        </Select>
      </div>

      {/* Content Body */}
      <div className={styles.cardBody}>
        {filteredData.length === 0 ? (
          <Empty description="Chưa có câu hỏi phù hợp" />
        ) : (
          <div className={styles.qnaFeed}>
            {filteredData.map((item) => {
              const meta = getStatusMeta(item.status);
              const autoCode = item.lv001 || item.id || "?";

              return (
                <div key={item.id} className={styles.qnaItem}>
                  {/* Top Header Row */}
                  <div className={styles.qnaHeader}>
                    <div className={styles.qnaProductInfo}>
                      {/* Avatar displays auto code lv001 */}
                      <Avatar
                        className={styles.qnaAvatar}
                        title={`Mã tự động lv001: ${autoCode}`}
                      >
                        {autoCode}
                      </Avatar>
                      <div className={styles.qnaProductMeta}>
                        <div className={styles.qnaProductName} title={item.productName}>
                          {item.productName}
                        </div>
                        <div className={styles.qnaCode}>Mã Q&A: {item.code}</div>
                      </div>
                    </div>
                    <div className={styles.qnaStatus}>
                      <Tag color={meta.color} className={styles.qnaTag}>
                        {meta.label}
                      </Tag>
                    </div>
                  </div>

                  {/* Question Box */}
                  <div className={styles.qnaQuestionBox}>
                    <span className={styles.qnaLabelQuestion}>Hỏi</span>
                    <p className={styles.qnaQuestionText}>{item.question}</p>
                  </div>

                  {/* Answer Box */}
                  {item.answer ? (
                    <div className={styles.qnaAnswerBox}>
                      <span className={styles.qnaLabelAnswer}>Đáp</span>
                      <p className={styles.qnaAnswerText}>{item.answer}</p>
                    </div>
                  ) : (
                    <div className={`${styles.qnaAnswerBox} ${styles.qnaPending}`}>
                      <span className={styles.qnaLabelAnswerPending}>Đáp</span>
                      <p className={styles.qnaAnswerTextPending}>Chờ cập nhật trả lời...</p>
                    </div>
                  )}

                  {/* Actions footer */}
                  <div className={styles.qnaFooter}>
                    <div className={styles.qnaActions}>
                      <Tooltip title="Phản hồi trực tiếp câu hỏi này">
                        <Button
                          type="text"
                          icon={<MessageSquareReply size={15} />}
                          className={`${styles.qnaActionBtn} ${styles.qnaActionBtnSuccess}`}
                          onClick={() => openReplyModal(item)}
                        >
                          Phản hồi
                        </Button>
                      </Tooltip>
                      <Tooltip title="Chỉnh sửa chi tiết">
                        <Button
                          type="text"
                          icon={<Edit size={15} />}
                          className={styles.qnaActionBtn}
                          onClick={() => openEdit(item)}
                        >
                          Sửa
                        </Button>
                      </Tooltip>
                      <Popconfirm
                        title="Xóa câu hỏi sản phẩm?"
                        description={`Bạn có chắc muốn xóa câu hỏi mã ${autoCode}?`}
                        onConfirm={() => handleDelete(item)}
                        okText="Xóa"
                        cancelText="Hủy"
                      >
                        <Tooltip title="Xóa câu hỏi">
                          <Button
                            type="text"
                            danger
                            icon={<Trash2 size={15} />}
                            className={styles.qnaActionBtn}
                          >
                            Xóa
                          </Button>
                        </Tooltip>
                      </Popconfirm>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Direct Reply Modal */}
      <Modal
        title={`Phản hồi câu hỏi sản phẩm (Mã: ${replyItem?.lv001 || replyItem?.id || ""})`}
        open={replyModalOpen}
        onCancel={closeReplyModal}
        onOk={() => replyForm.submit()}
        confirmLoading={savingReply}
        okText="Gửi phản hồi"
        cancelText="Hủy bỏ"
        destroyOnClose
      >
        {replyItem && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", paddingTop: "8px" }}>
            <div style={{ backgroundColor: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>
                Sản phẩm: {replyItem.productName}
              </div>
              <div style={{ fontSize: "13px", color: "#0f172a" }}>
                <span style={{ fontWeight: 700, color: "#ea580c", marginRight: "6px" }}>Câu hỏi:</span>
                {replyItem.question}
              </div>
            </div>

            <Form form={replyForm} layout="vertical" onFinish={submitReply}>
              <Form.Item
                name="answer"
                label="Nội dung phản hồi (Câu trả lời)"
                rules={[{ required: true, message: "Vui lòng nhập câu trả lời" }]}
              >
                <Input.TextArea rows={4} placeholder="Nhập câu trả lời chi tiết cho khách hàng..." />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>

      {/* Edit / Create Drawer (Inherited from QuanLyHoiDap.jsx) */}
      <Drawer
        title={
          <DrawerHeaderTitle
            title={editingRecord ? "Cập nhật hỏi đáp" : "Thêm mới hỏi đáp"}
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
        width={isDrawerExpanded ? "calc(100vw - var(--sidebar-width, 270px))" : 720}
        placement="right"
        className={`${drawerStyles.khoDrawer} ${isDrawerExpanded ? drawerStyles.fullContentDrawer : ""}`}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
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
        <Form form={form} layout="vertical" onFinish={saveRecord} className={drawerStyles.customForm}>
          <Card bordered className={drawerStyles.cardShadow}>
            <Divider orientation="center" className={drawerStyles.dividerSolid}>
              THÔNG TIN CÂU HỎI SẢN PHẨM
            </Divider>
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item name="lv002" label="Mã câu hỏi">
                  <Input placeholder="Nhập Mã câu hỏi (ví dụ: QA_PD_PC)..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="lv003" label="Sản phẩm liên kết">
                  <SelectSanPhamWebsite placeholder="Chọn sản phẩm liên kết..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item
                  name="lv004"
                  label="Câu hỏi"
                  rules={[{ required: true, message: "Vui lòng nhập câu hỏi" }]}
                >
                  <Input.TextArea rows={3} placeholder="Nhập nội dung câu hỏi..." />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="lv005" label="Câu trả lời (Phản hồi)">
                  <Input.TextArea rows={4} placeholder="Nhập nội dung trả lời chi tiết..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </Drawer>
    </div>
  );
};

export default ConsultationList;
