/**
 * Module 5: Chi phi (Nhan cong, Vat tu, Van hanh & Ty le Chi phi/Doanh thu)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.cost = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;
      const T = TDMX.CONFIG.THRESHOLDS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const provinces = E.getByProvince(filters);

      const costEv = F.evalLowerIsBetter(s.costToRevenueRate, T.costToRevenue.goodMax, T.costToRevenue.warnMax);
      const share = (val) => (s.totalCost > 0 ? (val / s.totalCost) * 100 : 0);

      const cards = [
        {
          label: "Tổng chi phí vận hành",
          value: F.compactCurrency(s.totalCost),
          tone: costEv.level,
          badge: { type: costEv.level, text: `CP/DT ${F.pct(s.costToRevenueRate)}` },
          sub: `Chi phí / đơn: <strong>${F.currency(s.costPerOrder)}</strong>`,
          subRight: `Ngưỡng ≤ ${F.pct(T.costToRevenue.goodMax)}`
        },
        {
          label: "Chi phí nhân công",
          value: F.compactCurrency(s.laborCost),
          tone: "cyan",
          badge: { type: "info", text: `${F.pct(share(s.laborCost))} tổng CP` },
          sub: `Lương & phụ cấp thợ kỹ thuật`,
          subRight: `BQ/đơn: <strong>${F.currency(s.actualQty > 0 ? s.laborCost / s.actualQty : 0)}</strong>`
        },
        {
          label: "Chi phí vật tư",
          value: F.compactCurrency(s.materialCost),
          tone: "cyan",
          badge: { type: "info", text: `${F.pct(share(s.materialCost))} tổng CP` },
          sub: `Gas lạnh, hóa chất, linh kiện thay thế`,
          subRight: `BQ/đơn: <strong>${F.currency(s.actualQty > 0 ? s.materialCost / s.actualQty : 0)}</strong>`
        },
        {
          label: "Chi phí vận hành",
          value: F.compactCurrency(s.operatingCost),
          tone: "cyan",
          badge: { type: "info", text: `${F.pct(share(s.operatingCost))} tổng CP` },
          sub: `Di chuyển, công cụ dụng cụ, quản lý`,
          subRight: `BQ/đơn: <strong>${F.currency(s.actualQty > 0 ? s.operatingCost / s.actualQty : 0)}</strong>`
        }
      ];

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Xu hướng Cơ cấu Chi phí & Tỷ lệ CP/DT theo tháng</h3>
                <p class="panel-subtitle">Chi phí nhân công, vật tư, vận hành (triệu đ) và đường % CP/DT</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="cost-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Tỷ trọng 3 nhóm Chi phí</h3>
                <p class="panel-subtitle">Phân bổ tỷ trọng chi phí trong kỳ đang lọc</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="cost-donut-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="cost-province-table"></div>
      `;

      TDMX.CHARTS.renderCombo(
        "cost-trend-chart",
        trend.map((t) => t.label),
        [
          {
            type: "bar",
            label: "Nhân công (tr.đ)",
            data: trend.map((t) => +(t.laborCost / 1e6).toFixed(1)),
            backgroundColor: C.blue,
            stack: "cost"
          },
          {
            type: "bar",
            label: "Vật tư (tr.đ)",
            data: trend.map((t) => +(t.materialCost / 1e6).toFixed(1)),
            backgroundColor: C.cyan,
            stack: "cost"
          },
          {
            type: "bar",
            label: "Vận hành (tr.đ)",
            data: trend.map((t) => +(t.operatingCost / 1e6).toFixed(1)),
            backgroundColor: C.indigo,
            stack: "cost"
          },
          {
            type: "line",
            label: "% CP / Doanh thu",
            data: trend.map((t) => +t.costToRevenueRate.toFixed(1)),
            borderColor: C.amber,
            backgroundColor: C.amber,
            yAxisID: "y2",
            tension: 0.3
          }
        ],
        {
          y2: true,
          yTickFormatter: (v) => `${F.int(v)} tr`,
          y2TickFormatter: (v) => `${v}%`
        }
      );

      TDMX.CHARTS.renderDoughnut(
        "cost-donut-chart",
        ["Chi phí nhân công", "Chi phí vật tư", "Chi phí vận hành"],
        [
          +(s.laborCost / 1e6).toFixed(1),
          +(s.materialCost / 1e6).toFixed(1),
          +(s.operatingCost / 1e6).toFixed(1)
        ],
        [C.blue, C.cyan, C.indigo]
      );

      TDMX.UI.mountTable("cost-province-table", {
        title: "Phân tích Chi phí & Tỷ lệ Chi phí/Doanh thu theo Tỉnh",
        subtitle: "Kiểm soát tỉnh có tỷ lệ CP/DT cao vượt ngưỡng chuẩn",
        exportFilename: "TDMX_BDDK_ChiPhi_Tinh.csv",
        defaultSortKey: "costToRevenueRate",
        defaultSortDir: "desc",
        rows: provinces,
        columns: [
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "region_name", label: "Vùng" },
          { key: "laborCost", label: "CP Nhân công", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "materialCost", label: "CP Vật tư", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "operatingCost", label: "CP Vận hành", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "totalCost", label: "Tổng chi phí", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "costPerOrder", label: "CP / đơn", align: "right", format: (v) => F.currency(v) },
          {
            key: "costToRevenueRate",
            label: "% CP / DT",
            align: "right",
            render: (r) => {
              const ev = F.evalLowerIsBetter(r.costToRevenueRate, T.costToRevenue.goodMax, T.costToRevenue.warnMax);
              return F.statusBadge(ev.level, F.pct(r.costToRevenueRate));
            }
          }
        ]
      });
    }
  };
})(window);
