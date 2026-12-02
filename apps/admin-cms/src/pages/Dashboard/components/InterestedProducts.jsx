import React from "react";
import { Button, Table } from "antd";
import { useTabs } from "../../../contexts/TabContext";
import styles from "../DashboardNew.module.css";

const InterestedProducts = ({ data = [] }) => {
  const { addTab } = useTabs();

  const columns = [
    {
      title: "Sản phẩm",
      dataIndex: "name",
      key: "name",
      render: (_, record) => (
        <div className={styles.productIdentity}>
          <div className={styles.productAvatar}>{record.image}</div>
          <div>
            <div className={styles.personName}>{record.name}</div>
            <div className={styles.productMeta}>{record.code}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Tổng lượt xem",
      dataIndex: "viewsToday",
      key: "viewsToday",
      width: 150,
      render: (value) => value.toLocaleString("vi-VN"),
    },
    {
      title: "Tồn kho",
      dataIndex: "stock",
      key: "stock",
      width: 120,
      render: (value) => value.toLocaleString("vi-VN"),
    },
    {
      title: "Câu hỏi",
      dataIndex: "quotes",
      key: "quotes",
      width: 140,
    },
  ];

  return (
    <div className={`${styles.dataCard} ${styles.tableCard}`}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Sản phẩm được quan tâm</h3>
          <div className={styles.cardSubtitle}>Sắp xếp theo lượt xem thật và số câu hỏi phát sinh</div>
        </div>
        <Button
          type="link"
          className={styles.linkButton}
          onClick={() => addTab("/quan-ly-san-pham-website")}
        >
          Xem tất cả
        </Button>
      </div>
      <div className={styles.cardBody}>
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          size="middle"
          pagination={false}
          scroll={{ x: 680 }}
        />
      </div>
    </div>
  );
};

export default InterestedProducts;
