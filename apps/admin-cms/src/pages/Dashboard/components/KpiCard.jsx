import React from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  Eye,
  FileClock,
  PhoneCall,
  ShoppingCart,
  Users,
} from "lucide-react";
import { formatCompactNumber } from "../dashboardData";
import styles from "../DashboardNew.module.css";

const ICON_MAP = {
  orders: ShoppingCart,
  consultations: PhoneCall,
  visitors: Users,
  views: Eye,
  pending_posts: FileClock,
};

const accentClassMap = {
  blue: styles.accentBlue,
  green: styles.accentGreen,
  purple: styles.accentPurple,
  orange: styles.accentOrange,
  red: styles.accentRed,
};

const KpiCard = ({ item }) => {
  const Icon = ICON_MAP[item.key] || ShoppingCart;
  const hasDelta = typeof item.delta === "number" && Number.isFinite(item.delta);
  const isPositive = hasDelta ? item.delta >= 0 : true;
  const chartData = Array.isArray(item.sparkline)
    ? item.sparkline.map((value, index) => ({ name: index, value }))
    : [];

  return (
    <div className={styles.kpiCard}>
      <div className={styles.kpiTop}>
        <div className={`${styles.kpiIcon} ${accentClassMap[item.accent] || styles.accentBlue}`}>
          <Icon size={22} />
        </div>
        <div style={{ flex: 1 }}>
          <div className={styles.kpiTitle}>{item.title}</div>
          <div className={styles.kpiValue}>{formatCompactNumber(item.value)}</div>
          <div className={styles.kpiSubtle}>{item.subtitle}</div>
        </div>
      </div>

      <div className={styles.kpiFooter}>
        <div>
          {hasDelta ? (
            <>
              <div className={isPositive ? styles.deltaPositive : styles.deltaNegative}>
                {isPositive ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                {Math.abs(item.delta).toFixed(1)}%
              </div>
              <span className={styles.deltaLabel}>so với hôm qua</span>
            </>
          ) : (
            <span className={styles.deltaLabel}>Dữ liệu hiện có trong hệ thống</span>
          )}
        </div>

        {chartData.length > 0 ? (
          <div className={styles.sparkline}>
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
              <LineChart data={chartData}>
                <RechartsTooltip
                  formatter={(value) => [formatCompactNumber(value), "Giá trị"]}
                  labelFormatter={() => ""}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={isPositive ? "#16a34a" : "#ef4444"}
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default KpiCard;
