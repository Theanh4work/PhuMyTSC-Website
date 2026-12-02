import React from "react";
import { Button } from "antd";
import { Info } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_FILTERS, formatCompactNumber } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const OrdersChart = ({ data = [], overview = {} }) => {
  const [activeFilter, setActiveFilter] = React.useState("30d");
  const current = overview[activeFilter] || overview.today || {};

  return (
    <div className={`${styles.dataCard} ${styles.analyticsCard}`}>
      <div className={styles.analyticsHeader}>
        <div>
          <h3 className={styles.analyticsTitle}>
            Đơn hàng bán được
            <Info size={16} className={styles.infoIcon} />
          </h3>
          <div className={styles.analyticsSubtitle}>Tổng số đơn hôm nay</div>
        </div>
        <div className={styles.analyticsFilters}>
          {CHART_FILTERS.map((item) => (
            <Button
              key={item.key}
              type={item.key === activeFilter ? "primary" : "default"}
              size="small"
              className={styles.analyticsFilterButton}
              onClick={() => setActiveFilter(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <div className={styles.analyticsBody}>
        <div className={styles.metricValue}>{formatCompactNumber(current.total)}</div>
        <div className={styles.orderStatsRow}>
          <div className={styles.orderStatItem}>
            <strong className={styles.orderStatSuccess}>{formatCompactNumber(current.success)}</strong>
            <span>Thành công</span>
          </div>
          <div className={styles.orderStatItem}>
            <strong className={styles.orderStatProcessing}>{formatCompactNumber(current.processing)}</strong>
            <span>Đang xử lý</span>
          </div>
          <div className={styles.orderStatItem}>
            <strong className={styles.orderStatCanceled}>{formatCompactNumber(current.canceled)}</strong>
            <span>Đã hủy</span>
          </div>
        </div>

        <div className={styles.chartWrapLarge}>
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <BarChart data={data} barSize={14}>
              <CartesianGrid stroke="#edf2f7" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#7b8794" }} />
              <YAxis tick={{ fontSize: 12, fill: "#7b8794" }} />
              <Tooltip formatter={(value) => [formatCompactNumber(value), "Đơn hàng"]} />
              <Legend iconType="square" wrapperStyle={{ fontSize: 12, color: "#64748b" }} />
              <Bar dataKey="success" stackId="orders" name="Thành công" fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="processing" stackId="orders" name="Đang xử lý" fill="#f59e0b" />
              <Bar dataKey="canceled" stackId="orders" name="Đã hủy" fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default OrdersChart;
