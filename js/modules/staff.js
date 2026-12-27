/**
 * Module 8: Nhan vien (Dinh bien, Nhan su thuc te, Nang suat/Tho & Nang suat chuan)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.staff = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;
      const T = TDMX.CONFIG.THRESHOLDS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const staff = E.getByStaff(filters);

      const hcEv = F.evalHigherIsBetter(s.headcountFillRate, T.headcountFillRate.good, T.headcountFillRate.warn);
      const prodEv = F.evalHigherIsBetter(s.productivityRate, 100, 90);

      const cards = [
        {
          label: "Định biên nhân sự",
          value: F.dec1(s.headcountPlan),
          tone: "cyan",
          badge: { type: "info", text: "Định biên giao" },
          sub: `Bình quân ${s.monthCount} tháng lọc`,
          subRight: `Chênh lệch: <strong>${F.dec1(s.headcountActual - s.headcountPlan)}</strong>`
        },
        {
          label: "Nhân sự thực tế",
          value: F.dec1(s.headcountActual),
          tone: hcEv.level,
          badge: { type: hcEv.level, text: `${F.pct(s.headcountFillRate)} định biên` },
          sub: `Thợ kỹ thuật đang vận hành`,
          subRight: hcEv.label
        },
        {
          label: "Năng suất / Thợ (Thực tế)",
          value: `${F.dec1(s.productivityPerStaff)}`,
          tone: prodEv.level,
          badge: { type: prodEv.level, text: `${F.pct(s.productivityRate)} chuẩn` },
          sub: `Đơn vị: <strong>đ.qđ / thợ / tháng</strong>`,
          subRight: `SL chuẩn: <strong>${F.int(s.stdQty)}</strong>`
        },
        {
          label: "Năng suất chuẩn (Mục tiêu)",
          value: `${F.dec1(s.stdProdTarget)}`,
          tone: "good",
          badge: { type: "info", text: "Định mức TĐMX" },
          sub: `Điều chỉnh theo mùa vụ`,
          subRight: `KTV đại diện: <strong>${staff.length}</strong>`
        }
      ];

      root.innerHTML = `
        <div class="callout-banner">
          <div>
            <strong>Công thức Năng suất chuẩn:</strong>
            <strong>Năng suất / Thợ</strong> = Sản lượng chuẩn quy đổi ÷ (Nhân sự thực tế × Số tháng).
            Mỗi hồ sơ KTV bên dưới đại diện cho nhóm thợ trực thuộc tại Tỉnh theo định biên thực tế.
          </div>
        </div>

        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Năng suất/Thợ Thực tế vs Năng suất chuẩn theo tháng</h3>
                <p class="panel-subtitle">Đơn quy đổi / thợ / tháng và tỷ lệ đáp ứng định biên</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="staff-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Top 10 Nhân viên Năng suất chuẩn cao nhất</h3>
                <p class="panel-subtitle">Xếp hạng theo sản lượng chuẩn quy đổi / thợ / tháng</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="staff-top-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card" id="staff-table"></div>
      `;

      TDMX.CHARTS.renderCombo(
        "staff-trend-chart",
        trend.map((t) => t.label),
        [
          {
            type: "bar",
            label: "Năng suất/Thợ thực tế (đ.qđ)",
            data: trend.map((t) => +t.productivityPerStaff.toFixed(1)),
            backgroundColor: C.blue,
            borderRadius: 4
          },
          {
            type: "line",
            label: "Năng suất chuẩn (Target)",
            data: trend.map((t) => +t.stdProdTarget.toFixed(1)),
            borderColor: C.emerald,
            borderDash: [5, 4],
            backgroundColor: "transparent",
            tension: 0.25
          }
        ],
        { beginAtZero: false }
      );

      const top10 = staff.slice().sort((a, b) => b.productivityPerStaff - a.productivityPerStaff).slice(0, 10);
      TDMX.CHARTS.renderBar(
        "staff-top-chart",
        top10.map((st) => `${st.staff_name} (${st.province_id})`),
        [
          {
            label: "Năng suất/Thợ (đ.qđ/tháng)",
            data: top10.map((st) => +st.productivityPerStaff.toFixed(1)),
            backgroundColor: C.cyan,
            borderRadius: 5
          }
        ],
        { horizontal: true }
      );

      TDMX.UI.mountTable("staff-table", {
        title: "Bảng hiệu suất chi tiết Nhân viên / Tổ KTV",
        subtitle: "Đầy đủ chỉ tiêu Sản lượng, Năng suất chuẩn, Doanh thu, Bán kèm và Chất lượng",
        searchPlaceholder: "Tìm tên nhân viên, mã NV, tỉnh...",
        exportFilename: "TDMX_BDDK_NhanVien.csv",
        defaultSortKey: "productivityPerStaff",
        defaultSortDir: "desc",
        rows: staff,
        columns: [
          { key: "staff_id", label: "Mã NV" },
          { key: "staff_name", label: "Họ và tên" },
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "role", label: "Vai trò" },
          { key: "actualQty", label: "SL thực tế", align: "right", format: (v) => F.int(v) },
          { key: "stdQty", label: "SL chuẩn", align: "right", format: (v) => F.int(v) },
          {
            key: "productivityPerStaff",
            label: "NS/Thợ",
            align: "right",
            render: (r) => {
              const ev = F.evalHigherIsBetter(r.productivityRate, 100, 88);
              return F.statusBadge(ev.level, `${F.dec1(r.productivityPerStaff)}`);
            }
          },
          { key: "totalRevenue", label: "Doanh thu", align: "right", format: (v) => F.compactCurrency(v) },
          { key: "crossSellRate", label: "% Bán kèm", align: "right", format: (v) => F.pct(v) },
          { key: "onTimeRate", label: "% Đúng hẹn", align: "right", format: (v) => F.pct(v) },
          { key: "csatAvg", label: "CSAT", align: "right", format: (v) => F.dec2(v) }
        ]
      });
    }
  };
})(window);
