import React from "react";
import { Button, Progress } from "antd";
import { formatCompactNumber } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const TopViewedProducts = ({ data = [] }) => {
  const maxValue = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className={styles.dataCard}>
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardTitle}>Top sản phẩm được xem nhiều nhất</h3>
          <div className={styles.cardSubtitle}>Xếp hạng theo lượng truy cập tích lũy</div>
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
                  strokeColor="#3b82f6"
                  trailColor="#eaf2ff"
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

export default TopViewedProducts;
