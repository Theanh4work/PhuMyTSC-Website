import React, { useEffect, useState } from "react";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { Alert, Button, Empty, Spin } from "antd";
import DashboardHeader from "./components/DashboardHeader";
import KpiCard from "./components/KpiCard";
import OrdersTable from "./components/OrdersTable";
import ConsultationList from "./components/ConsultationList";
import InterestedProducts from "./components/InterestedProducts";
import NewVisitors from "./components/NewVisitors";
import PendingTasks from "./components/PendingTasks";
import RevenueChart from "./components/RevenueChart";
import OrdersChart from "./components/OrdersChart";
import TrafficChart from "./components/TrafficChart";
import PeakHoursChart from "./components/PeakHoursChart";
import { loadDashboardData } from "./dashboardData";
import styles from "./DashboardNew.module.css";

dayjs.locale("vi");

const Dashboard = () => {
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchDashboard = async (currentDate, silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const data = await loadDashboardData(currentDate);
      setDashboardData(data);
    } catch (fetchError) {
      setError(fetchError?.message || "Không thể tải dữ liệu dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboard(selectedDate, false);
  }, [selectedDate]);

  const handleRefresh = () => {
    fetchDashboard(selectedDate, true);
  };

  const renderContent = () => {
    if (loading && !dashboardData) {
      return (
        <div className={styles.stateWrap}>
          <Spin size="large">
            <span className={styles.loadingText}>Đang tải dữ liệu dashboard...</span>
          </Spin>
        </div>
      );
    }

    if (error && !dashboardData) {
      return (
        <div className={styles.stateWrap}>
          <Alert
            type="error"
            showIcon
            message="Không tải được dashboard"
            description={error}
            action={
              <Button type="link" onClick={handleRefresh} style={{ fontWeight: 700, padding: 0 }}>
                Thử lại
              </Button>
            }
          />
        </div>
      );
    }

    if (!dashboardData) {
      return (
        <div className={styles.stateWrap}>
          <Empty description="Chưa có dữ liệu dashboard" />
        </div>
      );
    }

    return (
      <>
        {error ? (
          <Alert
            type="warning"
            showIcon
            message="Dữ liệu hiện tại đang là bản gần nhất"
            description={error}
            style={{ borderRadius: 14 }}
          />
        ) : null}

        <div className={styles.kpiGrid}>
          {dashboardData.kpis.map((item) => (
            <KpiCard key={item.key} item={item} />
          ))}
        </div>

        <div className={styles.mainGrid}>
          <OrdersTable data={dashboardData.orders} onRefresh={handleRefresh} />
          <ConsultationList data={dashboardData.consultations} onRefresh={handleRefresh} />
        </div>

        <div className={styles.secondaryGrid}>
          <InterestedProducts data={dashboardData.interestedProducts} />
          <NewVisitors data={dashboardData.visitors} />
          <PendingTasks data={dashboardData.pendingTasks} onRefresh={handleRefresh} />
        </div>

        <div className={styles.dashboardGrid}>
          <RevenueChart data={dashboardData.revenueSeries} overview={dashboardData.revenueOverview} />
          <OrdersChart data={dashboardData.ordersSeries} overview={dashboardData.ordersOverview} />
          <TrafficChart series={dashboardData.trafficSeries} overview={dashboardData.trafficOverview} />
          <PeakHoursChart series={dashboardData.peakHoursSeries} overview={dashboardData.peakHoursOverview} />
        </div>
      </>
    );
  };

  return (
    <div className={styles.page}>
      <DashboardHeader
        selectedDate={selectedDate}
        onDateChange={(value) => setSelectedDate(value || dayjs())}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        generatedAt={dashboardData?.generatedAt}
      />
      {renderContent()}
    </div>
  );
};

export default Dashboard;
