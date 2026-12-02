import React, { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "antd";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_FILTERS, formatCompactNumber } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const TrafficChart = ({ series = [], overview = {} }) => {
  const [activeFilter, setActiveFilter] = useState("30d");
  const current = overview[activeFilter] || overview.today || {};
  const title = current.title || "Lượng truy cập";
  const subtitle = current.subtitle || "Tổng lượt truy cập hôm nay";
  const primaryLabel = current.primaryLabel || "Khách mới";
  const secondaryLabel = current.secondaryLabel || "Khách quay lại";

  return (
    <div className={`${styles.dataCard} ${styles.analyticsCard}`}>
      <div className={styles.analyticsHeader}>
        <div>
          <h3 className={styles.analyticsTitle}>
            {title}
            <Info size={16} className={styles.infoIcon} />
          </h3>
          <div className={styles.analyticsSubtitle}>{subtitle}</div>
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
        <div className={styles.metricDelta}>
          {Number(current.delta || 0) >= 0 ? "+" : ""}
          {Number(current.delta || 0).toFixed(1)}%{" "}
          <span>so với kỳ trước ({formatCompactNumber(current.previous)})</span>
        </div>

        <div className={styles.chartWrapLarge}>
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <LineChart data={series}>
              <CartesianGrid stroke="#edf2f7" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#7b8794" }} />
              <YAxis tick={{ fontSize: 12, fill: "#7b8794" }} />
              <Tooltip formatter={(value) => [formatCompactNumber(value), title]} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: "#64748b" }} />
              <Line
                type="monotone"
                dataKey="newVisitors"
                name={primaryLabel}
                stroke="#3b82f6"
                strokeWidth={3}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="returningVisitors"
                name={secondaryLabel}
                stroke="#22c55e"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default TrafficChart;
