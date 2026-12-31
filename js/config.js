/**
 * Cau hinh he thong, nguong canh bao KPI, bang mau va tien ich dinh dang so lieu.
 * Ket noi du lieu thuc te tu 02_DATA_PROCESSED (khong hardcode so lieu).
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});

  TDMX.CONFIG = {
    APP_NAME: "AI Data Center — DV Bảo Dưỡng Định Kỳ (TĐMX)",
    SUBTITLE: "Hệ thống Quản trị Dữ liệu & Báo cáo Kết quả Mapping (02_DATA_PROCESSED)",
    DATA_VERSION: "Dữ liệu thực tế ETL",

    MODULES: [
      { id: "overview", label: "Tổng quan", icon: "grid", desc: "Toàn cảnh Sản lượng, Doanh thu, Chi phí & %LNTT" },
      { id: "products", label: "Sản phẩm", icon: "layers", desc: "Phân tích Sản lượng, Doanh thu, Chi phí & LNTT theo Loại ghi nhận & Nhóm sản phẩm" },
      { id: "bddkPackage", label: "Gói BDĐK", icon: "tag", desc: "Phân tích Sản lượng & Doanh thu Gói BDĐK theo Nhóm, Vùng & Tháng" }
      // { id: "volume", label: "Sản lượng", icon: "layers", desc: "Sản lượng thực tế ghi nhận theo nhóm dịch vụ & chi tiết vận đơn" },
      // { id: "revenue", label: "Doanh thu", icon: "trending", desc: "Doanh thu ghi nhận BDĐK vs Khách lẻ theo Tỉnh, Vùng & Nhóm dịch vụ" },
      // { id: "cost", label: "Chi phí", icon: "wallet", desc: "Chi phí / Giá vốn theo từng nhóm dịch vụ & sản phẩm" },
      // { id: "lntt", label: "LNTT", icon: "bolt", desc: "Lợi nhuận trước thuế (LNTT = Doanh thu - Chi phí) & %LNTT theo Vùng, Nhóm dịch vụ" }
    ],

    THRESHOLDS: {
      completionRate: { good: 100, warn: 90 },
      onTimeRate: { good: 92, warn: 85 },
      fcrRate: { good: 90, warn: 85 },
      reworkRate: { goodMax: 3.0, warnMax: 4.5 },
      csat: { good: 4.5, warn: 4.2 },
      crossSellRate: { good: 28, warn: 20 },
      costToRevenue: { goodMax: 66, warnMax: 72 },
      headcountFillRate: { good: 95, warn: 85 },
      slaRate: { good: 92, warn: 85 }
    },

    COLORS: {
      blue: "#3B82F6",
      blueLight: "#60A5FA",
      cyan: "#06B6D4",
      indigo: "#6366F1",
      emerald: "#10B981",
      amber: "#F59E0B",
      rose: "#F43F5E",
      violet: "#8B5CF6",
      slate: "#94A3B8",
      gridLine: "rgba(148, 163, 184, 0.14)",
      textMuted: "#94A3B8",
      textLight: "#E2E8F0"
    }
  };

  const nfInt = new Intl.NumberFormat("vi-VN");
  const nfDec1 = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nfDec2 = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  TDMX.FMT = {
    int(v) {
      return nfInt.format(Math.round(Number(v) || 0));
    },
    dec1(v) {
      return nfDec1.format(Number(v) || 0);
    },
    dec2(v) {
      return nfDec2.format(Number(v) || 0);
    },
    pct(v, decimals = 2) {
      const n = Number(v) || 0;
      return `${n.toFixed(decimals).replace(".", ",")}%`;
    },
    currency(v) {
      return `${nfInt.format(Math.round(Number(v) || 0))} đ`;
    },
    compactCurrency(v) {
      const n = Number(v) || 0;
      const abs = Math.abs(n);
      if (abs >= 1e9) return `${(n / 1e9).toFixed(2).replace(".", ",")} tỷ`;
      if (abs >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")} tr`;
      if (abs >= 1e3) return `${(n / 1e3).toFixed(0)} nghìn`;
      return `${Math.round(n)} đ`;
    },
    statusBadge(type, text) {
      return `<span class="badge badge-${type}">${text}</span>`;
    },
    evalHigherIsBetter(val, good, warn) {
      if (val >= good) return { level: "good", label: "Đạt chuẩn" };
      if (val >= warn) return { level: "warn", label: "Theo dõi" };
      return { level: "bad", label: "Cần xử lý" };
    },
    evalLowerIsBetter(val, goodMax, warnMax) {
      if (val <= goodMax) return { level: "good", label: "Đạt chuẩn" };
      if (val <= warnMax) return { level: "warn", label: "Theo dõi" };
      return { level: "bad", label: "Vượt ngưỡng" };
    }
  };
})(window);
