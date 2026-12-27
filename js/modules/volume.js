/**
 * Module: Phan tich San luong thuc te (BDDK vs Khach le)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.volume = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const C = TDMX.CONFIG.COLORS;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const services = (E.getByService(filters) || []).slice().sort((a, b) => (b.qty || 0) - (a.qty || 0));
      const depts = (E.getByDeptGroup(filters) || []).slice().sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || ""), "vi")
      );
      const regions = (E.getByRegion ? E.getByRegion(filters) : []) || [];

      const totQty = s.actualQty || 0;
      const bddkQty = s.bddkQty || 0;
      const klQty = s.khachLeQty || 0;
      const bddkShare = totQty > 0 ? (bddkQty / totQty) * 100 : 0;
      const klShare = totQty > 0 ? (klQty / totQty) * 100 : 0;

      // 2.1. Tong quan san luong thuc te (Khong ke hoach, khong quy doi)
      const cards = [
        {
          label: "Tổng sản lượng thực tế",
          value: F.int(totQty),
          tone: "cyan",
          badge: { type: "info", text: "100% thực tế" },
          sub: `Đơn vị: <strong>Sản phẩm / Dịch vụ</strong>`,
          subRight: `Số tháng: <strong>${s.monthCount || 1}</strong>`
        },
        {
          label: "Sản lượng BDĐK",
          value: F.int(bddkQty),
          tone: "good",
          badge: { type: "good", text: `${F.pct(bddkShare)} tổng` },
          sub: `Bảo dưỡng định kỳ`,
          subRight: `Tỷ trọng: <strong>${F.pct(bddkShare)}</strong>`
        },
        {
          label: "Sản lượng Khách lẻ",
          value: F.int(klQty),
          tone: "warn",
          badge: { type: "warn", text: `${F.pct(klShare)} tổng` },
          sub: `Phục vụ khách hàng lẻ`,
          subRight: `Tỷ trọng: <strong>${F.pct(klShare)}</strong>`
        },
        {
          label: "Cơ cấu BDĐK / Khách lẻ",
          value: `${F.pct(bddkShare)} / ${F.pct(klShare)}`,
          tone: "info",
          badge: { type: "info", text: "Tỷ trọng nguồn" },
          sub: `BDĐK: <strong>${F.int(bddkQty)}</strong>`,
          subRight: `KL: <strong>${F.int(klQty)}</strong>`
        }
      ];

      root.innerHTML = `
        <div class="callout-banner">
          <div>
            <strong>Phân tích Sản lượng thực tế:</strong>
            Tập trung vào số lượng sản phẩm/dịch vụ thực tế, phân tách rõ hai nguồn <strong>BDĐK</strong> và <strong>Khách lẻ</strong> theo Sản phẩm, Phòng ban, Thời gian và Vùng/Kho.
          </div>
        </div>

        ${TDMX.UI.renderKpiGrid(cards, "kpi-grid kpi-grid-4")}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">2.2. Sản lượng theo Nhóm Sản phẩm (BDĐK vs Khách lẻ)</h3>
                <p class="panel-subtitle">Xếp hạng đóng góp sản lượng thực tế từng nhóm sản phẩm</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="vol-service-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">2.3. Sản lượng theo Phòng ban / Kênh kinh doanh</h3>
                <p class="panel-subtitle">Cơ cấu BDĐK và Khách lẻ theo 4 phòng ban (1.TD → 4.Siêu thị)</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="vol-dept-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Bảng xếp hạng Sản lượng theo Sản phẩm / Dịch vụ</h3>
              <p class="panel-subtitle">Chi tiết sản lượng BDĐK, Khách lẻ, tỷ trọng đóng góp và cơ cấu nội bộ từng sản phẩm</p>
            </div>
          </div>
          <div id="vol-service-table"></div>
        </div>

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">2.4. Xu hướng Sản lượng theo Thời gian</h3>
                <p class="panel-subtitle">Biến động sản lượng thực tế theo tháng (BDĐK vs Khách lẻ)</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="vol-trend-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">2.5. Phân bổ Sản lượng theo Vùng</h3>
                <p class="panel-subtitle">Tổng sản lượng thực tế phân tách BDĐK & Khách lẻ theo khu vực</p>
              </div>
            </div>
            <div class="chart-box">
              <canvas id="vol-region-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Chi tiết Sản lượng theo Phòng ban</h3>
                <p class="panel-subtitle">Tỷ trọng đóng góp của từng phòng ban vào tổng sản lượng</p>
              </div>
            </div>
            <div id="vol-dept-table"></div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Chi tiết Sản lượng theo Vùng</h3>
                <p class="panel-subtitle">Tỷ trọng đóng góp của từng vùng vào tổng sản lượng</p>
              </div>
            </div>
            <div id="vol-region-table"></div>
          </div>
        </div>
      `;

      // Chart 1: Product Group stacked bar
      TDMX.CHARTS.createChart("vol-service-chart", {
        type: "bar",
        data: {
          labels: services.map((x) => x.name),
          datasets: [
            {
              label: "BDĐK",
              data: services.map((x) => x.bddkQty || 0),
              backgroundColor: C.cyan || "#06b6d4",
              borderRadius: 4
            },
            {
              label: "Khách lẻ",
              data: services.map((x) => x.khachLeQty || 0),
              backgroundColor: C.amber || "#f59e0b",
              borderRadius: 4
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true },
            y: { stacked: true }
          }
        }
      });

      // Chart 2: Dept stacked bar
      TDMX.CHARTS.createChart("vol-dept-chart", {
        type: "bar",
        data: {
          labels: depts.map((x) => x.name),
          datasets: [
            {
              label: "BDĐK",
              data: depts.map((x) => x.bddkQty || 0),
              backgroundColor: C.cyan || "#06b6d4",
              borderRadius: 4
            },
            {
              label: "Khách lẻ",
              data: depts.map((x) => x.khachLeQty || 0),
              backgroundColor: C.amber || "#f59e0b",
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true },
            y: { stacked: true }
          }
        }
      });

      // Chart 3: Monthly trend
      TDMX.CHARTS.createChart("vol-trend-chart", {
        type: "bar",
        data: {
          labels: trend.map((t) => t.label),
          datasets: [
            {
              label: "BDĐK",
              data: trend.map((t) => t.bddkQty || 0),
              backgroundColor: C.cyan || "#06b6d4",
              borderRadius: 4
            },
            {
              label: "Khách lẻ",
              data: trend.map((t) => t.khachLeQty || 0),
              backgroundColor: C.amber || "#f59e0b",
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true },
            y: { stacked: true }
          }
        }
      });

      // Chart 4: Region
      const sortedRegions = regions.slice().sort((a, b) => (b.qty || 0) - (a.qty || 0));
      TDMX.CHARTS.createChart("vol-region-chart", {
        type: "bar",
        data: {
          labels: sortedRegions.map((r) => r.name),
          datasets: [
            {
              label: "BDĐK",
              data: sortedRegions.map((r) => r.bddkQty || 0),
              backgroundColor: C.cyan || "#06b6d4",
              borderRadius: 4
            },
            {
              label: "Khách lẻ",
              data: sortedRegions.map((r) => r.khachLeQty || 0),
              backgroundColor: C.amber || "#f59e0b",
              borderRadius: 4
            }
          ]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { stacked: true },
            y: { stacked: true }
          }
        }
      });

      // Table 1: Product ranking
      TDMX.UI.mountTable("vol-service-table", {
        columns: [
          { key: "rank", label: "Hạng", align: "center" },
          { key: "name", label: "Nhóm Sản phẩm / Dịch vụ" },
          { key: "bddkQty", label: "SL BDĐK", align: "right", format: (v) => F.int(v) },
          { key: "khachLeQty", label: "SL Khách lẻ", align: "right", format: (v) => F.int(v) },
          { key: "qty", label: "Tổng SL", align: "right", format: (v) => `<strong>${F.int(v)}</strong>` },
          { key: "shareTotal", label: "% Tổng SL", align: "right", format: (v) => F.pct(v) },
          { key: "splitPct", label: "Cơ cấu (BDĐK / KL)", align: "right" }
        ],
        rows: services.map((x, idx) => {
          const q = x.qty || 0;
          const b = x.bddkQty || 0;
          const k = x.khachLeQty || 0;
          const bPct = q > 0 ? (b / q) * 100 : 0;
          const kPct = q > 0 ? (k / q) * 100 : 0;
          return {
            rank: `#${idx + 1}`,
            name: x.name,
            bddkQty: b,
            khachLeQty: k,
            qty: q,
            shareTotal: totQty > 0 ? (q / totQty) * 100 : 0,
            splitPct: `${F.pct(bPct)} / ${F.pct(kPct)}`
          };
        })
      });

      // Table 2: Dept
      TDMX.UI.mountTable("vol-dept-table", {
        columns: [
          { key: "name", label: "Phòng ban / Kênh" },
          { key: "bddkQty", label: "SL BDĐK", align: "right", format: (v) => F.int(v) },
          { key: "khachLeQty", label: "SL Khách lẻ", align: "right", format: (v) => F.int(v) },
          { key: "qty", label: "Tổng SL", align: "right", format: (v) => `<strong>${F.int(v)}</strong>` },
          { key: "shareTotal", label: "% Đóng góp", align: "right", format: (v) => F.pct(v) }
        ],
        rows: depts.map((d) => ({
          name: d.name,
          bddkQty: d.bddkQty || 0,
          khachLeQty: d.khachLeQty || 0,
          qty: d.qty || 0,
          shareTotal: totQty > 0 ? ((d.qty || 0) / totQty) * 100 : 0
        }))
      });

      // Table 3: Region
      TDMX.UI.mountTable("vol-region-table", {
        columns: [
          { key: "name", label: "Vùng" },
          { key: "bddkQty", label: "SL BDĐK", align: "right", format: (v) => F.int(v) },
          { key: "khachLeQty", label: "SL Khách lẻ", align: "right", format: (v) => F.int(v) },
          { key: "qty", label: "Tổng SL", align: "right", format: (v) => `<strong>${F.int(v)}</strong>` },
          { key: "shareTotal", label: "% Đóng góp", align: "right", format: (v) => F.pct(v) }
        ],
        rows: sortedRegions.map((r) => ({
          name: r.name,
          bddkQty: r.bddkQty || 0,
          khachLeQty: r.khachLeQty || 0,
          qty: r.qty || 0,
          shareTotal: totQty > 0 ? ((r.qty || 0) / totQty) * 100 : 0
        }))
      });
    }
  };
})(window);
