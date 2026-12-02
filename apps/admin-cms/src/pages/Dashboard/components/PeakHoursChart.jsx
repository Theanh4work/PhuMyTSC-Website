import React, { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "antd";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_FILTERS, formatCompactNumber } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const PeakHoursChart = ({ series = [], overview = {} }) => {
  const [activeFilter, setActiveFilter] = useState("30d");
  const current = overview[activeFilter] || overview.today || {};
  const highlightHours = new Set((current.topThree || []).map((item) => item.hour));
  const title = current.title || "Khung giờ truy cập";
  const subtitle = current.subtitle || "Thời điểm có nhiều lượt truy cập nhất";
  const topTitle = current.topTitle || "Top 3 khung giờ cao điểm";
  const metricLabel = current.metricLabel || "lượt truy cập";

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
        <div className={styles.analyticsPeakCard}>
          <div className={styles.analyticsPeakTitle}>{topTitle}</div>
          {(current.topThree || []).map((item, index) => (
            <div key={item.hour} className={styles.analyticsPeakRow}>
              <span className={styles.analyticsPeakIndex}>{index + 1}</span>
              <span className={styles.analyticsPeakHour}>{item.hour}</span>
              <span className={styles.analyticsPeakValue}>
                {formatCompactNumber(item.value)} {metricLabel}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.analyticsBody}>
        <div className={styles.metricValue}>{current.titleRange}</div>
        <div className={styles.metricSupport}>
          {formatCompactNumber(current.total)} {metricLabel}
        </div>

        <div className={styles.inlineFilterRow}>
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

        <div className={styles.chartWrapLarge}>
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <BarChart data={series} barCategoryGap={6}>
              <CartesianGrid stroke="#edf2f7" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 12, fill: "#7b8794" }} />
              <YAxis tick={{ fontSize: 12, fill: "#7b8794" }} />
              <Tooltip formatter={(value) => [`${formatCompactNumber(value)} ${metricLabel}`, title]} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {series.map((entry) => (
                  <Cell
                    key={entry.hour}
                    fill={highlightHours.has(entry.fullLabel || entry.hour) || highlightHours.has(entry.hour) ? "#37a1ff" : "#4f8ef7"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default PeakHoursChart;
