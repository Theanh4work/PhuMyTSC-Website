import React from "react";
import { Button, Empty, Table, Tag } from "antd";
import { useTabs } from "../../../contexts/TabContext";
import { getStatusMeta } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const NewVisitors = ({ data = [] }) => {
  const { addTab } = useTabs();

  const columns = [
    { title: "Mã tin", dataIndex: "code", key: "code", width: 110 },
    {
      title: "Danh mục",
      dataIndex: "category",
      key: "category",
      render: (value) => <span className={styles.visitorCell}>{value}</span>,
    },
    {
      title: "Tiêu đề",
      dataIndex: "title",
      key: "title",
      render: (value) => <span className={styles.visitorCell}>{value}</span>,
    },
    { title: "Ngày đăng", dataIndex: "publishedAt", key: "publishedAt", width: 120 },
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
  ];

  return (
    <div className={`${styles.dataCard} ${styles.tableCard}`}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Tin tức mới nhất</h3>
          <div className={styles.cardSubtitle}>Danh sách tin/bài thực tế mới nhất trong hệ thống</div>
        </div>
        <Button
          type="link"
          className={styles.linkButton}
          onClick={() => addTab("/quan-ly-tin-tuc")}
        >
          Xem tất cả
        </Button>
      </div>
      <div className={styles.cardBody}>
        {data.length === 0 ? (
          <Empty description="Chưa có tin tức để hiển thị" />
        ) : (
          <Table
            columns={columns}
            dataSource={data}
            rowKey="id"
            size="middle"
            pagination={false}
            scroll={{ x: 760 }}
          />
        )}
      </div>
    </div>
  );
};

export default NewVisitors;
