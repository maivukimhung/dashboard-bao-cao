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
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.flag !== "TÍNH") continue;
      const q = Number(r.qty || 0);
      const o = Number(r.orders !== undefined ? r.orders : r.rows || 0);
      const mo = Number(r.month || 0);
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

    container.innerHTML = `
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
    }
  }

  TDMX.MODULES.products = { render };
})(window);
