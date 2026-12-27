/**
 * Module 4: Don gia (Don gia BDDK binh quan, Doanh thu BQ/don, Phan tich theo thiet bi & vung)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.unitPrice = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const services = E.getByService(filters);
      const provinces = E.getByProvince(filters);

      const crossSellPerEligible = s.eligibleOrders > 0 ? s.crossSellRevenue / s.eligibleOrders : 0;

      const cards = [
        {
          label: "Đơn giá BDĐK bình quân",
          value: F.currency(s.avgBddkUnitPrice),
          tone: "cyan",
          badge: { type: "info", text: "Chỉ phí BDĐK" },
          sub: `Tính trên ${F.int(s.eligibleOrders)} đơn đủ ĐK`,
          subRight: `HS quy đổi: <strong>${F.dec2(s.avgStdFactor)}</strong>`
        },
        {
          label: "Doanh thu bình quân / đơn",
          value: F.currency(s.avgRevenuePerOrder),
          tone: "good",
          badge: { type: "good", text: "BDĐK + Bán kèm" },
          sub: `Cộng thêm bán kèm: <strong>+${F.currency(crossSellPerEligible)}</strong>`,
          subRight: `Tăng giá trị đơn ${F.pct((crossSellPerEligible / Math.max(1, s.avgBddkUnitPrice)) * 100)}`
        },
        {
          label: "Đơn giá trên 1 Đ.QĐ chuẩn",
          value: F.currency(s.stdQty > 0 ? s.bddkRevenue / s.stdQty : 0),
          tone: "cyan",
          badge: { type: "info", text: "Quy chuẩn công" },
          sub: `Tổng DT BDĐK / SL chuẩn`,
          subRight: `SL chuẩn: <strong>${F.int(s.stdQty)}</strong>`
        },
        {
          label: "Giá trị TB đơn có bán kèm",
          value: F.currency(s.avgCrossSellTicket),
          tone: "good",
          badge: { type: "good", text: `${F.int(s.crossSellOrders)} đơn bán kèm` },
          sub: `Giá trị gia tăng trên đơn có upsell`,
          subRight: `Tỷ lệ bán kèm: <strong>${F.pct(s.crossSellRate)}</strong>`
        }
      ];

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Biến động Đơn giá BDĐK & Doanh thu BQ/đơn theo tháng</h3>
                <p class="panel-subtitle">Theo dõi xu hướng dịch chuyển cơ cấu gói dịch vụ & đóng góp bán kèm</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="price-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Đơn giá BDĐK & Giá trị tổng BQ theo Loại thiết bị</h3>
                <p class="panel-subtitle">So sánh mặt bằng giá giữa các nhóm thiết bị điện lạnh & gia dụng</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="price-service-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="price-province-table"></div>
      `;

      TDMX.CHARTS.renderLine(
        "price-trend-chart",
        trend.map((t) => t.label),
        [
          {
            label: "Đơn giá BDĐK BQ (nghìn đ)",
            data: trend.map((t) => +(t.avgBddkUnitPrice / 1000).toFixed(1)),
            borderColor: C.blue,
            backgroundColor: "rgba(59, 130, 246, 0.14)",
            fill: true,
            tension: 0.3
          },
          {
            label: "Doanh thu BQ / đơn đủ ĐK (nghìn đ)",
            data: trend.map((t) => +(t.avgRevenuePerOrder / 1000).toFixed(1)),
            borderColor: C.emerald,
            backgroundColor: "transparent",
            tension: 0.3
          }
        ],
        {
          beginAtZero: false,
          yTickFormatter: (v) => `${F.int(v)}k`
        }
      );

      const sortedSvc = services.slice().sort((a, b) => b.avgTotalTicket - a.avgTotalTicket);
      TDMX.CHARTS.renderBar(
        "price-service-chart",
        sortedSvc.map((sv) => sv.service_name.replace("BDĐK ", "")),
        [
          {
            label: "Đơn giá BDĐK BQ (nghìn đ)",
            data: sortedSvc.map((sv) => +(sv.avgUnitPrice / 1000).toFixed(1)),
            backgroundColor: C.blue,
            borderRadius: 4
          },
          {
            label: "Tổng thu BQ / đơn (nghìn đ)",
            data: sortedSvc.map((sv) => +(sv.avgTotalTicket / 1000).toFixed(1)),
            backgroundColor: C.cyan,
            borderRadius: 4
          }
        ],
        {
          horizontal: true,
          yTickFormatter: (v) => `${F.int(v)}k`
        }
      );

      TDMX.UI.mountTable("price-province-table", {
        title: "So sánh Đơn giá & Doanh thu bình quân theo Tỉnh",
        subtitle: "Đánh giá mặt bằng giá dịch vụ và đóng góp bán kèm tại từng địa bàn",
        exportFilename: "TDMX_BDDK_DonGia_Tinh.csv",
        defaultSortKey: "avgRevenuePerOrder",
        defaultSortDir: "desc",
        rows: provinces,
        columns: [
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "region_name", label: "Vùng" },
          { key: "eligibleOrders", label: "Đơn đủ ĐK DT", align: "right", format: (v) => F.int(v) },
          { key: "avgStdFactor", label: "HS quy đổi BQ", align: "right", format: (v) => F.dec2(v) },
          { key: "avgBddkUnitPrice", label: "Đơn giá BDĐK BQ", align: "right", format: (v) => F.currency(v) },
          { key: "avgRevenuePerOrder", label: "DT BQ / đơn", align: "right", format: (v) => F.currency(v) },
          { key: "crossSellRate", label: "% Bán kèm", align: "right", format: (v) => F.pct(v) }
        ]
      });
    }
  };
})(window);
