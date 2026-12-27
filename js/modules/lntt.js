/**
 * Module: LNTT (Loi nhuan truoc thue = Doanh thu - Chi phi)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  TDMX.MODULES.lntt = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;

      const s = E.getSummary(filters);
      const regions = E.getByRegion(filters);
      const services = E.getByService(filters);

      const lntt = (s.totalRevenue || 0) - (s.totalCost || 0);
      const lnttPct = s.totalRevenue > 0 ? (lntt / s.totalRevenue) * 100 : 0;
      const lnttEval = F.evalHigherIsBetter(lnttPct, 25, 15);

      const kpiCards = [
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
          sub: `Tổng CP: <strong>${F.currency(s.totalCost)}</strong>`,
          subRight: ``
        },
        {
          label: "LNTT (Doanh thu - Chi phí)",
          value: F.compactCurrency(lntt),
          tone: lnttEval.level,
          badge: { type: lnttEval.level, text: `%LNTT ${F.pct(lnttPct)}` },
          sub: `Chi tiết: <strong>${F.currency(lntt)}</strong>`,
          subRight: ``
        },
        {
          label: "%LNTT (LNTT / Doanh thu)",
          value: F.pct(lnttPct),
          tone: lnttEval.level,
          badge: { type: lnttEval.level, text: lnttEval.label },
          sub: `LNTT: <strong>${F.compactCurrency(lntt)}</strong>`,
          subRight: `DT: <strong>${F.compactCurrency(s.totalRevenue)}</strong>`
        }
      ];

      const regionRows = regions.map((r) => {
        const rLntt = (r.revenue || 0) - (r.cost || 0);
        const rPct = r.revenue > 0 ? (rLntt / r.revenue) * 100 : 0;
        return {
          name: r.region,
          qty: r.actualQty,
          revenue: r.revenue,
          cost: r.cost || 0,
          lntt: rLntt,
          lnttPct: rPct
        };
      });

      const serviceRows = services.map((sv) => {
        const svLntt = (sv.revenue || 0) - (sv.cost || 0);
        const svPct = sv.revenue > 0 ? (svLntt / sv.revenue) * 100 : 0;
        return {
          name: sv.service,
          qty: sv.actualQty,
          revenue: sv.revenue,
          cost: sv.cost || 0,
          lntt: svLntt,
          lnttPct: svPct
        };
      });

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(kpiCards)}
        <div class="grid-2" style="margin-top: 16px;">
          <div class="card">
            <div class="card-header"><h3>LNTT theo Vùng</h3></div>
            <div class="card-body" id="lntt-region-table"></div>
          </div>
          <div class="card">
            <div class="card-header"><h3>LNTT theo Nhóm dịch vụ</h3></div>
            <div class="card-body" id="lntt-service-table"></div>
          </div>
        </div>
      `;

      const cols = (firstLabel) => [
        { key: "name", label: firstLabel },
        { key: "qty", label: "Sản lượng", align: "right", format: (v) => F.int(v) },
        { key: "revenue", label: "Doanh thu", align: "right", format: (v) => F.currency(v) },
        { key: "cost", label: "Chi phí", align: "right", format: (v) => F.currency(v) },
        { key: "lntt", label: "LNTT", align: "right", format: (v) => `<strong>${F.currency(v)}</strong>` },
        { key: "lnttPct", label: "%LNTT", align: "right", format: (v) => F.pct(v) }
      ];

      TDMX.UI.mountTable("lntt-region-table", { columns: cols("Vùng"), rows: regionRows });
      TDMX.UI.mountTable("lntt-service-table", { columns: cols("Nhóm dịch vụ"), rows: serviceRows });
    }
  };
})(window);
