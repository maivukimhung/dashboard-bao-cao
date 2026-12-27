/**
 * Module 9: Tinh (So sanh da chieu hieu qua giua cac Tinh/Thanh pho va Vung)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.province = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;
      const T = TDMX.CONFIG.THRESHOLDS;

      const provinces = E.getByProvince(filters);
      const sortedRev = provinces.slice().sort((a, b) => b.totalRevenue - a.totalRevenue);

      const bestRev = sortedRev[0];
      const bestProd = provinces.slice().sort((a, b) => b.productivityPerStaff - a.productivityPerStaff)[0];
      const worstBacklog = provinces.slice().sort((a, b) => b.overdueOrders - a.overdueOrders)[0];
      const avgCompletion =
        provinces.length > 0
          ? provinces.reduce((acc, p) => acc + p.completionRate, 0) / provinces.length
          : 0;

      const cards = [
        {
          label: "Số tỉnh trong phạm vi",
          value: F.int(provinces.length),
          tone: "cyan",
          badge: { type: "info", text: "Độ phủ mạng lưới" },
          sub: `HT KH bình quân: <strong>${F.pct(avgCompletion)}</strong>`,
          subRight: `3 vùng Bắc-Trung-Nam`
        },
        {
          label: "Dẫn đầu Doanh thu",
          value: bestRev ? bestRev.province_name : "—",
          tone: "good",
          badge: { type: "good", text: bestRev ? F.compactCurrency(bestRev.totalRevenue) : "0" },
          sub: bestRev ? `Biên LN: <strong>${F.pct(bestRev.grossMargin)}</strong>` : "",
          subRight: bestRev ? `Bán kèm: <strong>${F.pct(bestRev.crossSellRate)}</strong>` : ""
        },
        {
          label: "Dẫn đầu Năng suất/Thợ",
          value: bestProd ? bestProd.province_name : "—",
          tone: "good",
          badge: { type: "good", text: bestProd ? `${F.dec1(bestProd.productivityPerStaff)} đ.qđ` : "0" },
          sub: bestProd ? `Đúng hẹn: <strong>${F.pct(bestProd.onTimeRate)}</strong>` : "",
          subRight: bestProd ? `CSAT: <strong>${F.dec2(bestProd.csatAvg)}</strong>` : ""
        },
        {
          label: "Tồn/Quá hạn cao nhất",
          value: worstBacklog ? worstBacklog.province_name : "—",
          tone: worstBacklog && worstBacklog.overdueOrders > 15 ? "bad" : "warn",
          badge: {
            type: worstBacklog && worstBacklog.overdueOrders > 15 ? "bad" : "warn",
            text: worstBacklog ? `${F.int(worstBacklog.overdueOrders)} quá hạn` : "0"
          },
          sub: worstBacklog ? `Đơn tồn: <strong>${F.int(worstBacklog.backlogOrders)}</strong>` : "",
          subRight: worstBacklog ? `Định biên: <strong>${F.pct(worstBacklog.headcountFillRate)}</strong>` : ""
        }
      ];

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Xếp hạng Doanh thu & Lợi nhuận gộp theo Tỉnh</h3>
                <p class="panel-subtitle">Đơn vị: triệu đồng</p>
              </div>
            </div>
            <div class="chart-box tall">
              <canvas id="prov-rev-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Đối chiếu Năng suất/Thợ & Tỷ lệ đáp ứng Định biên</h3>
                <p class="panel-subtitle">Đánh giá cân đối nguồn lực kỹ thuật tại từng tỉnh</p>
              </div>
            </div>
            <div class="chart-box tall">
              <canvas id="prov-prod-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="prov-full-table"></div>
      `;

      TDMX.CHARTS.renderBar(
        "prov-rev-chart",
        sortedRev.map((p) => p.province_name),
        [
          {
            label: "Tổng doanh thu (tr.đ)",
            data: sortedRev.map((p) => +(p.totalRevenue / 1e6).toFixed(1)),
            backgroundColor: C.blue,
            borderRadius: 4
          },
          {
            label: "Lợi nhuận gộp (tr.đ)",
            data: sortedRev.map((p) => +(p.grossProfit / 1e6).toFixed(1)),
            backgroundColor: C.emerald,
            borderRadius: 4
          }
        ],
        {
          horizontal: true,
          yTickFormatter: (v) => `${F.int(v)} tr`
        }
      );

      const sortedProd = provinces.slice().sort((a, b) => b.productivityPerStaff - a.productivityPerStaff);
      TDMX.CHARTS.renderCombo(
        "prov-prod-chart",
        sortedProd.map((p) => p.province_id),
        [
          {
            type: "bar",
            label: "Năng suất/Thợ (đ.qđ)",
            data: sortedProd.map((p) => +p.productivityPerStaff.toFixed(1)),
            backgroundColor: C.cyan,
            borderRadius: 4
          },
          {
            type: "line",
            label: "% Đủ định biên",
            data: sortedProd.map((p) => +p.headcountFillRate.toFixed(1)),
            borderColor: C.amber,
            backgroundColor: C.amber,
            yAxisID: "y2",
            tension: 0.25
          }
        ],
        {
          y2: true,
          y2TickFormatter: (v) => `${v}%`
        }
      );

      TDMX.UI.mountTable("prov-full-table", {
        title: "Ma trận chỉ số quản trị toàn diện theo Tỉnh / Thành phố",
        subtitle: "Bao quát Sản lượng, Định biên, Doanh thu, Chi phí, Chất lượng và Vận hành đơn",
        exportFilename: "TDMX_BDDK_MaTran_Tinh.csv",
        defaultSortKey: "totalRevenue",
        defaultSortDir: "desc",
        rows: provinces,
        columns: [
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "region_name", label: "Vùng" },
          { key: "actualQty", label: "SL thực tế", align: "right", format: (v) => F.int(v) },
          { key: "stdQty", label: "SL chuẩn", align: "right", format: (v) => F.int(v) },
          {
            key: "headcountFillRate",
            label: "Định biên",
            align: "right",
            render: (r) =>
              `${F.dec1(r.headcountActual)}/${F.dec1(r.headcountPlan)} (${F.pct(r.headcountFillRate, 0)})`
          },
          { key: "productivityPerStaff", label: "NS/Thợ", align: "right", format: (v) => F.dec1(v) },
          { key: "totalRevenue", label: "Doanh thu", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "costToRevenueRate", label: "% CP/DT", align: "right", format: (v) => F.pct(v) },
          { key: "crossSellRate", label: "% Bán kèm", align: "right", format: (v) => F.pct(v) },
          { key: "onTimeRate", label: "% Đúng hẹn", align: "right", format: (v) => F.pct(v) },
          {
            key: "reworkRate",
            label: "% Làm lại",
            align: "right",
            render: (r) => {
              const ev = F.evalLowerIsBetter(r.reworkRate, T.reworkRate.goodMax, T.reworkRate.warnMax);
              return F.statusBadge(ev.level, F.pct(r.reworkRate, 2));
            }
          },
          { key: "backlogOrders", label: "Đơn tồn", align: "right", format: (v) => F.int(v) },
          { key: "overdueOrders", label: "Quá hạn", align: "right", format: (v) => F.int(v) }
        ]
      });
    }
  };
})(window);
