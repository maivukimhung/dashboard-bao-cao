window.TDMX = window.TDMX || {};
window.TDMX.MODULES = window.TDMX.MODULES || {};

(function () {
    let selectedService = "ALL";
    let chartInstances = [];
    const SERVICE_LABELS = {
        "Dịch vụ Vệ sinh máy lạnh Thợ ĐMX_ Thu hộ": "Gói VSML",
        "Dịch vụ thay lõi lọc nước Thợ ĐMX_Thu hộ": "Gói TLLN",
        "Dịch vụ vệ sinh máy nước nóng Thợ ĐMX_Thu hộ": "Gói VSMNN"
    };
    const shortService = (name) => SERVICE_LABELS[name] || name;
    const SERVICE_OPTIONS = [
        "Dịch vụ Vệ sinh máy lạnh Thợ ĐMX_ Thu hộ",
        "Dịch vụ thay lõi lọc nước Thợ ĐMX_Thu hộ",
        "Dịch vụ vệ sinh máy nước nóng Thợ ĐMX_Thu hộ"
    ];

    const H = {
        formatNumber(n) {
            return new Intl.NumberFormat("vi-VN").format(Math.round(Number(n) || 0));
        },
        formatCurrency(n) {
            const val = Number(n) || 0;
            const abs = Math.abs(val);
            if (abs >= 1e9) {
                return new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val / 1e9) + " tỷ";
            }
            if (abs >= 1e6) {
                return new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val / 1e6) + " triệu";
            }
            return new Intl.NumberFormat("vi-VN").format(Math.round(val)) + " đ";
        },
        escapeHtml(s) {
            return String(s == null ? "" : s)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;");
        }
    };

    function parseRegionRank(vung) {
        if (!vung || vung === "Chưa xác định") return 999;
        const m = String(vung).match(/^(\d+)/);
        return m ? parseInt(m[1], 10) : 998;
    }

    function toArray(val) {
        if (!val || val === "ALL") return null;
        if (val instanceof Set) {
            const arr = Array.from(val).filter(x => x !== "ALL");
            return arr.length ? arr : null;
        }
        if (Array.isArray(val)) {
            const arr = val.filter(x => x !== "ALL");
            return arr.length ? arr : null;
        }
        return [val];
    }

    function filterPackageRows(filters) {
        const rows = Array.isArray(window.TDMX_BDDK_PACKAGE_DATA) ? window.TDMX_BDDK_PACKAGE_DATA : [];
        const yearsArr = toArray(filters && filters.year);
        const monthsArr = toArray(filters && filters.month);
        const years = yearsArr ? yearsArr.map(Number) : null;
        const months = monthsArr ? monthsArr.map(Number) : null;
        const regions = toArray(filters && filters.region);
        const provinces = toArray(filters && filters.province);
        const dateFrom = filters && filters.dateFrom ? filters.dateFrom : null;
        const dateTo = filters && filters.dateTo ? filters.dateTo : null;

        const useOldRegion = filters && filters.regionMode === "old";

        return rows.filter(r => {
            const rowRegion = useOldRegion ? (r.vung_cu || r.vung) : r.vung;
            const rowProvince = useOldRegion ? r.tinh : (r.tinh_moi || r.tinh);
            if (years && !years.includes(r.year)) return false;
            if (months && !months.includes(r.month)) return false;
            if (dateFrom && r.date < dateFrom) return false;
            if (dateTo && r.date > dateTo) return false;
            if (regions && !regions.includes(rowRegion)) return false;
            if (provinces && !provinces.includes(rowProvince)) return false;
            if (selectedService !== "ALL" && r.service !== selectedService) return false;
            return true;
        });
    }

    function render(container, filters) {
        chartInstances.forEach(c => { try { c.destroy(); } catch (e) {} });
        chartInstances = [];

        const rows = filterPackageRows(filters);

        const totalQty = rows.reduce((s, r) => s + (r.qty || 0), 0);
        const totalRev = rows.reduce((s, r) => s + (r.rev || 0), 0);
        const totalOrders = rows.reduce((s, r) => s + (r.orders || 0), 0);
        const avgRevPerUnit = totalQty > 0 ? totalRev / totalQty : 0;

        // Group by service (Loại dịch vụ)
        const byService = new Map();
        rows.forEach(r => {
            const key = r.service || "Khác";
            const cur = byService.get(key) || { name: key, qty: 0, rev: 0, orders: 0 };
            cur.qty += r.qty || 0;
            cur.rev += r.rev || 0;
            cur.orders += r.orders || 0;
            byService.set(key, cur);
        });
        const serviceRank = (name) => {
            const idx = SERVICE_OPTIONS.indexOf(name);
            return idx === -1 ? 999 : idx;
        };
        const serviceList = Array.from(byService.values()).sort((a, b) => serviceRank(a.name) - serviceRank(b.name));

        // Group by Vùng (sorted Vùng 1 -> Vùng 8) with breakdown by 3 services
        const useOldRegion = filters && filters.regionMode === "old";
        const byRegion = new Map();
        rows.forEach(r => {
            const key = (useOldRegion ? (r.vung_cu || r.vung) : r.vung) || "Chưa xác định";
            const cur = byRegion.get(key) || { name: key, qty: 0, rev: 0, orders: 0, bySvc: {} };
            cur.qty += r.qty || 0;
            cur.rev += r.rev || 0;
            cur.orders += r.orders || 0;
            const svc = r.service || "Khác";
            if (!cur.bySvc[svc]) cur.bySvc[svc] = { qty: 0, rev: 0 };
            cur.bySvc[svc].qty += r.qty || 0;
            cur.bySvc[svc].rev += r.rev || 0;
            byRegion.set(key, cur);
        });
        const regionList = Array.from(byRegion.values()).sort((a, b) => parseRegionRank(a.name) - parseRegionRank(b.name));

        // Group by Month -> 3 services (for Stacked Column by Month)
        const byMonthSvc = new Map();
        rows.forEach(r => {
            const mKey = `${r.year}-${String(r.month).padStart(2, "0")}`;
            const cur = byMonthSvc.get(mKey) || { key: mKey, label: `T${r.month}/${r.year}`, bySvc: {}, bySvcRev: {}, totalQty: 0, totalRev: 0 };
            const svc = r.service || "Khác";
            cur.bySvc[svc] = (cur.bySvc[svc] || 0) + (r.qty || 0);
            cur.bySvcRev[svc] = (cur.bySvcRev[svc] || 0) + (r.rev || 0);
            cur.totalQty += r.qty || 0;
            cur.totalRev += r.rev || 0;
            byMonthSvc.set(mKey, cur);
        });
        const monthSvcList = Array.from(byMonthSvc.values()).sort((a, b) => a.key.localeCompare(b.key));

        const formatMoMBadge = (currVal, prevVal, prevLabel) => {
            if (!prevLabel || prevVal <= 0) {
                return `<span style="color:var(--text-secondary,#94a3b8);">Chưa đủ 2 tháng để so sánh MoM</span>`;
            }
            const pct = ((currVal - prevVal) / prevVal) * 100;
            const up = pct >= 0;
            const color = up ? "#10b981" : "#ef4444";
            const arrow = up ? "▲" : "▼";
            const sign = up ? "+" : "";
            return `<span style="color:${color};font-weight:600;">${arrow} ${sign}${pct.toFixed(1)}%</span> <span style="color:var(--text-secondary,#94a3b8);">MoM (vs ${H.escapeHtml(prevLabel)})</span>`;
        };

        let currM = monthSvcList.length ? monthSvcList[monthSvcList.length - 1] : null;
        let prevM = monthSvcList.length >= 2 ? monthSvcList[monthSvcList.length - 2] : null;

        if (currM && !prevM) {
            const [cy, cm] = currM.key.split("-").map(Number);
            const py = cm === 1 ? cy - 1 : cy;
            const pm = cm === 1 ? 12 : cm - 1;
            const prevRows = filterPackageRows({
                ...filters,
                year: [py],
                month: [pm],
                dateFrom: null,
                dateTo: null
            });
            if (prevRows.length) {
                prevM = {
                    key: `${py}-${String(pm).padStart(2, "0")}`,
                    label: `T${pm}/${py}`,
                    totalQty: prevRows.reduce((s, r) => s + (r.qty || 0), 0),
                    totalRev: prevRows.reduce((s, r) => s + (r.rev || 0), 0)
                };
            }
        }

        const currAvgM = currM && currM.totalQty > 0 ? currM.totalRev / currM.totalQty : 0;
        const prevAvgM = prevM && prevM.totalQty > 0 ? prevM.totalRev / prevM.totalQty : 0;

        const qtyMoMHtml = formatMoMBadge(currM ? currM.totalQty : 0, prevM ? prevM.totalQty : 0, prevM ? prevM.label : null);
        const revMoMHtml = formatMoMBadge(currM ? currM.totalRev : 0, prevM ? prevM.totalRev : 0, prevM ? prevM.label : null);
        const avgMoMHtml = formatMoMBadge(currAvgM, prevAvgM, prevM ? prevM.label : null);

        // Group by Service -> Product (Tên sản phẩm gói dịch vụ)
        const normalizeProductName = (svc, prod) => {
            const sCode = shortService(svc).replace(/^Gói\s+/i, "");
            const p = String(prod || "");
            const yr = p.match(/(\d+)\s*năm/i);
            if (yr) return `${sCode} ${yr[1]} năm`;
            const mCode = p.match(/\bM(\d+)\b/i);
            if (mCode) return `${sCode} M${mCode[1]}`;
            return sCode === svc ? p : sCode;
        };

        const byServiceProd = new Map();
        rows.forEach(r => {
            const svc = r.service || "Khác";
            const prod = normalizeProductName(svc, r.product || "Chưa xác định");
            if (!byServiceProd.has(svc)) {
                byServiceProd.set(svc, { name: svc, qty: 0, rev: 0, orders: 0, products: new Map() });
            }
            const sObj = byServiceProd.get(svc);
            sObj.qty += r.qty || 0;
            sObj.rev += r.rev || 0;
            sObj.orders += r.orders || 0;

            const pObj = sObj.products.get(prod) || { name: prod, qty: 0, rev: 0, orders: 0 };
            pObj.qty += r.qty || 0;
            pObj.rev += r.rev || 0;
            pObj.orders += r.orders || 0;
            sObj.products.set(prod, pObj);
        });
        const productRank = (name) => {
            const s = String(name || "");
            const yr = s.match(/(\d+)\s*năm/i);
            if (yr) return parseInt(yr[1], 10);
            const mCode = s.match(/\bM(\d+)\b/i);
            if (mCode) return 100 + parseInt(mCode[1], 10);
            return 9999;
        };

        const groupedServiceList = Array.from(byServiceProd.values())
            .sort((a, b) => serviceRank(a.name) - serviceRank(b.name))
            .map(s => ({
                ...s,
                products: Array.from(s.products.values()).sort((a, b) => {
                    const rDiff = productRank(a.name) - productRank(b.name);
                    return rDiff !== 0 ? rDiff : b.qty - a.qty;
                })
            }));

        container.innerHTML = `
            <style>
                .bddk-toolbar { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:16px; flex-wrap:wrap; padding:10px 14px; border-radius:10px; background:rgba(30,64,175,0.08); border:1px solid rgba(59,130,246,0.22); }
                .bddk-toolbar-title { display:flex; align-items:center; gap:8px; font-weight:700; font-size:14px; color:var(--text-primary,#f8fafc); }
                .bddk-select { padding:6px 12px; border-radius:8px; border:1px solid rgba(59,130,246,0.35); background:var(--card-bg,#0f172a); color:var(--text-primary,#f8fafc); font-size:13px; min-width:280px; cursor:pointer; transition:border-color 0.2s; }
                .bddk-select:hover, .bddk-select:focus { border-color:#3B82F6; outline:none; }
                .bddk-kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:14px; }
                .bddk-kpi { padding:14px 16px; border-radius:10px; background:var(--card-bg,#1e293b); border:1px solid var(--border-color,#334155); border-left:4px solid #3B82F6; transition:transform 0.15s ease, box-shadow 0.15s ease; }
                .bddk-kpi:hover { transform:translateY(-2px); box-shadow:0 6px 16px rgba(0,0,0,0.18); }
                .bddk-kpi.accent { border-left-color:#D97706; }
                .bddk-kpi-head { display:flex; align-items:center; justify-content:space-between; font-size:12px; font-weight:600; color:var(--text-secondary,#94a3b8); margin-bottom:6px; }
                .bddk-kpi-val { font-size:22px; font-weight:700; font-variant-numeric:tabular-nums; color:var(--text-primary,#f8fafc); line-height:1.2; }
                .bddk-kpi-sub { font-size:11px; color:var(--text-secondary,#94a3b8); margin-top:4px; }
                .bddk-num { font-variant-numeric:tabular-nums; }
                .bddk-bar-wrap { display:flex; align-items:center; justify-content:flex-end; gap:8px; }
                .bddk-bar-bg { width:56px; height:6px; border-radius:999px; background:rgba(148,163,184,0.2); overflow:hidden; }
                .bddk-bar-fill { height:100%; border-radius:999px; background:#3B82F6; }
                .bddk-bar-fill.amber { background:#D97706; }
                .bddk-row-hover tbody tr { transition:background-color 0.15s ease; }
                .bddk-row-hover tbody tr:hover { background:rgba(59,130,246,0.08); }
                .bddk-monthly-row { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:16px; }
                @media (max-width:1000px) { .bddk-monthly-row { grid-template-columns:1fr; } }
                .bddk-charts-row { display:grid; grid-template-columns:repeat(3, 1fr); gap:16px; margin-top:16px; }
                @media (max-width:1100px) { .bddk-charts-row { grid-template-columns:1fr; } }
            </style>

            <div class="bddk-toolbar">
                <div class="bddk-toolbar-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                    <span>Gói BDĐK — Tổng quan & Chi tiết</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                    <label for="bddkServiceFilter" style="font-weight:600;font-size:12px;color:var(--text-secondary,#94a3b8);">Loại Gói BDĐK:</label>
                    <select id="bddkServiceFilter" class="bddk-select">
                        <option value="ALL" ${selectedService === "ALL" ? "selected" : ""}>Tất cả Loại Gói BDĐK</option>
                        ${SERVICE_OPTIONS.map(opt => `<option value="${H.escapeHtml(opt)}" ${selectedService === opt ? "selected" : ""}>${H.escapeHtml(shortService(opt))}</option>`).join("")}
                    </select>
                </div>
            </div>

            <div class="bddk-kpi-grid">
                <div class="bddk-kpi">
                    <div class="bddk-kpi-head">
                        <span>Tổng Sản lượng Gói BDĐK</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
                    </div>
                    <div class="bddk-kpi-val">${H.formatNumber(totalQty)}</div>
                    <div class="bddk-kpi-sub">${qtyMoMHtml}</div>
                </div>
                <div class="bddk-kpi accent">
                    <div class="bddk-kpi-head">
                        <span>Tổng Doanh thu Gói BDĐK</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D97706" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                    </div>
                    <div class="bddk-kpi-val">${H.formatCurrency(totalRev)}</div>
                    <div class="bddk-kpi-sub">${revMoMHtml}</div>
                </div>
                <div class="bddk-kpi">
                    <div class="bddk-kpi-head">
                        <span>Số chứng nhận</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                    </div>
                    <div class="bddk-kpi-val">${H.formatNumber(totalOrders)}</div>
                    <div class="bddk-kpi-sub">Chỉ tính Đã kích hoạt & Hoàn tất</div>
                </div>
                <div class="bddk-kpi accent">
                    <div class="bddk-kpi-head">
                        <span>Đơn giá bình quân / Gói</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D97706" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                    </div>
                    <div class="bddk-kpi-val">${H.formatCurrency(avgRevPerUnit)}</div>
                    <div class="bddk-kpi-sub">${avgMoMHtml}</div>
                </div>
            </div>

            <div class="bddk-monthly-row">
                <div class="chart-card">
                    <div class="chart-header">
                        <h3>Sản lượng các gói theo Tháng</h3>
                    </div>
                    <div style="position:relative;height:280px;">
                        <canvas id="bddkMonthlyChart"></canvas>
                    </div>
                </div>

                <div class="chart-card">
                    <div class="chart-header">
                        <h3>Doanh thu các gói theo Tháng</h3>
                    </div>
                    <div style="position:relative;height:280px;">
                        <canvas id="bddkMonthlyRevChart"></canvas>
                    </div>
                </div>
            </div>

            <div class="bddk-charts-row">
                <div class="chart-card">
                    <div class="chart-header">
                        <h3>Tỷ trọng Doanh thu theo Loại Gói BDĐK</h3>
                    </div>
                    <div style="position:relative;height:280px;">
                        <canvas id="bddkDonutChart"></canvas>
                    </div>
                </div>

                <div class="chart-card">
                    <div class="chart-header">
                        <h3>Sản lượng theo Vùng</h3>
                    </div>
                    <div style="position:relative;height:280px;">
                        <canvas id="bddkRegionChart"></canvas>
                    </div>
                </div>

                <div class="chart-card">
                    <div class="chart-header">
                        <h3>Doanh thu theo Vùng</h3>
                    </div>
                    <div style="position:relative;height:280px;">
                        <canvas id="bddkRegionRevChart"></canvas>
                    </div>
                </div>
            </div>

            <div class="chart-card" style="margin-top: 16px;">
                <div class="chart-header">
                    <h3>Chi tiết Sản lượng theo Gói sản phẩm</h3>
                </div>
                <div style="position:relative;height:320px;">
                    <canvas id="bddkProductChart"></canvas>
                </div>
            </div>
        `;

        if (typeof Chart !== "undefined") {
            const donutCtx = container.querySelector("#bddkDonutChart");
            if (donutCtx && serviceList.length) {
                chartInstances.push(new Chart(donutCtx, {
                    type: "doughnut",
                    data: {
                        labels: serviceList.map(s => shortService(s.name)),
                        datasets: [{
                            data: serviceList.map(s => s.rev),
                            backgroundColor: ["#3B82F6", "#D97706", "#10B981"],
                            borderWidth: 0,
                            hoverOffset: 8
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: "62%",
                        plugins: {
                            legend: { position: "bottom", labels: { boxWidth: 12, padding: 12, color: "#94a3b8" } },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => `${ctx.label}: ${H.formatCurrency(ctx.raw)}`
                                }
                            }
                        }
                    }
                }));
            }

            const SVC_COLORS = {
                "Dịch vụ Vệ sinh máy lạnh Thợ ĐMX_ Thu hộ": "#3B82F6",
                "Dịch vụ thay lõi lọc nước Thợ ĐMX_Thu hộ": "#D97706",
                "Dịch vụ vệ sinh máy nước nóng Thợ ĐMX_Thu hộ": "#10B981"
            };

            const monthlyCtx = container.querySelector("#bddkMonthlyChart");
            if (monthlyCtx && monthSvcList.length) {
                chartInstances.push(new Chart(monthlyCtx, {
                    type: "bar",
                    data: {
                        labels: monthSvcList.map(m => m.label),
                        datasets: SERVICE_OPTIONS.map(svc => ({
                            label: shortService(svc),
                            data: monthSvcList.map(m => m.bySvc[svc] || 0),
                            backgroundColor: SVC_COLORS[svc] || "#64748b",
                            borderRadius: 4
                        }))
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: "bottom", labels: { boxWidth: 12, padding: 12, color: "#94a3b8" } },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => `${ctx.dataset.label}: ${H.formatNumber(ctx.raw)}`
                                }
                            }
                        },
                        scales: {
                            x: { stacked: true, ticks: { color: "#94a3b8" }, grid: { display: false } },
                            y: { stacked: true, beginAtZero: true, ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.12)" } }
                        }
                    }
                }));
            }

            const monthlyRevCtx = container.querySelector("#bddkMonthlyRevChart");
            if (monthlyRevCtx && monthSvcList.length) {
                chartInstances.push(new Chart(monthlyRevCtx, {
                    type: "bar",
                    data: {
                        labels: monthSvcList.map(m => m.label),
                        datasets: SERVICE_OPTIONS.map(svc => ({
                            label: shortService(svc),
                            data: monthSvcList.map(m => (m.bySvcRev ? m.bySvcRev[svc] || 0 : 0)),
                            backgroundColor: SVC_COLORS[svc] || "#64748b",
                            borderRadius: 4
                        }))
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: "bottom", labels: { boxWidth: 12, padding: 12, color: "#94a3b8" } },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => `${ctx.dataset.label}: ${H.formatCurrency(ctx.raw)}`
                                }
                            }
                        },
                        scales: {
                            x: { stacked: true, ticks: { color: "#94a3b8" }, grid: { display: false } },
                            y: {
                                stacked: true,
                                beginAtZero: true,
                                ticks: {
                                    color: "#94a3b8",
                                    callback: (val) => val >= 1e9 ? (val / 1e9).toFixed(1) + " tỷ" : (val >= 1e6 ? (val / 1e6).toFixed(0) + " tr" : val)
                                },
                                grid: { color: "rgba(148,163,184,0.12)" }
                            }
                        }
                    }
                }));
            }

            const regionCtx = container.querySelector("#bddkRegionChart");
            if (regionCtx && regionList.length) {
                chartInstances.push(new Chart(regionCtx, {
                    type: "bar",
                    data: {
                        labels: regionList.map(r => r.name),
                        datasets: SERVICE_OPTIONS.map(svc => ({
                            label: shortService(svc),
                            data: regionList.map(r => (r.bySvc[svc] ? r.bySvc[svc].qty : 0)),
                            backgroundColor: SVC_COLORS[svc] || "#64748b",
                            borderRadius: 3
                        }))
                    },
                    options: {
                        indexAxis: "y",
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: "bottom", labels: { boxWidth: 10, padding: 10, color: "#94a3b8" } },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => {
                                        const m = monthSvcList[ctx.dataIndex];
                                        const svc = SERVICE_OPTIONS[ctx.datasetIndex];
                                        const rev = m && m.bySvcRev ? (m.bySvcRev[svc] || 0) : 0;
                                        return `${ctx.dataset.label}: SL ${H.formatNumber(ctx.raw)} | DT ${H.formatCurrency(rev)}`;
                                    },
                                    footer: (items) => {
                                        if (!items.length) return "";
                                        const m = monthSvcList[items[0].dataIndex];
                                        return m ? `Tổng tháng: SL ${H.formatNumber(m.totalQty)} | DT ${H.formatCurrency(m.totalRev)}` : "";
                                    }
                                }
                            }
                        },
                        scales: {
                            x: { stacked: true, beginAtZero: true, ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.12)" } },
                            y: { stacked: true, ticks: { color: "#94a3b8" }, grid: { display: false } }
                        }
                    }
                }));
            }

            const regionRevCtx = container.querySelector("#bddkRegionRevChart");
            if (regionRevCtx && regionList.length) {
                chartInstances.push(new Chart(regionRevCtx, {
                    type: "bar",
                    data: {
                        labels: regionList.map(r => r.name),
                        datasets: SERVICE_OPTIONS.map(svc => ({
                            label: shortService(svc),
                            data: regionList.map(r => (r.bySvc[svc] ? r.bySvc[svc].rev : 0)),
                            backgroundColor: SVC_COLORS[svc] || "#64748b",
                            borderRadius: 3
                        }))
                    },
                    options: {
                        indexAxis: "y",
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: "bottom", labels: { boxWidth: 10, padding: 10, color: "#94a3b8" } },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => `${ctx.dataset.label}: ${H.formatCurrency(ctx.raw)}`
                                }
                            }
                        },
                        scales: {
                            x: {
                                stacked: true,
                                beginAtZero: true,
                                ticks: {
                                    color: "#94a3b8",
                                    callback: (val) => val >= 1e9 ? (val / 1e9).toFixed(1) + " tỷ" : (val >= 1e6 ? (val / 1e6).toFixed(0) + " tr" : val)
                                },
                                grid: { color: "rgba(148,163,184,0.12)" }
                            },
                            y: { stacked: true, ticks: { color: "#94a3b8" }, grid: { display: false } }
                        }
                    }
                }));
            }

            const prodFlat = [];
            groupedServiceList.forEach(s => {
                const color = s.name.includes("lọc nước") ? "#D97706" : (s.name.includes("nước nóng") ? "#10B981" : "#3B82F6");
                s.products.forEach(p => {
                    if (p.name === "TLLN" || p.name === "VSMNN" || p.name === "VSML") return;
                    prodFlat.push({ label: p.name, qty: p.qty, rev: p.rev, svcQty: s.qty, color });
                });
            });

            const prodCtx = container.querySelector("#bddkProductChart");
            if (prodCtx && prodFlat.length) {
                const prodBarLabelPlugin = {
                    id: "prodBarLabelPlugin",
                    afterDatasetsDraw(chart) {
                        const { ctx } = chart;
                        const meta = chart.getDatasetMeta(0);
                        ctx.save();
                        ctx.font = "600 11px 'Segoe UI', sans-serif";
                        ctx.fillStyle = "#e2e8f0";
                        ctx.textAlign = "center";
                        ctx.textBaseline = "bottom";
                        meta.data.forEach((bar, i) => {
                            const item = prodFlat[i];
                            const pct = item.svcQty > 0 ? ((item.qty / item.svcQty) * 100).toFixed(1) : "0.0";
                            ctx.fillText(`${H.formatNumber(item.qty)} (${pct}%)`, bar.x, bar.y - 4);
                        });
                        ctx.restore();
                    }
                };
                chartInstances.push(new Chart(prodCtx, {
                    type: "bar",
                    data: {
                        labels: prodFlat.map(p => p.label),
                        datasets: [{
                            label: "Sản lượng",
                            data: prodFlat.map(p => p.qty),
                            backgroundColor: prodFlat.map(p => p.color),
                            borderRadius: 6
                        }]
                    },
                    plugins: [prodBarLabelPlugin],
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        layout: { padding: { top: 22 } },
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                callbacks: {
                                    label: (ctx) => {
                                        const item = prodFlat[ctx.dataIndex];
                                        const pct = item.svcQty > 0 ? ((item.qty / item.svcQty) * 100).toFixed(1) : "0.0";
                                        return `SL: ${H.formatNumber(item.qty)} (${pct}% trong nhóm) | DT: ${H.formatCurrency(item.rev)}`;
                                    }
                                }
                            }
                        },
                        scales: {
                            x: { ticks: { color: "#94a3b8" }, grid: { display: false } },
                            y: { beginAtZero: true, ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.12)" } }
                        }
                    }
                }));
            }
        }

        const sel = container.querySelector("#bddkServiceFilter");
        if (sel) {
            sel.addEventListener("change", (e) => {
                selectedService = e.target.value || "ALL";
                render(container, filters);
            });
        }
    }

    window.TDMX.MODULES.bddkPackage = { render };
})();
