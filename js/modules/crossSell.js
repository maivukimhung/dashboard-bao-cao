/**
 * Module 7: Ban kem (Cross-sell / Upsell vat tu & goi dich vu)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.crossSell = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;
      const T = TDMX.CONFIG.THRESHOLDS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const items = E.getByCrossSellItem(filters);
      const staff = E.getByStaff(filters);

      const csEv = F.evalHigherIsBetter(s.crossSellRate, T.crossSellRate.good, T.crossSellRate.warn);

      const cards = [
        {
          label: "Tỷ lệ bán kèm",
          value: F.pct(s.crossSellRate),
          tone: csEv.level,
          badge: { type: csEv.level, text: csEv.label },
          sub: `Mục tiêu ≥ <strong>${F.pct(T.crossSellRate.good, 0)}</strong>`,
          subRight: `Trên ${F.int(s.eligibleOrders)} đơn đủ ĐK`
        },
        {
          label: "Số lượng đơn bán kèm",
          value: F.int(s.crossSellOrders),
          tone: "cyan",
          badge: { type: "info", text: "Đơn có upsell" },
          sub: `Đơn không bán kèm: <strong>${F.int(Math.max(0, s.eligibleOrders - s.crossSellOrders))}</strong>`,
          subRight: `Dư địa tăng trưởng`
        },
        {
          label: "Doanh thu bán kèm",
          value: F.compactCurrency(s.crossSellRevenue),
          tone: "good",
          badge: { type: "good", text: `${F.pct(s.crossSellShare)} tổng DT` },
          sub: `Đóng góp ngoài phí BDĐK`,
          subRight: `DT BDĐK: <strong>${F.compactCurrency(s.bddkRevenue)}</strong>`
        },
        {
          label: "Giá trị bán kèm BQ/đơn",
          value: F.currency(s.avgCrossSellTicket),
          tone: "cyan",
          badge: { type: "info", text: "Avg Cross-sell Ticket" },
          sub: `Tính trên đơn có phát sinh bán kèm`,
          subRight: `${items.length} nhóm vật tư/dịch vụ`
        }
      ];

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Xu hướng Tỷ lệ & Doanh thu Bán kèm theo tháng</h3>
                <p class="panel-subtitle">Doanh thu bán kèm (tr.đ) và tỷ lệ gắn kèm (%)</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="cs-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Doanh thu theo Danh mục Vật tư / Dịch vụ bán kèm</h3>
                <p class="panel-subtitle">Xếp hạng nhóm sản phẩm bán kèm mang lại doanh thu cao nhất</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="cs-item-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="cs-item-table"></div>
        <div class="panel-card" id="cs-staff-table"></div>
      `;

      TDMX.CHARTS.renderCombo(
        "cs-trend-chart",
        trend.map((t) => t.label),
        [
          {
            type: "bar",
            label: "Doanh thu bán kèm (tr.đ)",
            data: trend.map((t) => +(t.crossSellRevenue / 1e6).toFixed(1)),
            backgroundColor: C.cyan,
            borderRadius: 4
          },
          {
            type: "line",
            label: "Tỷ lệ bán kèm (%)",
            data: trend.map((t) => +t.crossSellRate.toFixed(1)),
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

      const sortedItems = items.slice().sort((a, b) => b.crossSellRevenue - a.crossSellRevenue);
      TDMX.CHARTS.renderBar(
        "cs-item-chart",
        sortedItems.map((i) => i.item_name),
        [
          {
            label: "Doanh thu bán kèm (tr.đ)",
            data: sortedItems.map((i) => +(i.crossSellRevenue / 1e6).toFixed(1)),
            backgroundColor: [C.blue, C.cyan, C.emerald, C.indigo, C.amber],
            borderRadius: 5
          }
        ],
        {
          horizontal: true,
          yTickFormatter: (v) => `${F.int(v)} tr`
        }
      );

      TDMX.UI.mountTable("cs-item-table", {
        title: "Hiệu quả theo Danh mục sản phẩm / dịch vụ bán kèm",
        subtitle: "Theo dõi số đơn bán kèm, doanh thu và giá trị trung bình từng nhóm",
        exportFilename: "TDMX_BDDK_DanhMuc_BanKem.csv",
        defaultSortKey: "crossSellRevenue",
        defaultSortDir: "desc",
        rows: sortedItems,
        columns: [
          { key: "item_id", label: "Mã" },
          { key: "item_name", label: "Sản phẩm / Dịch vụ bán kèm" },
          { key: "crossSellOrders", label: "Số đơn bán kèm", align: "right", format: (v) => F.int(v) },
          { key: "crossSellRevenue", label: "Doanh thu bán kèm", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "avgTicket", label: "Giá trị BQ/đơn", align: "right", format: (v) => F.currency(v) }
        ]
      });

      TDMX.UI.mountTable("cs-staff-table", {
        title: "Xếp hạng Bán kèm theo Nhân viên kỹ thuật",
        subtitle: "Nhận diện thợ có kỹ năng tư vấn bán kèm tốt và nhóm cần đào tạo thêm",
        exportFilename: "TDMX_BDDK_BanKem_NhanVien.csv",
        defaultSortKey: "crossSellRate",
        defaultSortDir: "desc",
        rows: staff,
        columns: [
          { key: "staff_name", label: "Nhân viên" },
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "eligibleOrders", label: "Đơn đủ ĐK", align: "right", format: (v) => F.int(v) },
          { key: "crossSellOrders", label: "Đơn bán kèm", align: "right", format: (v) => F.int(v) },
          {
            key: "crossSellRate",
            label: "% Bán kèm",
            align: "right",
            render: (r) => {
              const ev = F.evalHigherIsBetter(r.crossSellRate, T.crossSellRate.good, T.crossSellRate.warn);
              return F.statusBadge(ev.level, F.pct(r.crossSellRate));
            }
          },
          { key: "crossSellRevenue", label: "DT Bán kèm", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "avgCrossSellTicket", label: "BQ/đơn BK", align: "right", format: (v) => F.currency(v) }
        ]
      });
    }
  };
})(window);
