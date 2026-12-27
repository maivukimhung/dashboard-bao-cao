/**
 * Module 2: Chat luong (Dung hen, FCR 1 lan dut diem, Bao hanh/Lam lai, CSAT, SLA)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.quality = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;
      const T = TDMX.CONFIG.THRESHOLDS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const provinces = E.getByProvince(filters);

      const onTimeEv = F.evalHigherIsBetter(s.onTimeRate, T.onTimeRate.good, T.onTimeRate.warn);
      const fcrEv = F.evalHigherIsBetter(s.fcrRate, T.fcrRate.good, T.fcrRate.warn);
      const reworkEv = F.evalLowerIsBetter(s.reworkRate, T.reworkRate.goodMax, T.reworkRate.warnMax);
      const csatEv = F.evalHigherIsBetter(s.csatAvg, T.csat.good, T.csat.warn);
      const slaEv = F.evalHigherIsBetter(s.slaRate, T.slaRate.good, T.slaRate.warn);

      const cards = [
        {
          label: "Tỷ lệ đúng hẹn",
          value: F.pct(s.onTimeRate),
          tone: onTimeEv.level,
          badge: { type: onTimeEv.level, text: onTimeEv.label },
          sub: `Đạt hẹn: <strong>${F.int(s.onTimeOrders)}</strong>`,
          subRight: `Mục tiêu ≥ ${F.pct(T.onTimeRate.good, 0)}`
        },
        {
          label: "Xử lý 1 lần dứt điểm (FCR)",
          value: F.pct(s.fcrRate),
          tone: fcrEv.level,
          badge: { type: fcrEv.level, text: fcrEv.label },
          sub: `Số ca FCR: <strong>${F.int(s.fcrOrders)}</strong>`,
          subRight: `Mục tiêu ≥ ${F.pct(T.fcrRate.good, 0)}`
        },
        {
          label: "Bảo hành / Làm lại",
          value: F.pct(s.reworkRate, 2),
          tone: reworkEv.level,
          badge: { type: reworkEv.level, text: reworkEv.label },
          sub: `Số ca làm lại: <strong>${F.int(s.reworkOrders)}</strong>`,
          subRight: `Ngưỡng ≤ ${F.pct(T.reworkRate.goodMax)}`
        },
        {
          label: "Điểm hài lòng (CSAT)",
          value: `${F.dec2(s.csatAvg)} / 5.0`,
          tone: csatEv.level,
          badge: { type: csatEv.level, text: csatEv.label },
          sub: `Kiểm tra: <strong>${F.int(s.inspectedOrders)}</strong> ca`,
          subRight: `Mục tiêu ≥ ${F.dec1(T.csat.good)}`
        },
        {
          label: "Tỷ lệ đạt SLA",
          value: F.pct(s.slaRate),
          tone: slaEv.level,
          badge: { type: slaEv.level, text: slaEv.label },
          sub: `Đạt SLA: <strong>${F.int(s.slaMet)}/${F.int(s.slaTotal)}</strong>`,
          subRight: `Mục tiêu ≥ ${F.pct(T.slaRate.good, 0)}`
        }
      ];

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(cards, "kpi-grid kpi-grid-5")}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Xu hướng Đúng hẹn & Xử lý 1 lần dứt điểm (FCR)</h3>
                <p class="panel-subtitle">Theo dõi sự ổn định chất lượng phục vụ qua các tháng (%)</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="qual-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Tỷ lệ Bảo hành / Làm lại theo Tỉnh (%)</h3>
                <p class="panel-subtitle">Nhận diện các tỉnh có tỷ lệ bảo hành lại vượt ngưỡng chuẩn (${F.pct(T.reworkRate.warnMax)})</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="qual-rework-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="qual-table"></div>
      `;

      TDMX.CHARTS.renderLine(
        "qual-trend-chart",
        trend.map((t) => t.label),
        [
          {
            label: "Đúng hẹn (%)",
            data: trend.map((t) => +t.onTimeRate.toFixed(2)),
            borderColor: C.blue,
            backgroundColor: "rgba(59, 130, 246, 0.16)",
            fill: true,
            tension: 0.3
          },
          {
            label: "1 lần dứt điểm - FCR (%)",
            data: trend.map((t) => +t.fcrRate.toFixed(2)),
            borderColor: C.emerald,
            backgroundColor: "transparent",
            tension: 0.3
          },
          {
            label: "Đạt SLA (%)",
            data: trend.map((t) => +t.slaRate.toFixed(2)),
            borderColor: C.cyan,
            borderDash: [5, 4],
            backgroundColor: "transparent",
            tension: 0.3
          }
        ],
        {
          beginAtZero: false,
          yTickFormatter: (v) => `${v}%`
        }
      );

      const sortedRework = provinces.slice().sort((a, b) => b.reworkRate - a.reworkRate);
      TDMX.CHARTS.renderBar(
        "qual-rework-chart",
        sortedRework.map((p) => p.province_name),
        [
          {
            label: "Tỷ lệ bảo hành / làm lại (%)",
            data: sortedRework.map((p) => +p.reworkRate.toFixed(2)),
            backgroundColor: sortedRework.map((p) =>
              p.reworkRate > T.reworkRate.warnMax
                ? C.rose
                : p.reworkRate > T.reworkRate.goodMax
                ? C.amber
                : C.emerald
            ),
            borderRadius: 5
          }
        ],
        {
          horizontal: true,
          yTickFormatter: (v) => `${v}%`
        }
      );

      TDMX.UI.mountTable("qual-table", {
        title: "Chi tiết chỉ số Chất lượng & Bảo hành theo Tỉnh",
        subtitle: "Sắp xếp theo tỷ lệ bảo hành/làm lại hoặc điểm CSAT",
        exportFilename: "TDMX_BDDK_ChatLuong_Tinh.csv",
        defaultSortKey: "reworkRate",
        defaultSortDir: "desc",
        rows: provinces,
        columns: [
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "region_name", label: "Vùng" },
          { key: "inspectedOrders", label: "Số ca kiểm soát", align: "right", format: (v) => F.int(v) },
          {
            key: "onTimeRate",
            label: "% Đúng hẹn",
            align: "right",
            render: (r) => {
              const ev = F.evalHigherIsBetter(r.onTimeRate, T.onTimeRate.good, T.onTimeRate.warn);
              return F.statusBadge(ev.level, F.pct(r.onTimeRate));
            }
          },
          { key: "fcrRate", label: "% FCR", align: "right", format: (v) => F.pct(v) },
          { key: "reworkOrders", label: "Ca làm lại", align: "right", format: (v) => F.int(v) },
          {
            key: "reworkRate",
            label: "% Bảo hành lại",
            align: "right",
            render: (r) => {
              const ev = F.evalLowerIsBetter(r.reworkRate, T.reworkRate.goodMax, T.reworkRate.warnMax);
              return F.statusBadge(ev.level, F.pct(r.reworkRate, 2));
            }
          },
          { key: "csatAvg", label: "CSAT (/5.0)", align: "right", format: (v) => F.dec2(v) },
          { key: "slaRate", label: "% SLA", align: "right", format: (v) => F.pct(v) }
        ]
      });
    }
  };
})(window);
