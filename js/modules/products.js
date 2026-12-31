/**
 * Module: San pham (Phan tich San luong, Doanh thu, Chi phi & LNTT theo Loai ghi nhan & Nhom)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  function fmtNum(v) {
    return Number(v || 0).toLocaleString("vi-VN");
  }

  function render(container, filters) {
    const rows = TDMX.ENGINE.filterCube(filters);
    const agg = new Map();

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.flag !== "TÍNH") continue;
      const loai = r.loai_ghi_nhan || "KHÁC";
      let nhom = r.group_sp || "KHÁC";
      if (nhom === "TLLN" && r.core_bucket) {
        nhom = `TLLN - ${r.core_bucket}`;
      }
      const key = `${loai}|||${nhom}`;
      let b = agg.get(key);
      if (!b) {
        b = { loai, nhom, qty: 0, rev: 0, cost: 0 };
        agg.set(key, b);
      }
      b.qty += Number(r.qty || 0);
      b.rev += Number(r.rev || 0);
      b.cost += Number(r.cost || 0);
    }

    const ORDER_MAP = { VSML: 1, TLLN: 2, VSMG: 3, VSK: 4 };
    function getSortWeight(nhom) {
      if (nhom === "VSML") return [1, 0];
      if (nhom === "TLLN") return [2, 0];
      if (nhom.startsWith("TLLN - ")) {
        const sub = nhom.slice(7);
        if (sub === ">10 lõi") return [2, 99];
        const m = sub.match(/^(\d+)/);
        return [2, m ? Number(m[1]) : 50];
      }
      if (nhom === "VSMG") return [3, 0];
      if (nhom === "VSK") return [4, 0];
      return [99, 0];
    }

    const list = Array.from(agg.values()).sort((a, b) => {
      if (a.loai !== b.loai) return a.loai.localeCompare(b.loai, "vi");
      const wa = getSortWeight(a.nhom);
      const wb = getSortWeight(b.nhom);
      if (wa[0] !== wb[0]) return wa[0] - wb[0];
      if (wa[1] !== wb[1]) return wa[1] - wb[1];
      return b.rev - a.rev;
    });

    let totQty = 0, totRev = 0, totCost = 0;
    let bddkQty = 0, klQty = 0, bddkOrd = 0, klOrd = 0;
    const byMonth = new Map();
    const byDept = new Map();
    const byGroupCs = new Map();
    const byRegionCs = new Map();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.flag !== "TÍNH") continue;
      const q = Number(r.qty || 0);
      const o = Number(r.orders !== undefined ? r.orders : r.rows || 0);
      const cs = Number(r.cs_orders !== undefined ? r.cs_orders : (r.loai_ghi_nhan === "KHÁCH LẺ" ? r.rows : 0));
      const mo = Number(r.month || 0);
      const pb = r.group_pb || "CHƯA MAPPING";
      const gsp = r.group_sp || "KHÁC";
      const vung = r.vung || "CHƯA MAPPING";
      byDept.set(pb, (byDept.get(pb) || 0) + o);
      let gc = byGroupCs.get(gsp);
      if (!gc) {
        gc = { grp: gsp, bddkOrd: 0, csOrd: 0 };
        byGroupCs.set(gsp, gc);
      }
      gc.bddkOrd += Number(r.bddk_worker_orders || 0);
      gc.csOrd += cs;
      let rc = byRegionCs.get(vung);
      if (!rc) {
        rc = { vung, bddkOrd: 0, csOrd: 0 };
        byRegionCs.set(vung, rc);
      }
      rc.bddkOrd += Number(r.bddk_worker_orders || 0);
      rc.csOrd += cs;
      let mb = byMonth.get(mo);
      if (!mb) {
        mb = { bOrd: 0, kOrd: 0, bQty: 0, kQty: 0 };
        byMonth.set(mo, mb);
      }
      if (r.loai_ghi_nhan === "BDĐK") {
        bddkQty += q;
        bddkOrd += o;
        mb.bQty += q;
        mb.bOrd += o;
      } else if (r.loai_ghi_nhan === "KHÁCH LẺ") {
        klQty += q;
        klOrd += o;
        mb.kQty += q;
        mb.kOrd += o;
      }
    }
    const monthsSorted = Array.from(byMonth.keys()).sort((a, b) => a - b);
    list.forEach((x) => {
      totQty += x.qty;
      totRev += x.rev;
      totCost += x.cost;
    });
    const totLntt = totRev - totCost;

    const bodyRows = list
      .map((x) => {
        const lntt = x.rev - x.cost;
        const pct = x.rev > 0 ? ((lntt / x.rev) * 100).toFixed(1) : "0.0";
        return `
          <tr>
            <td><strong>${x.loai}</strong></td>
            <td>${x.nhom}</td>
            <td style="text-align:right">${fmtNum(Math.round(x.qty))}</td>
            <td style="text-align:right">${fmtNum(Math.round(x.rev))} đ</td>
            <td style="text-align:right">${fmtNum(Math.round(x.cost))} đ</td>
            <td style="text-align:right; color:${lntt >= 0 ? "var(--good, #16a34a)" : "var(--bad, #dc2626)"}"><strong>${fmtNum(Math.round(lntt))} đ</strong></td>
            <td style="text-align:right">${pct}%</td>
          </tr>
        `;
      })
      .join("");

    const curGroup = filters.productGroup || "ALL";
    const groupOpts = [
      { v: "ALL", l: "Tất cả nhóm" },
      { v: "VSML", l: "VSML" },
      { v: "TLLN", l: "TLLN" },
      { v: "VSMG", l: "VSMG" },
      { v: "VSK", l: "VSK" }
    ]
      .map((o) => `<option value="${o.v}" ${curGroup === o.v ? "selected" : ""}>${o.l}</option>`)
      .join("");

    const csGroupsList = ["VSML", "TLLN", "VSMG", "VSK"]
      .filter((g) => byGroupCs.has(g))
      .map((g) => byGroupCs.get(g));
    const totCsBddkOrd = csGroupsList.reduce((s, gc) => s + gc.bddkOrd, 0);
    const totCsOrd = csGroupsList.reduce((s, gc) => s + gc.csOrd, 0);
    const totCsRate = totCsBddkOrd > 0 ? ((totCsOrd / totCsBddkOrd) * 100).toFixed(1) : "0.0";
    const csTotalRow = csGroupsList.length > 0
      ? `<tr style="background:rgba(59,130,246,0.14); border-bottom:2px solid rgba(148,163,184,0.35); font-weight:700;"><td>Tổng</td><td style="text-align:right">${fmtNum(Math.round(totCsBddkOrd))}</td><td style="text-align:right">${fmtNum(Math.round(totCsOrd))}</td><td style="text-align:right">${totCsRate}%</td></tr>`
      : "";
    const csGroupRows = csTotalRow + csGroupsList
      .map((gc) => {
        const rate = gc.bddkOrd > 0 ? ((gc.csOrd / gc.bddkOrd) * 100).toFixed(1) : "0.0";
        return `<tr><td><strong>${gc.grp}</strong></td><td style="text-align:right">${fmtNum(Math.round(gc.bddkOrd))}</td><td style="text-align:right">${fmtNum(Math.round(gc.csOrd))}</td><td style="text-align:right">${rate}%</td></tr>`;
      })
      .join("");

    const csRegionsList = Array.from(byRegionCs.values())
      .sort((a, b) => {
        const na = (String(a.vung).match(/\d+/) || [])[0];
        const nb = (String(b.vung).match(/\d+/) || [])[0];
        if (na && nb) return Number(na) - Number(nb);
        if (na) return -1;
        if (nb) return 1;
        return String(a.vung).localeCompare(String(b.vung), "vi");
      });
    const totCsRegBddkOrd = csRegionsList.reduce((s, rc) => s + rc.bddkOrd, 0);
    const totCsRegOrd = csRegionsList.reduce((s, rc) => s + rc.csOrd, 0);
    const totCsRegRate = totCsRegBddkOrd > 0 ? ((totCsRegOrd / totCsRegBddkOrd) * 100).toFixed(1) : "0.0";
    const csRegionTotalRow = csRegionsList.length > 0
      ? `<tr style="background:rgba(59,130,246,0.14); border-bottom:2px solid rgba(148,163,184,0.35); font-weight:700;"><td>Tổng</td><td style="text-align:right">${fmtNum(Math.round(totCsRegBddkOrd))}</td><td style="text-align:right">${fmtNum(Math.round(totCsRegOrd))}</td><td style="text-align:right">${totCsRegRate}%</td></tr>`
      : "";
    const csRegionRows = csRegionTotalRow + csRegionsList
      .map((rc) => {
        const rate = rc.bddkOrd > 0 ? ((rc.csOrd / rc.bddkOrd) * 100).toFixed(1) : "0.0";
        return `<tr><td><strong>${rc.vung}</strong></td><td style="text-align:right">${fmtNum(Math.round(rc.bddkOrd))}</td><td style="text-align:right">${fmtNum(Math.round(rc.csOrd))}</td><td style="text-align:right">${rate}%</td></tr>`;
      })
      .join("");

    container.innerHTML = `
      <style>
        .card { border-radius: 12px; border: 1px solid rgba(59,130,246,0.2); box-shadow: 0 2px 10px rgba(0,0,0,0.08); transition: box-shadow 0.2s ease; }
        .card:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.14); }
        .card-header h3 { font-size: 14px; font-weight: 700; letter-spacing: 0.01em; display: flex; align-items: center; gap: 8px; }
        .card-header h3::before { content: ""; display: inline-block; width: 4px; height: 14px; border-radius: 2px; background: #3B82F6; }
        .data-table { border-collapse: separate; border-spacing: 0; width: 100%; }
        .data-table thead th { position: sticky; top: 0; z-index: 2; background: rgba(30, 64, 175, 0.12); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; padding: 10px 12px; border-bottom: 2px solid rgba(59,130,246,0.28); }
        .data-table tbody td { padding: 9px 12px; font-variant-numeric: tabular-nums; border-bottom: 1px solid rgba(148,163,184,0.12); transition: background-color 0.15s ease; }
        .data-table tbody tr:hover td { background: rgba(59,130,246,0.08); }
      </style>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:16px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3>Đơn hàng (BDĐK vs Khách lẻ)</h3>
              <p class="muted">Tổng: <strong>${fmtNum(Math.round(bddkOrd + klOrd))}</strong> đơn (BDĐK: ${fmtNum(Math.round(bddkOrd))} | Khách lẻ: ${fmtNum(Math.round(klOrd))})</p>
            </div>
          </div>
          <div style="height:200px; padding:8px 16px 16px;">
            <canvas id="chart-products-orders"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h3>Sản lượng (BDĐK vs Khách lẻ)</h3>
              <p class="muted">Tổng: <strong>${fmtNum(Math.round(bddkQty + klQty))}</strong> (BDĐK: ${fmtNum(Math.round(bddkQty))} | Khách lẻ: ${fmtNum(Math.round(klQty))})</p>
            </div>
          </div>
          <div style="height:200px; padding:8px 16px 16px;">
            <canvas id="chart-products-qty"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <h3>Phòng ban tạo đơn</h3>
              <p class="muted">Số đơn hàng theo Group phòng ban</p>
            </div>
          </div>
          <div style="height:200px; padding:8px 16px 16px;">
            <canvas id="chart-products-dept"></canvas>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h3>Đơn hàng Bán kèm theo Nhóm</h3>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nhóm</th>
                <th style="text-align:right">Đơn Thợ BDĐK thực hiện</th>
                <th style="text-align:right">Bán kèm</th>
                <th style="text-align:right">Tỷ lệ Bán kèm / BDĐK</th>
              </tr>
            </thead>
            <tbody>${csGroupRows || '<tr><td colspan="4" style="text-align:center">Không có dữ liệu.</td></tr>'}</tbody>
          </table>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h3>Đơn hàng Bán kèm theo Vùng</h3>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vùng</th>
                <th style="text-align:right">Đơn Thợ BDĐK thực hiện</th>
                <th style="text-align:right">Bán kèm</th>
                <th style="text-align:right">Tỷ lệ Bán kèm / BDĐK</th>
              </tr>
            </thead>
            <tbody>${csRegionRows || '<tr><td colspan="4" style="text-align:center">Không có dữ liệu.</td></tr>'}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <h3>Chi tiết Sản phẩm theo Loại ghi nhận &amp; Nhóm</h3>
            <p class="muted">Sử dụng bộ lọc toàn cục phía trên (Năm, Tháng, Từ ngày – Đến ngày, Vùng, Tỉnh, Group phòng ban)</p>
          </div>
          <div class="filter-group" style="min-width:160px;">
            <label for="products-group-filter">Nhóm sản phẩm</label>
            <select id="products-group-filter" class="filter-select">${groupOpts}</select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Loại ghi nhận</th>
                <th>Nhóm</th>
                <th style="text-align:right">Sản lượng</th>
                <th style="text-align:right">Doanh thu</th>
                <th style="text-align:right">Chi phí</th>
                <th style="text-align:right">LNTT</th>
                <th style="text-align:right">%LNTT</th>
              </tr>
            </thead>
            <tbody>
              ${bodyRows || '<tr><td colspan="7" style="text-align:center">Không có dữ liệu phù hợp bộ lọc.</td></tr>'}
            </tbody>
            <tfoot>
              <tr>
                <th colspan="2">Tổng cộng</th>
                <th style="text-align:right">${fmtNum(Math.round(totQty))}</th>
                <th style="text-align:right">${fmtNum(Math.round(totRev))} đ</th>
                <th style="text-align:right">${fmtNum(Math.round(totCost))} đ</th>
                <th style="text-align:right">${fmtNum(Math.round(totLntt))} đ</th>
                <th style="text-align:right">${totRev > 0 ? ((totLntt / totRev) * 100).toFixed(1) : "0.0"}%</th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;

    document.getElementById("products-group-filter")?.addEventListener("change", (e) => {
      TDMX.STATE.setFilter("productGroup", e.target.value);
    });

    if (global.Chart) {
      const c1 = document.getElementById("chart-products-orders");
      const c2 = document.getElementById("chart-products-qty");
      const mLabels = monthsSorted.map((m) => `T${m}`);
      if (c1) {
        new global.Chart(c1.getContext("2d"), {
          type: "bar",
          data: {
            labels: mLabels,
            datasets: [
              { label: "Đơn BDĐK", data: monthsSorted.map((m) => Math.round(byMonth.get(m).bOrd)), backgroundColor: "#3b82f6", borderRadius: 4 },
              { label: "Đơn Khách lẻ", data: monthsSorted.map((m) => Math.round(byMonth.get(m).kOrd)), backgroundColor: "#10b981", borderRadius: 4 }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }
      if (c2) {
        new global.Chart(c2.getContext("2d"), {
          type: "bar",
          data: {
            labels: mLabels,
            datasets: [
              { label: "Sản lượng BDĐK", data: monthsSorted.map((m) => Math.round(byMonth.get(m).bQty)), backgroundColor: "#6366f1", borderRadius: 4 },
              { label: "Sản lượng Khách lẻ", data: monthsSorted.map((m) => Math.round(byMonth.get(m).kQty)), backgroundColor: "#f59e0b", borderRadius: 4 }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }
      const c3 = document.getElementById("chart-products-dept");
      if (c3) {
        const deptSorted = Array.from(byDept.entries()).sort((a, b) => b[1] - a[1]);
        new global.Chart(c3.getContext("2d"), {
          type: "bar",
          data: {
            labels: deptSorted.map((d) => d[0]),
            datasets: [{ label: "Đơn hàng", data: deptSorted.map((d) => Math.round(d[1])), backgroundColor: "#0ea5e9", borderRadius: 4 }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
      }
    }
  }

  TDMX.MODULES.products = { render };
})(window);
