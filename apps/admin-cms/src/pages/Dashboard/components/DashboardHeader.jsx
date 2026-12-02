import React from "react";
import { Button, DatePicker } from "antd";
import { CalendarDays, RotateCw } from "lucide-react";
import styles from "../DashboardNew.module.css";

const DashboardHeader = ({ selectedDate, onDateChange, onRefresh, refreshing, generatedAt }) => {
  return (
    <div className={styles.pageHeader}>
      <div>
        <h1 className={styles.pageTitle}>Dashboard</h1>
        <div className={styles.pageDescription}>
          Tổng quan hoạt động của website hôm nay
        </div>
      </div>

      <div>
        <div className={styles.headerActions}>
          <DatePicker
            value={selectedDate}
            onChange={onDateChange}
            format="dddd, DD/MM/YYYY"
            allowClear={false}
            className={styles.datePicker}
            suffixIcon={<CalendarDays size={16} />}
          />
          <Button
            type="default"
            onClick={onRefresh}
            loading={refreshing}
            icon={<RotateCw size={16} />}
            className={styles.toolbarButton}
          >
            Làm mới
          </Button>
        </div>
        <div className={styles.statusText}>Cập nhật gần nhất: {generatedAt || "--:--:--"}</div>
      </div>
    </div>
  );
};

export default DashboardHeader;
