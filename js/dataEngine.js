/**
 * Data Engine ket noi truc tiep du lieu thuc te tu 02_DATA_PROCESSED
 * (window.TDMX_REAL_DATA -> tms_dashboard_data.json / processedData.js).
 * Khong su dung du lieu gia lap hoac hardcode.
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});

  function real() {
    const d = global.TDMX_REAL_DATA || null;
    if (d && d.cube_cols && Array.isArray(d.cube) && d.cube.length > 0 && Array.isArray(d.cube[0])) {
      const cols = d.cube_cols;
      const n = cols.length;
      d.cube = d.cube.map((arr) => {
        const obj = {};
        for (let i = 0; i < n; i++) obj[cols[i]] = arr[i];
        return obj;
      });
      delete d.cube_cols;
    }
    return d;
  }

  function safeDiv(num, den, mult = 1) {
    if (!den || den === 0) return 0;
    return (num / den) * mult;
  }

  function matchesFilter(filterVal, itemVal) {
    if (!filterVal || filterVal === "ALL") return true;
    if (Array.isArray(filterVal)) {
      if (filterVal.length === 0) return true;
      return filterVal.includes(String(itemVal));
    }
    return String(itemVal) === String(filterVal);
  }

  function getNewGeoMap() {
    const d = real();
    const list = d?.mapping_tables?.province_region || [];
    const map = {};
    list.forEach((item) => {
      if (item.tinh_cu) {
        map[item.tinh_cu] = {
          tinh_moi: item.tinh_moi || item.tinh_cu,
          vung_moi: item.vung_moi || item.vung_cu
        };
      }
    });
    return map;
  }

  function filterCube(filters, options = {}) {
    const d = real();
    if (!d || !Array.isArray(d.cube)) return [];

    const y = filters.year;
    const m = options.ignoreMonth ? [] : filters.month;
    const df = filters.dateFrom || "";
    const dt = filters.dateTo || "";
    const r = filters.region;
    const p = filters.province;
    const dg = filters.deptGroup;
    const pg = filters.productGroup;
    const isNewRegion = filters.regionMode === "new";
    const geoMap = isNewRegion ? getNewGeoMap() : null;

    const out = [];
    for (let i = 0; i < d.cube.length; i++) {
      const row = d.cube[i];
      if (y !== "ALL" && row.year !== Number(y)) continue;
      if (!matchesFilter(m, row.month)) continue;
      if ((df || dt) && row.date) {
        const day = Number(row.date.slice(8, 10));
        if (df && day < Number(df)) continue;
        if (dt && day > Number(dt)) continue;
      }
      if (!matchesFilter(dg, row.group_pb)) continue;
      if (!matchesFilter(pg, row.group_sp)) continue;

      let vung = row.vung;
      let tinh = row.tinh;
      if (isNewRegion && geoMap && geoMap[tinh]) {
        vung = geoMap[tinh].vung_moi;
        tinh = geoMap[tinh].tinh_moi;
      }

      if (!matchesFilter(r, vung)) continue;
      if (!matchesFilter(p, tinh)) continue;

      if (isNewRegion && (vung !== row.vung || tinh !== row.tinh)) {
        out.push({ ...row, vung, tinh });
      } else {
        out.push(row);
      }
    }
    return out;
  }

  function aggregateCubeRows(rows) {
    let totalRows = 0;
    let tinhRows = 0;
    let khongRows = 0;
    let bddkRows = 0;
    let khachLeRows = 0;
    let totalQty = 0;
    let bddkQty = 0;
    let khachLeQty = 0;
    let totalRevenue = 0;
    let totalCost = 0;
    let bddkCost = 0;
    let khachLeCost = 0;
    let bddkRevenue = 0;
    let khachLeRevenue = 0;
    let csOrders = 0;
    let bddkOrders = 0;
    let onTimeRows = 0;
    let completedRows = 0;
    const distinctMonths = new Set();

    for (const r of rows) {
      totalRows += r.rows;
      totalQty += r.qty;
      totalRevenue += r.rev;
      totalCost += Number(r.cost) || 0;
      csOrders += r.cs_orders !== undefined ? r.cs_orders : (r.loai_ghi_nhan === "KHÁCH LẺ" ? r.rows : 0);
      onTimeRows += r.on_time;
      completedRows += r.completed;
      distinctMonths.add(`${r.year}-${r.month}`);

      if (r.flag === "TÍNH") tinhRows += r.rows;
      else if (r.flag === "KHÔNG") khongRows += r.rows;

      if (r.loai_ghi_nhan === "BDĐK") {
        bddkRows += r.rows;
        bddkOrders += r.orders !== undefined ? r.orders : r.rows;
        bddkQty += r.qty;
        bddkRevenue += r.rev;
        bddkCost += Number(r.cost) || 0;
      } else if (r.loai_ghi_nhan === "KHÁCH LẺ") {
        khachLeRows += r.rows;
        khachLeQty += r.qty;
        khachLeRevenue += r.rev;
        khachLeCost += Number(r.cost) || 0;
      }
    }

    const d = real();
    const staffCount = (d?.staff_top || []).length;
    const monthCount = Math.max(1, distinctMonths.size);
    const onTimeRate = safeDiv(onTimeRows, totalRows, 100);
    const completedRate = safeDiv(completedRows, totalRows, 100);

    return {
      // Chi so thuc te tu 02_DATA_PROCESSED
      totalRows,
      tinhRows,
      khongRows,
      bddkRows,
      khachLeRows,
      bddkQty,
      khachLeQty,
      monthCount,

      // San luong (khong co bang Ke hoach trong 1.7.12.xlsx -> planQty = 0)
      planQty: 0,
      actualQty: totalQty,
      stdQty: totalQty,
      completionRate: 0,
      avgStdFactor: 1,

      // Nhan su (khong co bang Dinh bien trong 1.7.12.xlsx -> headcountPlan = 0)
      headcountPlan: 0,
      headcountActual: staffCount,
      headcountFillRate: 0,
      productivityPerStaff: safeDiv(totalQty, staffCount * monthCount),
      stdProdTarget: 0,
      productivityRate: 0,

      // Doanh thu & Don gia (chi ghi nhan tren dong TINH co SL > 0)
      eligibleOrders: tinhRows,
      eligibleRate: safeDiv(tinhRows, totalRows, 100),
      bddkRevenue,
      crossSellRevenue: khachLeRevenue,
      totalRevenue,
      avgBddkUnitPrice: safeDiv(bddkRevenue, bddkQty),
      avgRevenuePerOrder: safeDiv(totalRevenue, totalQty),

      // Ban kem / Khach le (ap dung toi da 1 don/van don tai 2.TDMX)
      crossSellOrders: csOrders,
      crossSellRate: safeDiv(csOrders, bddkOrders, 100),
      crossSellShare: safeDiv(khachLeRevenue, totalRevenue, 100),
      avgCrossSellTicket: safeDiv(khachLeRevenue, csOrders),

      // Chi phi (da tich hop tu Gia von)
      laborCost: 0,
      materialCost: 0,
      operatingCost: 0,
      totalCost: typeof totalCost === "number" ? totalCost : 0,
      bddkCost,
      khachLeCost,
      costToRevenueRate: safeDiv(typeof totalCost === "number" ? totalCost : 0, totalRevenue, 100),
      grossProfit: totalRevenue - (typeof totalCost === "number" ? totalCost : 0),
      grossMargin: safeDiv(totalRevenue - (typeof totalCost === "number" ? totalCost : 0), totalRevenue, 100),
      costPerOrder: safeDiv(typeof totalCost === "number" ? totalCost : 0, totalQty),

      // Chat luong & Van hanh tu TMS thuc te
      inspectedOrders: totalRows,
      onTimeOrders: onTimeRows,
      fcrOrders: completedRows,
      reworkOrders: 0,
      onTimeRate,
      fcrRate: completedRate,
      reworkRate: 0,
      csatAvg: 0,
      backlogOrders: 0,
      overdueOrders: Math.max(0, totalRows - onTimeRows),
      openOrders: Math.max(0, totalRows - completedRows),
      slaTotal: totalRows,
      slaMet: onTimeRows,
      slaRate: onTimeRate,
      snapshotLabel: distinctMonths.size === 1 ? [...distinctMonths][0] : "Thực tế ETL"
    };
  }

  function groupBy(rows, keyFn) {
    const map = new Map();
    for (const r of rows) {
      const k = keyFn(r);
      let arr = map.get(k);
      if (!arr) {
        arr = [];
        map.set(k, arr);
      }
      arr.push(r);
    }
    return map;
  }

  TDMX.ENGINE = {
    filterCube,
    hasData() {
      return Boolean(real() && real().meta);
    },
    getByDeptGroup(filters) {
      const rows = filterCube(filters);
      const map = new Map();
      for (const r of rows) {
        const key = r.group_pb || "CHƯA MAPPING";
        if (!map.has(key)) {
          map.set(key, {
            deptGroup: key,
            qty: 0, rev: 0, cost: 0,
            bddkQty: 0, khachLeQty: 0,
            bddkRev: 0, khachLeRev: 0,
            bddkCost: 0, khachLeCost: 0
          });
        }
        const item = map.get(key);
        const q = Number(r.qty) || 0;
        const rv = Number(r.rev) || 0;
        const cp = Number(r.cost) || 0;
        item.qty += q;
        item.rev += rv;
        item.cost += cp;
        if (r.loai_ghi_nhan === "BDĐK") {
          item.bddkQty += q;
          item.bddkRev += rv;
          item.bddkCost += cp;
        } else if (r.loai_ghi_nhan === "KHÁCH LẺ") {
          item.khachLeQty += q;
          item.khachLeRev += rv;
          item.khachLeCost += cp;
        }
      }
      return Array.from(map.values())
        .map((it) => {
          const lntt = it.rev - it.cost;
          const bddkLntt = it.bddkRev - it.bddkCost;
          const khachLeLntt = it.khachLeRev - it.khachLeCost;
          return {
            ...it,
            lntt,
            bddkLntt,
            khachLeLntt,
            lnttPct: safeDiv(lntt, it.rev, 100)
          };
        })
        .sort((a, b) => a.deptGroup.localeCompare(b.deptGroup, "vi"));
    },

    getMeta() {
      return real()?.meta || null;
    },

    getQcControl() {
      return (
        real()?.qc_control || {
          unmapped_items: [],
          duplicates_conflicts: [],
          reconciliation: []
        }
      );
    },

    getMappingTables(filters) {
      const mt = real()?.mapping_tables || {
        province_region: [],
        dept_bophan: [],
        bophan_group: [],
        product_group: []
      };

      const province_region = mt.province_region.filter((r) => {
        if (!matchesFilter(filters.region, r.vung_cu)) return false;
        if (!matchesFilter(filters.province, r.tinh_cu)) return false;
        return true;
      });

      const dept_bophan = mt.dept_bophan.filter((r) => {
        if (!matchesFilter(filters.deptGroup, r.group_phong_ban)) return false;
        return true;
      });

      const bophan_group = mt.bophan_group.filter((r) => {
        if (!matchesFilter(filters.deptGroup, r.group_phong_ban)) return false;
        return true;
      });

      const product_group = mt.product_group.filter((r) => {
        if (!matchesFilter(filters.productGroup, r.group_code)) return false;
        return true;
      });

      return { province_region, dept_bophan, bophan_group, product_group };
    },

    getDetailRecords(filters) {
      const list = real()?.detail_records || [];
      return list.filter((r) => {
        if (!matchesFilter(filters.region, r.vung)) return false;
        if (!matchesFilter(filters.province, r.tinh)) return false;
        if (!matchesFilter(filters.deptGroup, r.group_phong_ban)) return false;
        if (!matchesFilter(filters.productGroup, r.group_code)) return false;
        return true;
      });
    },

    maps() {
      const dims = real()?.dimensions || {};
      const region = {};
      (dims.regions || []).forEach((r) => {
        region[r] = { region_id: r, region_name: r };
      });
      const province = {};
      (dims.provinces || []).forEach((p) => {
        province[p.tinh] = { province_id: p.tinh, province_name: p.tinh, region_id: p.vung };
      });
      return { region, province };
    },

    getFilterOptions(filters) {
      const dims = real()?.dimensions || {};
      let regions = (dims.regions || []).map((r) => ({ region_id: r, region_name: r }));
      let provinces = (dims.provinces || []).map((p) => ({
        province_id: p.tinh,
        province_name: p.tinh,
        region_id: p.vung
      }));

      if (filters?.regionMode === "new") {
        const tv = real()?.mapping_tables?.province_region || [];
        const rSet = new Set();
        const pMap = new Map();
        tv.forEach((item) => {
          const vm = item.vung_moi || item.vung_cu;
          const tm = item.tinh_moi || item.tinh_cu;
          if (vm) rSet.add(vm);
          if (tm && !pMap.has(tm)) {
            pMap.set(tm, { province_id: tm, province_name: tm, region_id: vm });
          }
        });
        regions = [...rSet].sort().map((r) => ({ region_id: r, region_name: r }));
        provinces = [...pMap.values()].sort((a, b) => a.province_name.localeCompare(b.province_name, "vi"));
      }

      return {
        years: dims.years || [],
        months: dims.months || [],
        regions,
        provinces,
        deptGroups: dims.dept_groups || [],
        productGroups: dims.product_groups || []
      };
    },

    getSummary(filters) {
      return aggregateCubeRows(filterCube(filters));
    },

    getMonthlyTrend(filters) {
      const rows = filterCube(filters);
      const grouped = groupBy(rows, (r) => `${r.year}-${String(r.month).padStart(2, "0")}`);
      return [...grouped.keys()]
        .sort()
        .map((ym) => {
          const [y, m] = ym.split("-");
          return {
            timeId: ym,
            year: Number(y),
            month: Number(m),
            label: `T${Number(m)}/${y}`,
            fullLabel: `T${m}/${y}`,
            ...aggregateCubeRows(grouped.get(ym))
          };
        });
    },

    getFilteredCube(filters) {
      return filterCube(filters);
    },

    getByRegion(filters) {
      const rows = filterCube(filters);
      const grouped = groupBy(rows, (r) => r.vung);
      return [...grouped.keys()]
        .sort()
        .map((vung) => ({
          region_id: vung,
          region_name: vung,
          ...aggregateCubeRows(grouped.get(vung))
        }));
    },

    getByProvince(filters) {
      const rows = filterCube(filters);
      const grouped = groupBy(rows, (r) => r.tinh);
      return [...grouped.keys()]
        .sort((a, b) => a.localeCompare(b, "vi"))
        .map((tinh) => {
          const list = grouped.get(tinh);
          const vung = list[0]?.vung || "";
          return {
            province_id: tinh,
            province_name: tinh,
            region_id: vung,
            region_name: vung,
            ...aggregateCubeRows(list)
          };
        });
    },

    getByService(filters) {
      const rows = filterCube(filters);
      const grouped = groupBy(rows, (r) => r.group_sp);
      return [...grouped.keys()]
        .sort()
        .map((grp) => {
          const agg = aggregateCubeRows(grouped.get(grp));
          return {
            service_id: grp,
            service_name: grp,
            category: grp === "KHONG_TINH_DT_SL" ? "Không ghi nhận" : "TÍNH DT & SL",
            std_factor: 1,
            planQty: 0,
            actualQty: agg.actualQty,
            stdQty: agg.actualQty,
            completionRate: 0,
            eligibleOrders: agg.eligibleOrders,
            bddkRevenue: agg.bddkRevenue,
            crossSellOrders: agg.crossSellOrders,
            crossSellRevenue: agg.crossSellRevenue,
            totalRevenue: agg.totalRevenue,
            avgUnitPrice: agg.avgBddkUnitPrice,
            avgTotalTicket: agg.avgRevenuePerOrder,
            crossSellRate: agg.crossSellRate
          };
        });
    },

    getByStaff(filters) {
      const list = real()?.staff_top || [];
      return list
        .filter((s) => {
          if (!matchesFilter(filters.region, s.vung)) return false;
          if (!matchesFilter(filters.province, s.tinh)) return false;
          return true;
        })
        .map((s, idx) => {
          const elig = s.tinh_rows !== undefined ? s.tinh_rows : s.rows;
          const csOrd = s.cs_orders !== undefined ? s.cs_orders : Math.max(0, s.rows - s.bddk_rows);
          const csRev = s.kl_rev !== undefined ? s.kl_rev : 0;
          return {
            staff_id: `NV-${idx + 1}`,
            staff_name: s.staff_name,
            province_name: s.tinh,
            region_name: s.vung,
            role: "Nhân viên giao hàng",
            actualQty: s.qty,
            stdQty: s.qty,
            productivityPerStaff: s.qty,
            productivityRate: 100,
            stdProdTarget: 0,
            totalRevenue: s.rev,
            eligibleOrders: elig,
            crossSellOrders: csOrd,
            crossSellRevenue: csRev,
            avgCrossSellTicket: safeDiv(csRev, csOrd),
            crossSellRate: safeDiv(csOrd, elig, 100),
            onTimeRate: safeDiv(s.on_time, s.rows, 100),
            csatAvg: 0
          };
        });
    },

    getByCrossSellItem(filters) {
      const rows = filterCube(filters).filter((r) => r.loai_ghi_nhan === "KHÁCH LẺ");
      const grouped = groupBy(rows, (r) => r.group_sp);
      return [...grouped.keys()].map((grp) => {
        const agg = aggregateCubeRows(grouped.get(grp));
        return {
          item_id: grp,
          item_name: `Khách lẻ — ${grp}`,
          crossSellOrders: agg.crossSellOrders,
          crossSellQty: agg.actualQty,
          crossSellRevenue: agg.khachLeRevenue,
          avgTicket: safeDiv(agg.khachLeRevenue, agg.crossSellOrders)
        };
      });
    },

    getOrderDetails(filters) {
      return this.getDetailRecords(filters).map((r) => ({
        order_id: r.ma_van_don,
        province_name: r.tinh,
        service_name: r.ten_san_pham,
        staff_name: r.bo_phan,
        created_date: r.ngay,
        due_date: r.ngay,
        status: r.trang_thai_van_don || "Kết thúc",
        sla_met: true,
        revenue_eligible: r.ghi_nhan === "TÍNH",
        total_amount: r.doanh_thu
      }));
    },

    getActionInsights(filters) {
      const qc = this.getQcControl();
      const actions = [];

      (qc.unmapped_items || []).forEach((u, idx) => {
        actions.push({
          id: `QC-UNMAP-${idx}`,
          priority: u.trang_thai === "CHƯA MAPPING" ? "Cao" : "Trung bình",
          priorityRank: u.trang_thai === "CHƯA MAPPING" ? 1 : 2,
          module: u.nguon,
          scope: u.ma_hoac_ten,
          issue: `${u.chi_tiet} (${u.so_dong} dòng/kho)`,
          impact: `Trạng thái: ${u.trang_thai}`,
          recommendation:
            "Bổ sung quy tắc vào file CSV tương ứng trong 02_DATA_PROCESSED/CONFIG/ và chạy lại pipeline ETL."
        });
      });

      const provinces = this.getByProvince(filters);
      provinces.forEach((p) => {
        if (p.onTimeRate < 85 && p.totalRows >= 50) {
          actions.push({
            id: `OPS-LATE-${p.province_id}`,
            priority: "Trung bình",
            priorityRank: 2,
            module: "Chất lượng giao hẹn",
            scope: `${p.province_name} (${p.region_name})`,
            issue: `Tỷ lệ không đổi giờ đạt ${TDMX.FMT.pct(p.onTimeRate)} (${p.overdueOrders} dòng có đổi giờ)`,
            impact: `Tổng ${TDMX.FMT.int(p.totalRows)} dòng xử lý`,
            recommendation:
              "Kiểm tra nguyên nhân đổi lịch hẹn giao hàng trên TMS tại tỉnh này."
          });
        }
      });

      return actions.sort((a, b) => a.priorityRank - b.priorityRank);
    },

    exportCSV(filename, headers, rows) {
      const escape = (val) => {
        const s = String(val ?? "");
        if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
      };
      const lines = [headers.map(escape).join(",")];
      rows.forEach((r) => lines.push(r.map(escape).join(",")));
      const blob = new Blob(["\uFEFF" + lines.join("\n")], {
        type: "text/csv;charset=utf-8;"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };
})(window);
