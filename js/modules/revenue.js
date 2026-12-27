/**
 * Module 6: Doanh thu (Ghi nhan theo don hang du dieu kien, BDDK, Ban kem & Loi nhuan)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.revenue = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const services = E.getByService(filters);
      const provinces = E.getByProvince(filters);

      const unbilledOrders = Math.max(0, s.actualQty - s.eligibleOrders);

      const cards = [
        {
          label: "Tổng doanh thu ghi nhận",
          value: F.compactCurrency(s.totalRevenue),
          tone: "good",
          badge: { type: "good", text: `${F.int(s.eligibleOrders)} đơn đủ ĐK` },
          sub: `Đơn giá/DT BQ: <strong>${F.currency(s.avgRevenuePerOrder)}</strong>`,
          subRight: `Tỷ lệ đủ ĐK: <strong>${F.pct(s.eligibleRate)}</strong>`
        },
        {
          label: "Doanh thu BDĐK thuần",
          value: F.compactCurrency(s.bddkRevenue),
          tone: "cyan",
          badge: { type: "info", text: `${F.pct(100 - s.crossSellShare)} tổng DT` },
          sub: `Đơn giá BDĐK BQ: <strong>${F.currency(s.avgBddkUnitPrice)}</strong>`,
          subRight: `Chưa đủ ĐK DT: <strong>${F.int(unbilledOrders)}</strong> đơn`
        },
        {
          label: "Doanh thu bán kèm",
          value: F.compactCurrency(s.crossSellRevenue),
          tone: "cyan",
          badge: { type: "info", text: `${F.pct(s.crossSellShare)} tổng DT` },
          sub: `Số đơn bán kèm: <strong>${F.int(s.crossSellOrders)}</strong>`,
          subRight: `BQ/đơn bán kèm: <strong>${F.currency(s.avgCrossSellTicket)}</strong>`
        },
        {
          label: "Lợi nhuận gộp & Biên LN",
          value: F.compactCurrency(s.grossProfit),
          tone: s.grossMargin >= 30 ? "good" : "warn",
          badge: { type: s.grossMargin >= 30 ? "good" : "warn", text: `Biên ${F.pct(s.grossMargin)}` },
          sub: `Chi phí: <strong>${F.compactCurrency(s.totalCost)}</strong>`,
          subRight: `CP/DT: <strong>${F.pct(s.costToRevenueRate)}</strong>`
        }
      ];

      root.innerHTML = `
        <div class="callout-banner">
          <div>
            <strong>Nguyên tắc ghi nhận doanh thu:</strong>
            Chỉ ghi nhận trên các đơn hàng <strong>đủ điều kiện ghi nhận doanh thu</strong> (đã hoàn thành + nghiệm thu hợp lệ).
            Hiện có <strong>${F.int(unbilledOrders)} đơn</strong> (${F.pct(100 - s.eligibleRate)}) đã thực hiện nhưng đang chờ nghiệm thu/đối soát.
          </div>
        </div>

        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Doanh thu BDĐK, Bán kèm & Lợi nhuận gộp theo tháng</h3>
                <p class="panel-subtitle">Đơn vị: triệu đồng</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="rev-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Đóng góp Doanh thu theo Nhóm thiết bị</h3>
                <p class="panel-subtitle">Tách biệt doanh thu BDĐK thuần và bán kèm theo dịch vụ</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="rev-service-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="rev-province-table"></div>
      `;

      TDMX.CHARTS.renderCombo(
        "rev-trend-chart",
        trend.map((t) => t.label),
        [
          {
            type: "bar",
            label: "DT BDĐK (tr.đ)",
            data: trend.map((t) => +(t.bddkRevenue / 1e6).toFixed(1)),
            backgroundColor: C.blue,
            stack: "rev"
          },
          {
            type: "bar",
            label: "DT Bán kèm (tr.đ)",
            data: trend.map((t) => +(t.crossSellRevenue / 1e6).toFixed(1)),
            backgroundColor: C.cyan,
            stack: "rev"
          },
          {
            type: "line",
            label: "Lợi nhuận gộp (tr.đ)",
            data: trend.map((t) => +(t.grossProfit / 1e6).toFixed(1)),
            borderColor: C.emerald,
            backgroundColor: C.emerald,
            tension: 0.3
          }
        ],
        {
          yTickFormatter: (v) => `${F.int(v)} tr`
        }
      );

      const sortedSvc = services.slice().sort((a, b) => b.totalRevenue - a.totalRevenue);
      TDMX.CHARTS.renderBar(
        "rev-service-chart",
        sortedSvc.map((sv) => sv.service_name.replace("BDĐK ", "")),
        [
          {
            label: "DT BDĐK (tr.đ)",
            data: sortedSvc.map((sv) => +(sv.bddkRevenue / 1e6).toFixed(1)),
            backgroundColor: C.blue,
            stack: "svc"
          },
          {
            label: "DT Bán kèm (tr.đ)",
            data: sortedSvc.map((sv) => +(sv.crossSellRevenue / 1e6).toFixed(1)),
            backgroundColor: C.cyan,
            stack: "svc"
          }
        ],
        {
          horizontal: true,
          stacked: true,
          yTickFormatter: (v) => `${F.int(v)} tr`
        }
      );

      TDMX.UI.mountTable("rev-province-table", {
        title: "Chi tiết Doanh thu & Điều kiện ghi nhận theo Tỉnh",
        subtitle: "So sánh tỷ lệ đơn đủ điều kiện ghi nhận doanh thu và biên lợi nhuận",
        exportFilename: "TDMX_BDDK_DoanhThu_Tinh.csv",
        defaultSortKey: "totalRevenue",
        defaultSortDir: "desc",
        rows: provinces,
        columns: [
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "region_name", label: "Vùng" },
          { key: "actualQty", label: "SL hoàn thành", align: "right", format: (v) => F.int(v) },
          { key: "eligibleOrders", label: "Đơn đủ ĐK DT", align: "right", format: (v) => F.int(v) },
          {
            key: "eligibleRate",
            label: "% Đủ ĐK",
            align: "right",
            render: (r) =>
              F.statusBadge(r.eligibleRate >= 91 ? "good" : "warn", F.pct(r.eligibleRate))
          },
          { key: "bddkRevenue", label: "DT BDĐK", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "crossSellRevenue", label: "DT Bán kèm", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "totalRevenue", label: "Tổng DT", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "avgRevenuePerOrder", label: "DT BQ/đơn", align: "right", format: (v) => F.currency(v) },
          { key: "grossMargin", label: "Biên LN", align: "right", format: (v) => F.pct(v) }
        ]
      });
    }
  };
})(window);
