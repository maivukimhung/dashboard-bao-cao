/**
 * Module: Tong quan (2 Tang: Tang 1 Tong quan BDDK, Tang 2 Phan tich theo Phong ban)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  const DEPT_META = [
    { key: "1.TD", name: "1.TD — Tổng đài" },
    { key: "2.TDMX", name: "2.TDMX — Kênh Thợ DMX" },
    { key: "3. Webapponline", alt: "3.Webapponline", name: "3.Webapponline — Kênh trực tuyến" },
    { key: "4. Siêu thị", alt: "4.Siêu thị", name: "4.Siêu thị — Kênh siêu thị" }
  ];

  TDMX.MODULES.overview = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;

      const s = E.getSummary(filters);
      const trend = E.getMonthlyTrend(filters);
      const deptGroups = E.getByDeptGroup(filters);

      const lntt = (s.totalRevenue || 0) - (s.totalCost || 0);
      const lnttPct = s.totalRevenue > 0 ? (lntt / s.totalRevenue) * 100 : 0;
      const lnttEval = F.evalHigherIsBetter(lnttPct, 25, 15);

      const bddkLntt = (s.bddkRevenue || 0) - (s.bddkCost || 0);
      const klLntt = (s.crossSellRevenue || 0) - (s.khachLeCost || 0);

      // Tang 1: 4 chi tieu chinh (Thuc te + tach BDDK / Khach le)
      const kpiCards = [
        {
          label: "Sản lượng",
          value: F.int(s.actualQty),
          tone: "cyan",
          badge: { type: "info", text: s.planQty > 0 ? `${F.pct(s.completionRate)} KH` : "Tổng SL" },
          sub: `BDĐK: <strong>${F.int(s.bddkQty)}</strong>`,
          subRight: `Khách lẻ: <strong>${F.int(s.khachLeQty)}</strong>`
        },
        {
          label: "Doanh thu",
          value: F.compactCurrency(s.totalRevenue),
          tone: "cyan",
          badge: { type: "info", text: "Tổng DT" },
          sub: `BDĐK: <strong>${F.compactCurrency(s.bddkRevenue)}</strong>`,
          subRight: `Khách lẻ: <strong>${F.compactCurrency(s.crossSellRevenue)}</strong>`
        },
        {
          label: "Chi phí",
          value: F.compactCurrency(s.totalCost),
          tone: "warn",
          badge: { type: "warn", text: `CP/DT ${F.pct(s.costToRevenueRate)}` },
          sub: `BDĐK: <strong>${F.compactCurrency(s.bddkCost)}</strong>`,
          subRight: `Khách lẻ: <strong>${F.compactCurrency(s.khachLeCost)}</strong>`
        },
        {
          label: "LNTT (Doanh thu - Chi phí)",
          value: F.compactCurrency(lntt),
          tone: lnttEval.level,
          badge: { type: lnttEval.level, text: `Biên ${F.pct(lnttPct)}` },
          sub: `BDĐK: <strong>${F.compactCurrency(bddkLntt)}</strong>`,
          subRight: `Khách lẻ: <strong>${F.compactCurrency(klLntt)}</strong>`
        }
      ];

      // Co cau dong gop theo phong ban
      const contribRows = deptGroups.map((d) => ({
        deptGroup: d.deptGroup,
        qty: d.qty,
        qtyShare: s.actualQty > 0 ? (d.qty / s.actualQty) * 100 : 0,
        rev: d.rev,
        revShare: s.totalRevenue > 0 ? (d.rev / s.totalRevenue) * 100 : 0,
        cost: d.cost,
        costShare: s.totalCost > 0 ? (d.cost / s.totalCost) * 100 : 0,
        lntt: d.lntt,
        lnttShare: lntt !== 0 ? (d.lntt / lntt) * 100 : 0,
        lnttPct: d.lnttPct
      }));

      // Tang 2: 4 the phong ban
      const findDept = (meta) =>
        deptGroups.find((d) => d.deptGroup === meta.key || (meta.alt && d.deptGroup === meta.alt)) || {
          deptGroup: meta.key,
          qty: 0, rev: 0, cost: 0, lntt: 0, lnttPct: 0,
          bddkQty: 0, khachLeQty: 0, bddkRev: 0, khachLeRev: 0,
          bddkCost: 0, khachLeCost: 0, bddkLntt: 0, khachLeLntt: 0
        };

      const deptCardsHtml = DEPT_META.map((meta) => {
        const d = findDept(meta);
        const ev = F.evalHigherIsBetter(d.lnttPct, 25, 15);
        return `
          <div class="card">
            <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
              <h3>${meta.name}</h3>
              ${F.statusBadge(ev.level, `Biên LNTT ${F.pct(d.lnttPct)}`)}
            </div>
            <div class="card-body" style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">
              <div>
                <div style="color:var(--text-muted);font-size:12px;">Sản lượng</div>
                <div style="font-size:18px;font-weight:700;">${F.int(d.qty)}</div>
                <div style="font-size:11px;color:var(--text-muted);">BDĐK: ${F.int(d.bddkQty)} | KL: ${F.int(d.khachLeQty)}</div>
              </div>
              <div>
                <div style="color:var(--text-muted);font-size:12px;">Doanh thu</div>
                <div style="font-size:18px;font-weight:700;">${F.compactCurrency(d.rev)}</div>
                <div style="font-size:11px;color:var(--text-muted);">BDĐK: ${F.compactCurrency(d.bddkRev)} | KL: ${F.compactCurrency(d.khachLeRev)}</div>
              </div>
              <div>
                <div style="color:var(--text-muted);font-size:12px;">Chi phí</div>
                <div style="font-size:18px;font-weight:700;">${F.compactCurrency(d.cost)}</div>
                <div style="font-size:11px;color:var(--text-muted);">BDĐK: ${F.compactCurrency(d.bddkCost)} | KL: ${F.compactCurrency(d.khachLeCost)}</div>
              </div>
              <div>
                <div style="color:var(--text-muted);font-size:12px;">LNTT</div>
                <div style="font-size:18px;font-weight:700;color:#10B981;">${F.compactCurrency(d.lntt)}</div>
                <div style="font-size:11px;color:var(--text-muted);">BDĐK: ${F.compactCurrency(d.bddkLntt)} | KL: ${F.compactCurrency(d.khachLeLntt)}</div>
              </div>
            </div>
          </div>
        `;
      }).join("");

      root.innerHTML = `
        <div class="section-label" style="margin-bottom:8px;font-weight:700;color:var(--text-muted);text-transform:uppercase;font-size:12px;">
          Tầng 1 — Tổng quan hoạt động kinh doanh BDĐK
        </div>
        ${TDMX.UI.renderKpiGrid(kpiCards)}

        <div class="grid-2" style="margin-top:16px;">
          <div class="card">
            <div class="card-header"><h3>Xu hướng Sản lượng, Doanh thu, Chi phí &amp; LNTT theo tháng</h3></div>
            <div class="card-body" style="height:280px;"><canvas id="overview-trend-chart"></canvas></div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Cơ cấu đóng góp theo Phòng ban</h3></div>
            <div class="card-body" id="overview-dept-table"></div>
          </div>
        </div>

        <div class="section-label" style="margin:20px 0 8px;font-weight:700;color:var(--text-muted);text-transform:uppercase;font-size:12px;">
          Tầng 2 — Phân tích kết quả theo Vùng và Tỉnh
        </div>
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><h3>Chi tiết theo Vùng</h3></div>
            <div class="card-body" id="overview-region-table"></div>
          </div>
          <div class="card">
            <div class="card-header"><h3>Chi tiết theo Tỉnh</h3></div>
            <div class="card-body" id="overview-province-table"></div>
          </div>
        </div>
      `;

      // Render bang co cau dong gop
      TDMX.UI.mountTable("overview-dept-table", {
        columns: [
          { key: "deptGroup", label: "Phòng ban" },
          { key: "qty", label: "Sản lượng", align: "right", render: (r) => `<div><strong>${F.int(r.qty)}</strong></div><div style="font-size:11px;color:var(--text-muted);">${F.int(r.bddkQty)} / ${F.int(r.khachLeQty)}</div>` },
          { key: "revShare", label: "Doanh thu (% DT)", align: "right", render: (r) => `<div><strong>${F.compactCurrency(r.rev)}</strong> (${F.pct(r.revShare)})</div><div style="font-size:11px;color:var(--text-muted);">${F.compactCurrency(r.bddkRev)} / ${F.compactCurrency(r.khachLeRev)}</div>` },
          { key: "costShare", label: "Chi phí (% CP)", align: "right", render: (r) => `<div><strong>${F.compactCurrency(r.cost)}</strong> (${F.pct(r.costShare)})</div><div style="font-size:11px;color:var(--text-muted);">${F.compactCurrency(r.bddkCost)} / ${F.compactCurrency(r.khachLeCost)}</div>` },
          { key: "lntt", label: "LNTT", align: "right", render: (r) => `<div><strong>${F.compactCurrency(r.lntt)}</strong></div><div style="font-size:11px;color:var(--text-muted);">${F.compactCurrency(r.bddkLntt)} / ${F.compactCurrency(r.khachLeLntt)}</div>` },
          { key: "lnttPct", label: "Biên LNTT", align: "right", format: (v) => F.pct(v) }
        ],
        rows: deptGroups.map((d) => ({
          ...d,
          revShare: s.totalRevenue > 0 ? (d.rev / s.totalRevenue) * 100 : 0,
          costShare: s.totalCost > 0 ? (d.cost / s.totalCost) * 100 : 0
        }))
      });

      // Render bang Tang 2: Vung & Tinh
      const filteredRows = E.getFilteredCube ? E.getFilteredCube(filters) : [];
      const regMap = new Map();
      const provMap = new Map();
      filteredRows.forEach((r) => {
        const regKey = r.vung || "Khác";
        if (!regMap.has(regKey)) {
          regMap.set(regKey, { name: regKey, qty: 0, bddkQty: 0, khachLeQty: 0, rev: 0, bddkRev: 0, khachLeRev: 0, cost: 0, bddkCost: 0, khachLeCost: 0 });
        }
        const reg = regMap.get(regKey);
        reg.qty += r.qty || 0;
        reg.rev += r.rev || 0;
        reg.cost += r.cost || 0;
        if (r.loai_ghi_nhan === "BDĐK") {
          reg.bddkQty += r.qty || 0;
          reg.bddkRev += r.rev || 0;
          reg.bddkCost += r.cost || 0;
        } else {
          reg.khachLeQty += r.qty || 0;
          reg.khachLeRev += r.rev || 0;
          reg.khachLeCost += r.cost || 0;
        }

        const key = r.tinh || "Khác";
        if (!provMap.has(key)) {
          provMap.set(key, { name: key, qty: 0, bddkQty: 0, khachLeQty: 0, rev: 0, bddkRev: 0, khachLeRev: 0, cost: 0, bddkCost: 0, khachLeCost: 0 });
        }
        const p = provMap.get(key);
        p.qty += r.qty || 0;
        p.rev += r.rev || 0;
        p.cost += r.cost || 0;
        if (r.loai_ghi_nhan === "BDĐK") {
          p.bddkQty += r.qty || 0;
          p.bddkRev += r.rev || 0;
          p.bddkCost += r.cost || 0;
        } else {
          p.khachLeQty += r.qty || 0;
          p.khachLeRev += r.rev || 0;
          p.khachLeCost += r.cost || 0;
        }
      });
      const regionRows = Array.from(regMap.values()).sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || ""), "vi")
      );
      const provRows = Array.from(provMap.values()).sort((a, b) => (b.rev || 0) - (a.rev || 0));

      const geoCols = (label) => [
        { key: "name", label },
        { key: "qty", label: "Sản lượng", align: "right", render: (r) => `<div><strong>${F.int(r.qty)}</strong></div><div style="font-size:11px;color:var(--text-muted);">${F.int(r.bddkQty || 0)} / ${F.int(r.khachLeQty || 0)}</div>` },
        { key: "rev", label: "Doanh thu (% DT)", align: "right", render: (r) => `<div><strong>${F.compactCurrency(r.rev)}</strong> (${F.pct(s.totalRevenue > 0 ? (r.rev / s.totalRevenue) * 100 : 0)})</div><div style="font-size:11px;color:var(--text-muted);">${F.compactCurrency(r.bddkRev || 0)} / ${F.compactCurrency(r.khachLeRev || 0)}</div>` },
        { key: "cost", label: "Chi phí", align: "right", render: (r) => `<div><strong>${F.compactCurrency(r.cost)}</strong></div><div style="font-size:11px;color:var(--text-muted);">${F.compactCurrency(r.bddkCost || 0)} / ${F.compactCurrency(r.khachLeCost || 0)}</div>` },
        { key: "lntt", label: "LNTT", align: "right", render: (r) => `<div><strong>${F.compactCurrency(r.lntt)}</strong></div><div style="font-size:11px;color:var(--text-muted);">${F.compactCurrency((r.bddkRev || 0) - (r.bddkCost || 0))} / ${F.compactCurrency((r.khachLeRev || 0) - (r.khachLeCost || 0))}</div>` },
        { key: "lnttPct", label: "Biên LNTT", align: "right", render: (r) => F.pct(r.lnttPct) }
      ];

      TDMX.UI.mountTable("overview-region-table", {
        columns: geoCols("Vùng"),
        rows: regionRows.map((r) => {
          const lntt = (r.rev || 0) - (r.cost || 0);
          return { ...r, lntt, lnttPct: r.rev > 0 ? (lntt / r.rev) * 100 : 0 };
        })
      });

      TDMX.UI.mountTable("overview-province-table", {
        columns: geoCols("Tỉnh"),
        rows: provRows.map((r) => {
          const lntt = (r.rev || 0) - (r.cost || 0);
          return { ...r, lntt, lnttPct: r.rev > 0 ? (lntt / r.rev) * 100 : 0 };
        })
      });

      // Render bieu do xu huong theo thang
      const canvas = document.getElementById("overview-trend-chart");
      if (canvas && global.Chart && trend.length > 0) {
        const labels = trend.map((t) => t.label || `${t.month}/${t.year}`);
        const dtData = trend.map((t) => Math.round((t.totalRevenue || 0) / 1e6));
        const cpData = trend.map((t) => Math.round((t.totalCost || 0) / 1e6));
        const lnData = trend.map((t) => Math.round(((t.totalRevenue || 0) - (t.totalCost || 0)) / 1e6));
        const slData = trend.map((t) => t.actualQty || 0);

        new global.Chart(canvas.getContext("2d"), {
          type: "bar",
          data: {
            labels,
            datasets: [
              { label: "Doanh thu (tr đ)", data: dtData, backgroundColor: "#06B6D4", yAxisID: "y" },
              { label: "Chi phí (tr đ)", data: cpData, backgroundColor: "#F59E0B", yAxisID: "y" },
              { label: "LNTT (tr đ)", data: lnData, backgroundColor: "#10B981", yAxisID: "y" },
              { label: "Sản lượng", data: slData, type: "line", borderColor: "#6366F1", tension: 0.3, yAxisID: "y1" }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { beginAtZero: true, title: { display: true, text: "Triệu đồng" } },
              y1: { position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: "Sản lượng" } }
            }
          }
        });
      }
    }
  };
})(window);
