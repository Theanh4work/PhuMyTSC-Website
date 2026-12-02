import React from "react";
import { Button } from "antd";
import { Info } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_FILTERS, formatCompactNumber, formatCurrency } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const RevenueChart = ({ data = [], overview = {} }) => {
  const [activeFilter, setActiveFilter] = React.useState("30d");
  const current = overview[activeFilter] || overview.today || {};

  return (
    <div className={`${styles.dataCard} ${styles.analyticsCard}`}>
      <div className={styles.analyticsHeader}>
        <div>
          <h3 className={styles.analyticsTitle}>
            Doanh thu
            <Info size={16} className={styles.infoIcon} />
          </h3>
          <div className={styles.analyticsSubtitle}>Tổng doanh thu hôm nay</div>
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
        <div className={styles.metricValue}>{formatCurrency(current.value)}</div>
        <div className={styles.metricDelta}>
          +{Number(current.delta || 0).toFixed(1)}% <span>so với hôm qua ({formatCurrency(current.previous)})</span>
        </div>

        <div className={styles.chartWrapLarge}>
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <LineChart data={data}>
              <CartesianGrid stroke="#edf2f7" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#7b8794" }} />
              <YAxis tick={{ fontSize: 12, fill: "#7b8794" }} />
              <Tooltip formatter={(value) => [`${formatCompactNumber(value)} triệu`, "Doanh thu"]} />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#2563eb"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default RevenueChart;
