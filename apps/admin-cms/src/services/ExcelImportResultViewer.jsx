import React from "react";
import { Alert, Button, Drawer, Segmented, Space, Statistic, Table, Tag } from "antd";
import { DownloadOutlined } from "@ant-design/icons";

const toText = (value) => Array.isArray(value) ? value.join("; ") : (value == null ? "" : String(value));
const getMainName = (row = {}, schema) => {
  for (const field of ["lv005", "lv002", schema?.primaryKey, "lv001"]) {
    if (row[field] !== undefined && String(row[field]).trim() !== "") return row[field];
  }
  return "";
};
const normalizeRows = (result, schema) => [
  ...(result?.errors || []).map((item, index) => ({ key: `error-${index}`, type: "error", excelRow: item.excel_row || item.row?.__excelRow || "", mainName: getMainName(item.row, schema), detail: toText(item.errors || item.message) })),
  ...(result?.warnings || []).map((item, index) => ({ key: `warning-${index}`, type: "warning", excelRow: item.excel_row || item.row?.__excelRow || "", mainName: getMainName(item.row, schema), detail: toText(item.message || item.warnings) })),
  ...(result?.chunk_errors || []).map((item, index) => ({ key: `chunk-${index}`, type: "error", excelRow: item.chunk_index ? `Batch ${item.chunk_index}` : "", mainName: item.fields ? item.fields.join(", ") : "", detail: toText(item.message || item.error) })),
];
const columns = [
  { title: "Dòng Excel", dataIndex: "excelRow", key: "excelRow", width: 120 },
  { title: "Loại", dataIndex: "type", key: "type", width: 120, render: (value) => value === "error" ? <Tag color="red">Lỗi</Tag> : value === "warning" ? <Tag color="gold">Cảnh báo</Tag> : <Tag color="green">Thành công</Tag> },
  { title: "Dữ liệu chính", dataIndex: "mainName", key: "mainName", width: 220, ellipsis: true },
  { title: "Chi tiết", dataIndex: "detail", key: "detail" },
];

const ExcelImportResultViewer = ({ open, onClose, result, schema, onExportErrors, title = "Kết quả nhập Excel" }) => {
  const [filter, setFilter] = React.useState("all");
  const detailRows = normalizeRows(result, schema);
  const totalProcessed = Number(result?.total_processed || 0);
  const totalSuccess = Number(result?.total_success || 0);
  const totalFailed = Number(result?.total_failed || 0);
  const totalWarning = Number(result?.total_warning || result?.warnings?.length || 0);
  const successRows = totalSuccess > 0 ? [{ key: "success-summary", type: "success", excelRow: "", mainName: `${totalSuccess} dòng sản phẩm`, detail: "Đã nhập thành công." }] : [];
  const allRows = [...successRows, ...detailRows];
  const rows = allRows.filter((row) => filter === "all" || row.type === filter);
  const hasErrors = totalFailed > 0 || (result?.chunk_errors || []).length > 0;
  const displayTitle = title.includes("Kết quả") || title.includes("Káº") ? "Kết quả nhập sản phẩm từ Excel" : title;
  return <Drawer title={displayTitle} open={open} onClose={onClose} width={920} destroyOnClose extra={<Button icon={<DownloadOutlined />} onClick={onExportErrors} disabled={!result || !(result.errors || []).length}>Xuất file lỗi</Button>}>
    <Space size={16} wrap style={{ marginBottom: 16 }}>
      <Statistic title="Đã xử lý" value={totalProcessed} /><Statistic title="Thành công" value={totalSuccess} valueStyle={{ color: "#3f8600" }} /><Statistic title="Lỗi dữ liệu" value={totalFailed} valueStyle={{ color: "#cf1322" }} /><Statistic title="Cảnh báo" value={totalWarning} valueStyle={{ color: "#d48806" }} />
    </Space>
    <Alert type={hasErrors ? "warning" : totalWarning > 0 ? "info" : "success"} showIcon style={{ marginBottom: 16 }} message={hasErrors ? `Đã nhập thành công ${totalSuccess} dòng. Bỏ qua ${totalFailed} dòng do lỗi dữ liệu.` : `Đã nhập thành công ${totalSuccess} dòng.`} description={totalWarning > 0 ? "Một số dòng có cảnh báo, ví dụ thiếu ảnh. Dữ liệu vẫn được nhập nếu không có lỗi nghiêm trọng." : undefined} />
    <Segmented value={filter} onChange={setFilter} style={{ marginBottom: 12 }} options={[{ label: `Tất cả (${allRows.length})`, value: "all" }, { label: `Thành công (${totalSuccess})`, value: "success" }, { label: `Lỗi (${totalFailed + (result?.chunk_errors || []).length})`, value: "error" }, { label: `Cảnh báo (${totalWarning})`, value: "warning" }]} />
    <Table size="small" rowKey="key" columns={columns} dataSource={rows} pagination={{ pageSize: 20, showSizeChanger: true }} scroll={{ x: 900 }} />
  </Drawer>;
};
export default ExcelImportResultViewer;
