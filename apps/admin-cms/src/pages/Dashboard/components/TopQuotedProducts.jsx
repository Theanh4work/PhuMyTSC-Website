import React from "react";
import { Button, Progress } from "antd";
import { formatCompactNumber } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const TopQuotedProducts = ({ data = [] }) => {
  const maxValue = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className={styles.dataCard}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Top sản phẩm được yêu cầu báo giá</h3>
          <div className={styles.cardSubtitle}>Nhóm sản phẩm có nhiều yêu cầu tư vấn nhất</div>
        </div>
        <Button type="link" className={styles.linkButton}>
          Xem tất cả
        </Button>
      </div>
      <div className={styles.cardBody}>
        <div className={styles.rankingList}>
          {data.map((item, index) => (
            <div key={item.id} className={styles.rankingRow}>
              <div className={styles.rankingIndex}>{index + 1}</div>
              <div className={styles.rankingMeta}>
                <div className={styles.rankingName}>{item.name}</div>
                <div className={styles.rankingCode}>{item.code}</div>
                <Progress
                  percent={Math.round((item.value / maxValue) * 100)}
                  showInfo={false}
                  strokeColor="#22c55e"
                  trailColor="#e7f9ef"
                  size="small"
                />
              </div>
              <div className={styles.rankingValue}>{formatCompactNumber(item.value)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TopQuotedProducts;
