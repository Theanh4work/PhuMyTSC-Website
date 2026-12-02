import dayjs from "dayjs";
import { lv_LoadDataAPI } from "../../services/apiServices";

export const CHART_FILTERS = [
  { key: "today", label: "Hôm nay" },
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "month", label: "Tháng này" },
];

const DATE_FORMATS = [
  "YYYY-MM-DD HH:mm:ss",
  "YYYY-MM-DD",
  "DD/MM/YYYY HH:mm:ss",
  "DD/MM/YYYY",
];

const NEWS_STATUS_META = {
  locked: { label: "Đang khóa", color: "warning" },
  open: { label: "Đang mở", color: "success" },
};

const hasText = (value) => String(value ?? "").trim() !== "";

const parseDate = (value) => {
  if (!value) return null;
  const parsed = dayjs(value, DATE_FORMATS, true);
  return parsed.isValid() ? parsed : null;
};

const normalizeArray = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  return [];
};

const safeLoad = async (table, func, data = {}) => {
  try {
    const result = await lv_LoadDataAPI(table, func, {
      ...data,
      __skipCmsPrefs: true,
    });
    return normalizeArray(result);
  } catch (error) {
    console.error(`Dashboard load failed for ${table}.${func}:`, error);
    return [];
  }
};

const sortByDateDesc = (rows, field, fallbackField = "lv001") =>
  [...rows].sort((left, right) => {
    const leftDate = parseDate(left?.[field]);
    const rightDate = parseDate(right?.[field]);
    if (leftDate && rightDate) {
      return rightDate.valueOf() - leftDate.valueOf();
    }
    const leftFallback = left?.[fallbackField];
    const rightFallback = right?.[fallbackField];
    if (!Number.isNaN(Number(leftFallback)) && !Number.isNaN(Number(rightFallback))) {
      return Number(rightFallback) - Number(leftFallback);
    }
    return String(rightFallback ?? "").localeCompare(String(leftFallback ?? ""), "vi");
  });

const startOfSelectedDay = (selectedDate) => selectedDate.startOf("day");
const endOfSelectedDay = (selectedDate) => selectedDate.endOf("day");

const getRangeConfig = (selectedDate, filterKey) => {
  const end = endOfSelectedDay(selectedDate);

  switch (filterKey) {
    case "today":
      return {
        start: startOfSelectedDay(selectedDate),
        end,
        previousStart: startOfSelectedDay(selectedDate.subtract(1, "day")),
        previousEnd: endOfSelectedDay(selectedDate.subtract(1, "day")),
      };
    case "7d":
      return {
        start: startOfSelectedDay(selectedDate.subtract(6, "day")),
        end,
        previousStart: startOfSelectedDay(selectedDate.subtract(13, "day")),
        previousEnd: endOfSelectedDay(selectedDate.subtract(7, "day")),
      };
    case "30d":
      return {
        start: startOfSelectedDay(selectedDate.subtract(29, "day")),
        end,
        previousStart: startOfSelectedDay(selectedDate.subtract(59, "day")),
        previousEnd: endOfSelectedDay(selectedDate.subtract(30, "day")),
      };
    case "month":
    default: {
      const start = selectedDate.startOf("month");
      const diffDays = end.diff(start.startOf("day"), "day") + 1;
      return {
        start: start.startOf("day"),
        end,
        previousStart: start.startOf("day").subtract(diffDays, "day"),
        previousEnd: start.startOf("day").subtract(1, "day").endOf("day"),
      };
    }
  }
};

const isInRange = (value, start, end) => {
  const parsed = parseDate(value);
  if (!parsed) return false;
  return (
    parsed.valueOf() >= start.valueOf() &&
    parsed.valueOf() <= end.valueOf()
  );
};

const calculateDelta = (currentValue, previousValue) => {
  if (!previousValue) {
    return currentValue > 0 ? 100 : 0;
  }
  return Number((((currentValue - previousValue) / previousValue) * 100).toFixed(1));
};

const buildDailySeries = (selectedDate, days, mapper) =>
  Array.from({ length: days }, (_, index) => {
    const date = startOfSelectedDay(selectedDate.subtract(days - index - 1, "day"));
    return mapper(date);
  });

const buildOrderStatus = (record) => {
  const statusText = String(record?.lv018_name ?? record?.lv018 ?? "")
    .trim()
    .toLowerCase();

  if (
    statusText.includes("hủy") ||
    statusText.includes("huy") ||
    statusText.includes("cancel")
  ) {
    return "canceled";
  }

  if (
    statusText.includes("thành công") ||
    statusText.includes("thanh cong") ||
    statusText.includes("xác nhận") ||
    statusText.includes("xac nhan") ||
    statusText.includes("hoàn thành") ||
    statusText.includes("hoan thanh") ||
    statusText.includes("đã giao") ||
    statusText.includes("da giao")
  ) {
    return "confirmed";
  }

  return "pending";
};

const buildOrdersOverview = (orders, selectedDate) =>
  CHART_FILTERS.reduce((accumulator, filterItem) => {
    const { start, end } = getRangeConfig(selectedDate, filterItem.key);
    const rows = orders.filter((item) => isInRange(item.lv002, start, end));
    const statusSummary = rows.reduce(
      (summary, item) => {
        const status = buildOrderStatus(item);
        summary.total += 1;
        if (status === "confirmed") summary.success += 1;
        if (status === "pending") summary.processing += 1;
        if (status === "canceled") summary.canceled += 1;
        return summary;
      },
      { total: 0, success: 0, processing: 0, canceled: 0 },
    );
    accumulator[filterItem.key] = statusSummary;
    return accumulator;
  }, {});

const buildRevenueOverview = (orders, selectedDate) =>
  CHART_FILTERS.reduce((accumulator, filterItem) => {
    const { start, end, previousStart, previousEnd } = getRangeConfig(selectedDate, filterItem.key);
    const currentValue = orders
      .filter((item) => isInRange(item.lv002, start, end))
      .reduce((sum, item) => sum + Number(item.lv020 || item.lv027 || 0), 0);
    const previousValue = orders
      .filter((item) => isInRange(item.lv002, previousStart, previousEnd))
      .reduce((sum, item) => sum + Number(item.lv020 || item.lv027 || 0), 0);

    accumulator[filterItem.key] = {
      value: currentValue,
      previous: previousValue,
      delta: calculateDelta(currentValue, previousValue),
    };
    return accumulator;
  }, {});

const buildContentOverview = (newsRows, productRows, selectedDate) =>
  CHART_FILTERS.reduce((accumulator, filterItem) => {
    const { start, end, previousStart, previousEnd } = getRangeConfig(selectedDate, filterItem.key);
    const currentNews = newsRows.filter((item) => isInRange(item.lv005, start, end)).length;
    const currentProducts = productRows.filter((item) => isInRange(item.lv013, start, end)).length;
    const previousNews = newsRows.filter((item) => isInRange(item.lv005, previousStart, previousEnd)).length;
    const previousProducts = productRows.filter((item) => isInRange(item.lv013, previousStart, previousEnd)).length;
    const currentTotal = currentNews + currentProducts;
    const previousTotal = previousNews + previousProducts;

    accumulator[filterItem.key] = {
      total: currentTotal,
      previous: previousTotal,
      delta: calculateDelta(currentTotal, previousTotal),
      title: "Nội dung cập nhật",
      subtitle: "Số lượng tin tức và sản phẩm mới phát sinh",
      primaryLabel: "Tin tức mới",
      secondaryLabel: "Sản phẩm mới",
    };
    return accumulator;
  }, {});

const buildContentSeries = (newsRows, productRows, selectedDate) =>
  buildDailySeries(selectedDate, 30, (date) => {
    const nextDate = date.endOf("day");
    return {
      name: date.format("DD/MM"),
      newVisitors: newsRows.filter((item) => isInRange(item.lv005, date, nextDate)).length,
      returningVisitors: productRows.filter((item) => isInRange(item.lv013, date, nextDate)).length,
    };
  });

const buildTopViewedOverview = (products) => {
  const topProducts = [...products]
    .sort((left, right) => Number(right.lv017 || 0) - Number(left.lv017 || 0))
    .slice(0, 12);

  const topThree = topProducts.slice(0, 3).map((item) => ({
    hour: item.lv005 || item.lv002 || item.lv001,
    value: Number(item.lv017 || 0),
  }));

  const topItem = topProducts[0];
  const sharedOverview = {
    titleRange: topItem ? (topItem.lv005 || topItem.lv002 || topItem.lv001) : "Chưa có dữ liệu",
    total: Number(topItem?.lv017 || 0),
    topThree,
    title: "Top sản phẩm được xem nhiều",
    subtitle: "Dựa trên lượt xem hiện có của sản phẩm",
    topTitle: "Top 3 sản phẩm nổi bật",
    metricLabel: "lượt xem",
  };

  return CHART_FILTERS.reduce((accumulator, filterItem) => {
    accumulator[filterItem.key] = sharedOverview;
    return accumulator;
  }, {});
};

const buildTopViewedSeries = (products) =>
  [...products]
    .sort((left, right) => Number(right.lv017 || 0) - Number(left.lv017 || 0))
    .slice(0, 12)
    .map((item) => ({
      hour: item.lv002 || item.lv001,
      value: Number(item.lv017 || 0),
      fullLabel: item.lv005 || item.lv002 || item.lv001,
    }));

const buildQuestionDistribution = (consultations) => {
  const countByProduct = consultations.reduce((accumulator, item) => {
    const key = item.lv003_name || item.lv003 || "Khác";
    accumulator[key] = (accumulator[key] || 0) + 1;
    return accumulator;
  }, {});

  return Object.values(countByProduct)
    .sort((left, right) => right - left)
    .slice(0, 8);
};

const buildProductViewDistribution = (products, field = "lv017") =>
  [...products]
    .map((item) => Number(item?.[field] || 0))
    .sort((left, right) => right - left)
    .slice(0, 8);

const buildLatestOrders = (orders, detailsByOrderId, selectedDate) => {
  const todayOrders = sortByDateDesc(
    orders.filter((item) => parseDate(item.lv002)?.isSame(selectedDate, "day")),
    "lv002",
  );
  const source = todayOrders.length > 0 ? todayOrders : sortByDateDesc(orders, "lv002");

  return source.slice(0, 10).map((order) => {
    const detailList = detailsByOrderId.get(String(order.lv001)) || [];
    const firstDetail = detailList[0];
    return {
      code: order.lv001,
      customer: order.lv004 || order.lv003 || "Chưa có tên",
      product: firstDetail?.lv002_name || firstDetail?.lv002 || "Chưa có sản phẩm",
      total: Number(order.lv020 || order.lv027 || 0),
      status: buildOrderStatus(order),
      time: parseDate(order.lv033)?.format("HH:mm") || parseDate(order.lv002)?.format("HH:mm") || "--:--",
      rawRecord: order,
    };
  });
};

const buildConsultationItems = (consultations) =>
  consultations.map((item) => ({
    id: item.lv001,
    lv001: item.lv001,
    lv002: item.lv002,
    lv003: item.lv003,
    lv003_name: item.lv003_name,
    lv004: item.lv004,
    lv005: item.lv005,
    productName: item.lv003_name || item.lv003 || "Chưa gắn sản phẩm",
    code: item.lv002 || `Q${item.lv001}`,
    question: item.lv004 || "Chưa có nội dung câu hỏi",
    answer: item.lv005 || "",
    status: hasText(item.lv005) ? "resolved" : "new",
    rawRecord: item,
  }));


const buildProductInterestItems = (products, questionCountByProductId) =>
  [...products]
    .sort((left, right) => Number(right.lv017 || 0) - Number(left.lv017 || 0))
    .slice(0, 10)
    .map((item, index) => ({
      id: item.lv001 || index,
      name: item.lv005 || item.lv002 || item.lv001,
      code: item.lv002 || item.lv001,
      image: (item.lv005 || item.lv002 || "?").charAt(0).toUpperCase(),
      viewsToday: Number(item.lv017 || 0),
      stock: Number(item.lv008 || 0),
      quotes: questionCountByProductId.get(String(item.lv001)) || 0,
    }));

const buildLatestNewsItems = (newsRows) =>
  sortByDateDesc(newsRows, "lv005")
    .slice(0, 20)
    .map((item) => ({
      id: item.lv001,
      code: item.lv001,
      category: item.lv002 || "Chưa phân loại",
      title: item.lv003 || "Chưa có tiêu đề",
      publishedAt: parseDate(item.lv005)?.format("DD/MM/YYYY") || "--/--/----",
      status: Number(item.lv008) === 1 ? "locked" : "open",
    }));

const buildPendingTasks = ({
  orders,
  consultations,
  products,
  productDetails,
  newsRows,
  bannerRows,
}) => {
  const detailByProductId = productDetails.reduce((accumulator, item) => {
    const key = String(item.lv002 || "");
    if (!accumulator.has(key)) accumulator.set(key, []);
    accumulator.get(key).push(item);
    return accumulator;
  }, new Map());

  const ordersWaiting = orders.filter((item) => buildOrderStatus(item) === "pending").length;
  const unansweredQuestions = consultations.filter((item) => !hasText(item.lv005)).length;
  const missingImages = products.filter((item) => !hasText(item.lv010) && !hasText(item.lv011)).length;
  const missingPrice = products.filter((item) => Number(item.lv007 || 0) <= 0).length;
  const seoPending = products.filter((item) => {
    const details = detailByProductId.get(String(item.lv001)) || [];
    if (details.length === 0) return true;
    return details.some((detail) => !hasText(detail.lv008) || !hasText(detail.lv009));
  }).length;
  const lockedNews = newsRows.filter((item) => Number(item.lv008) === 1).length;
  const inactiveBanners = bannerRows.filter((item) => Number(item.lv007) !== 1).length;

  return [
    { key: "orders_waiting", label: "Đơn hàng đang xử lý", count: ordersWaiting, accent: "red" },
    { key: "contact_waiting", label: "Câu hỏi chưa phản hồi", count: unansweredQuestions, accent: "orange" },
    { key: "missing_images", label: "Sản phẩm chưa có ảnh", count: missingImages, accent: "amber" },
    { key: "missing_price", label: "Sản phẩm chưa có giá", count: missingPrice, accent: "yellow" },
    { key: "seo_pending", label: "Sản phẩm thiếu SEO", count: seoPending, accent: "blue" },
    { key: "post_pending", label: "Tin tức đang khóa", count: lockedNews, accent: "violet" },
    { key: "banner_expiring", label: "Banner đang tắt", count: inactiveBanners, accent: "pink" },
  ];
};

const buildKpis = ({
  selectedDate,
  orders,
  consultations,
  products,
  newsRows,
}) => {
  const todayStart = startOfSelectedDay(selectedDate);
  const todayEnd = endOfSelectedDay(selectedDate);
  const yesterdayStart = startOfSelectedDay(selectedDate.subtract(1, "day"));
  const yesterdayEnd = endOfSelectedDay(selectedDate.subtract(1, "day"));

  const todayOrders = orders.filter((item) => isInRange(item.lv002, todayStart, todayEnd)).length;
  const yesterdayOrders = orders.filter((item) => isInRange(item.lv002, yesterdayStart, yesterdayEnd)).length;
  const pendingQuestions = consultations.filter((item) => !hasText(item.lv005)).length;
  const totalViews = products.reduce((sum, item) => sum + Number(item.lv017 || 0), 0);
  const totalProducts = products.length;
  const lockedNews = newsRows.filter((item) => Number(item.lv008) === 1).length;

  return [
    {
      key: "orders",
      title: "Đơn hàng trong ngày",
      value: todayOrders,
      subtitle: selectedDate.isSame(dayjs(), "day") ? "Hôm nay" : selectedDate.format("DD/MM/YYYY"),
      delta: calculateDelta(todayOrders, yesterdayOrders),
      sparkline: buildDailySeries(selectedDate, 8, (date) => {
        const end = date.endOf("day");
        return {
          value: orders.filter((item) => isInRange(item.lv002, date, end)).length,
        };
      }).map((item) => item.value),
      accent: "blue",
    },
    {
      key: "consultations",
      title: "Câu hỏi chưa phản hồi",
      value: pendingQuestions,
      subtitle: "Tổng hiện tại",
      delta: null,
      sparkline: buildQuestionDistribution(consultations),
      accent: "green",
    },
    {
      key: "visitors",
      title: "Tổng lượt xem sản phẩm",
      value: totalViews,
      subtitle: "Tích lũy hiện có",
      delta: null,
      sparkline: buildProductViewDistribution(products, "lv017"),
      accent: "purple",
    },
    {
      key: "views",
      title: "Sản phẩm website",
      value: totalProducts,
      subtitle: "Đang quản lý",
      delta: null,
      sparkline: buildProductViewDistribution(products, "lv008"),
      accent: "orange",
    },
    {
      key: "pending_posts",
      title: "Tin/Bài đang khóa",
      value: lockedNews,
      subtitle: "Cần rà soát",
      delta: null,
      sparkline: [],
      accent: "red",
    },
  ];
};

export const formatCurrency = (value) =>
  `${Number(value || 0).toLocaleString("vi-VN")} đ`;

export const formatCompactNumber = (value) =>
  Number(value || 0).toLocaleString("vi-VN");

export const getStatusMeta = (status) => {
  switch (status) {
    case "confirmed":
      return { label: "Đã xác nhận", color: "success" };
    case "pending":
      return { label: "Đang xử lý", color: "warning" };
    case "resolved":
      return { label: "Đã phản hồi", color: "success" };
    case "locked":
      return NEWS_STATUS_META.locked;
    case "open":
      return NEWS_STATUS_META.open;
    case "new":
    default:
      return { label: "Mới", color: "processing" };
  }
};

export const loadDashboardData = async (selectedDateInput) => {
  const selectedDate = dayjs(selectedDateInput);
  if (!selectedDate.isValid()) {
    throw new Error("Ngày lọc không hợp lệ.");
  }

  const [
    ordersRaw,
    orderDetailsRaw,
    productsRaw,
    productDetailsRaw,
    consultationsRaw,
    newsRaw,
    bannersRaw,
  ] = await Promise.all([
    safeLoad("wb_lv0016", "loadWebsiteData"),
    safeLoad("wb_lv0017", "loadWebsiteData"),
    safeLoad("wb_lv0006", "loadWebsiteData"),
    safeLoad("wb_lv0007", "loadWebsiteData"),
    safeLoad("wb_lv0099", "loadWebsiteData"),
    safeLoad("wb_lv0012", "loadWebsiteData"),
    safeLoad("wb_lv0031", "loadData"),
  ]);

  const detailsByOrderId = orderDetailsRaw.reduce((accumulator, item) => {
    const key = String(item.lv009 || "");
    if (!accumulator.has(key)) accumulator.set(key, []);
    accumulator.get(key).push(item);
    return accumulator;
  }, new Map());

  const questionCountByProductId = consultationsRaw.reduce((accumulator, item) => {
    const key = String(item.lv003 || "");
    accumulator.set(key, (accumulator.get(key) || 0) + 1);
    return accumulator;
  }, new Map());

  const revenueSeries = buildDailySeries(selectedDate, 30, (date) => {
    const end = date.endOf("day");
    const total = ordersRaw
      .filter((item) => isInRange(item.lv002, date, end))
      .reduce((sum, item) => sum + Number(item.lv020 || item.lv027 || 0), 0);
    return {
      name: date.format("DD/MM"),
      revenue: Number((total / 1000000).toFixed(2)),
    };
  });

  const ordersSeries = buildDailySeries(selectedDate, 30, (date) => {
    const end = date.endOf("day");
    const summary = ordersRaw
      .filter((item) => isInRange(item.lv002, date, end))
      .reduce(
        (accumulator, item) => {
          const status = buildOrderStatus(item);
          if (status === "confirmed") accumulator.success += 1;
          if (status === "pending") accumulator.processing += 1;
          if (status === "canceled") accumulator.canceled += 1;
          accumulator.total += 1;
          return accumulator;
        },
        { success: 0, processing: 0, canceled: 0, total: 0 },
      );

    return {
      name: date.format("DD/MM"),
      ...summary,
    };
  });

  return {
    generatedAt: dayjs().format("HH:mm:ss"),
    selectedDateLabel: selectedDate.format("DD/MM/YYYY"),
    kpis: buildKpis({
      selectedDate,
      orders: ordersRaw,
      consultations: consultationsRaw,
      products: productsRaw,
      newsRows: newsRaw,
    }),
    orders: buildLatestOrders(ordersRaw, detailsByOrderId, selectedDate),
    consultations: buildConsultationItems(sortByDateDesc(consultationsRaw, "lv001", "lv001")),
    interestedProducts: buildProductInterestItems(productsRaw, questionCountByProductId),
    visitors: buildLatestNewsItems(newsRaw),
    pendingTasks: buildPendingTasks({
      orders: ordersRaw,
      consultations: consultationsRaw,
      products: productsRaw,
      productDetails: productDetailsRaw,
      newsRows: newsRaw,
      bannerRows: bannersRaw,
    }),
    revenueSeries,
    revenueOverview: buildRevenueOverview(ordersRaw, selectedDate),
    ordersSeries,
    ordersOverview: buildOrdersOverview(ordersRaw, selectedDate),
    trafficOverview: buildContentOverview(newsRaw, productsRaw, selectedDate),
    trafficSeries: buildContentSeries(newsRaw, productsRaw, selectedDate),
    peakHoursSeries: buildTopViewedSeries(productsRaw),
    peakHoursOverview: buildTopViewedOverview(productsRaw),
    topViewedProducts: [],
    topQuotedProducts: [],
  };
};
