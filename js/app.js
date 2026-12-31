/**
 * Diem khoi chay ung dung Dashboard AI Data Center - DV BDDK TDMX
 * Ket noi du lieu thuc te tu 02_DATA_PROCESSED (khong su dung du lieu gia lap).
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});

  const ICONS = {
    database: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    layers: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    tag: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
    trending: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
    bag: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    users: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    map: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
  };

  function renderSidebar(activeModuleId, alertCount) {
    const nav = document.getElementById("sidebar-nav");
    if (!nav) return;

    const items = TDMX.CONFIG.MODULES.map((m) => {
      const isActive = m.id === activeModuleId ? "active" : "";
      const badge =
        m.id === "actions" && alertCount > 0
          ? `<span class="nav-badge">${alertCount}</span>`
          : "";
      return `
        <button type="button" class="nav-item ${isActive}" data-module="${m.id}">
          <span class="nav-icon">${ICONS[m.icon] || ""}</span>
          <span>${m.label}</span>
          ${badge}
        </button>
      `;
    }).join("");

    nav.innerHTML = `<div class="sidebar-section-title">Điều hướng Hệ thống</div>${items}`;

    nav.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-module");
        TDMX.STATE.setModule(id);
        closeMobileSidebar();
      });
    });
  }

  function renderMultiSelect(containerId, filterKey, items, selectedValues, allLabel) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const wasOpen = container.classList.contains("open");
    const selectedSet = new Set((selectedValues || []).map(String));

    let triggerText = allLabel;
    if (selectedSet.size === 1) {
      const onlyVal = Array.from(selectedSet)[0];
      const found = items.find((it) => String(it.value) === onlyVal);
      triggerText = found ? found.label : onlyVal;
    } else if (selectedSet.size > 1) {
      triggerText = `Đã chọn ${selectedSet.size} mục`;
    }

    const optionsHtml = items
      .map((it) => {
        const valStr = String(it.value);
        const checked = selectedSet.has(valStr) ? "checked" : "";
        return `
          <label class="multi-select-option">
            <input type="checkbox" value="${valStr}" ${checked} />
            <span>${it.label}</span>
          </label>
        `;
      })
      .join("");

    const searchHtml = filterKey === "province"
      ? `<div style="padding:6px 8px; border-bottom:1px solid rgba(148,163,184,0.25);"><input type="text" class="multi-select-search" placeholder="Tìm tỉnh/thành..." style="width:100%; box-sizing:border-box; padding:5px 8px; border:1px solid rgba(148,163,184,0.4); border-radius:6px; font-size:12px; background:transparent; color:inherit; outline:none;" /></div>`
      : "";

    container.innerHTML = `
      <button type="button" class="multi-select-trigger" title="${triggerText}">
        <span class="multi-select-label">${triggerText}</span>
        <span class="multi-select-caret">▼</span>
      </button>
      <div class="multi-select-dropdown">
        ${searchHtml}
        <div class="multi-select-actions">
          <button type="button" class="multi-select-action-btn" data-action="all">Tất cả</button>
          <button type="button" class="multi-select-action-btn" data-action="clear">Bỏ chọn</button>
        </div>
        ${optionsHtml}
      </div>
    `;

    if (wasOpen) {
      container.classList.add("open");
    }

    const searchInput = container.querySelector(".multi-select-search");
    if (searchInput) {
      const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
      searchInput.addEventListener("input", () => {
        const q = norm(searchInput.value.trim());
        container.querySelectorAll(".multi-select-option").forEach((opt) => {
          const txt = norm(opt.textContent);
          opt.style.display = !q || txt.includes(q) ? "" : "none";
        });
      });
    }

    const trigger = container.querySelector(".multi-select-trigger");
    trigger?.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = container.classList.contains("open");
      document.querySelectorAll(".multi-select.open").forEach((el) => el.classList.remove("open"));
      if (!isOpen) {
        container.classList.add("open");
        if (searchInput) setTimeout(() => searchInput.focus(), 0);
      }
    });

    const dropdown = container.querySelector(".multi-select-dropdown");
    dropdown?.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    container.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener("change", () => {
        const checkedVals = Array.from(
          container.querySelectorAll('input[type="checkbox"]:checked')
        ).map((el) => el.value);
        TDMX.STATE.setFilter(filterKey, checkedVals);
      });
    });

    container.querySelector('[data-action="all"]')?.addEventListener("click", () => {
      TDMX.STATE.setFilter(filterKey, []);
    });
    container.querySelector('[data-action="clear"]')?.addEventListener("click", () => {
      TDMX.STATE.setFilter(filterKey, []);
    });
  }

  function populateFilters(filters) {
    const opts = TDMX.ENGINE.getFilterOptions(filters);
    const selYear = document.getElementById("filter-year");
    const inpDateFrom = document.getElementById("filter-date-from");
    const inpDateTo = document.getElementById("filter-date-to");
    const dayOpts = ['<option value="">Tất cả</option>']
      .concat(Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">Ngày ${i + 1}</option>`))
      .join("");
    if (inpDateFrom) {
      inpDateFrom.innerHTML = dayOpts;
      inpDateFrom.value = filters.dateFrom || "";
    }
    if (inpDateTo) {
      inpDateTo.innerHTML = dayOpts;
      inpDateTo.value = filters.dateTo || "";
    }
    const selProdGroup = document.getElementById("filter-product-group");

    if (selYear) {
      selYear.innerHTML = opts.years.map((y) => `<option value="${y}">Năm ${y}</option>`).join("");
      if (!filters.year || filters.year === "ALL") {
        const defYear = String(opts.years[0] || 2026);
        TDMX.STATE.setFilter("year", defYear);
        selYear.value = defYear;
      } else {
        selYear.value = filters.year;
      }
    }

    renderMultiSelect(
      "filter-month",
      "month",
      opts.months.map((m) => ({ value: String(m), label: `Tháng ${m}` })),
      filters.month,
      `Tất cả tháng (${opts.months.length})`
    );

    renderMultiSelect(
      "filter-region",
      "region",
      opts.regions.map((r) => ({ value: r.region_id, label: r.region_name })),
      filters.region,
      `Toàn quốc (${opts.regions.length} vùng)`
    );

    const selectedRegions = Array.isArray(filters.region) ? filters.region : [];
    const visibleProvinces = opts.provinces.filter(
      (p) => selectedRegions.length === 0 || selectedRegions.includes(p.region_id)
    );
    renderMultiSelect(
      "filter-province",
      "province",
      visibleProvinces.map((p) => ({ value: p.province_id, label: p.province_name })),
      filters.province,
      `Tất cả (${visibleProvinces.length} tỉnh)`
    );

    renderMultiSelect(
      "filter-dept-group",
      "deptGroup",
      opts.deptGroups.map((g) => ({ value: g, label: g })),
      filters.deptGroup,
      `Tất cả Group PB (${opts.deptGroups.length})`
    );

    if (selProdGroup) {
      selProdGroup.innerHTML =
        `<option value="ALL">Tất cả Nhóm SP (${opts.productGroups.length})</option>` +
        opts.productGroups.map((g) => `<option value="${g}">${g}</option>`).join("");
      selProdGroup.value = filters.productGroup;
    }
  }

  function formatMultiScope(arr, allLabel, prefix = "") {
    if (!Array.isArray(arr) || arr.length === 0) return allLabel;
    if (arr.length <= 2) return arr.map((v) => (prefix ? `${prefix} ${v}` : v)).join(", ");
    return `${arr.length} ${prefix || "mục"} đã chọn`;
  }

  function formatScopeLabel(filters) {
    const parts = [
      filters.year === "ALL" ? "Tất cả năm" : `Năm ${filters.year}`,
      formatMultiScope(filters.month, "Tất cả tháng", "Tháng"),
      formatMultiScope(filters.region, "Toàn quốc"),
      formatMultiScope(filters.province, "Tất cả tỉnh")
    ];
    if (Array.isArray(filters.deptGroup) && filters.deptGroup.length > 0) {
      parts.push(`PB: ${filters.deptGroup.join(", ")}`);
    }
    if (filters.productGroup !== "ALL") parts.push(`SP: ${filters.productGroup}`);
    return parts.join(" • ");
  }

  function updateHeaderStatus(message, isError = false) {
    const el = document.getElementById("header-data-status");
    if (!el) return;
    el.innerHTML = `<span class="dot-live" style="${isError ? "background:#f43f5e;box-shadow:0 0 8px #f43f5e" : ""}"></span> ${message}`;
  }

  function renderMissingData(customError) {
    const root = document.getElementById("module-root");
    updateHeaderStatus("Chưa có dữ liệu đã xử lý", true);
    if (!root) return;
    root.innerHTML = `
      <div class="panel-card">
        <div class="empty-state">
          <p><strong>${customError || "Chưa tìm thấy dữ liệu đã xử lý từ 02_DATA_PROCESSED."}</strong></p>
          <p>Vui lòng chạy pipeline ETL (<code>03_SOURCE_CODE/run_tms_etl.py</code> hoặc <code>03_SOURCE_CODE/export_dashboard_data.py</code>) rồi bấm <strong>Làm mới dữ liệu</strong>.</p>
        </div>
      </div>
    `;
  }

  function renderCurrentView() {
    if (!TDMX.ENGINE.hasData()) {
      renderMissingData();
      return;
    }

    const meta = TDMX.ENGINE.getMeta();
    updateHeaderStatus(`${meta.source_name} • Cập nhật ${meta.last_processed_at}`);

    const st = TDMX.STATE.get();
    const filters = st.filters;

    populateFilters(filters);

    const actions = TDMX.ENGINE.getActionInsights(filters);
    const highAlertCount = actions.filter((a) => a.priority === "Cao").length;
    renderSidebar(st.activeModule, highAlertCount);

    const modMeta =
      TDMX.CONFIG.MODULES.find((m) => m.id === st.activeModule) || TDMX.CONFIG.MODULES[0];
    const titleEl = document.getElementById("module-title");
    const descEl = document.getElementById("module-desc");
    const scopeEl = document.getElementById("scope-summary");

    if (titleEl) titleEl.textContent = modMeta.label;
    if (descEl) descEl.textContent = modMeta.desc;
    if (scopeEl) scopeEl.textContent = formatScopeLabel(filters);

    const root = document.getElementById("module-root");
    if (!root) return;

    TDMX.CHARTS.destroyAll();
    const modImpl = TDMX.MODULES?.[st.activeModule];
    if (modImpl && typeof modImpl.render === "function") {
      try {
        modImpl.render(root, filters);
      } catch (err) {
        root.innerHTML = `<div class="panel-card"><div class="empty-state">Lỗi hiển thị dữ liệu: ${TDMX.UI.escapeHtml(err.message)}</div></div>`;
      }
    }
  }

  /**
   * Nut Lam moi du lieu: chi tai lai ket qua da xu ly moi nhat tu 02_DATA_PROCESSED
   * (khong tu chay lai ETL, khong sua RAW).
   */
  async function refreshProcessedData() {
    const btn = document.getElementById("btn-refresh-data");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Đang tải lại...";
    }

    try {
      if (global.location.protocol === "http:" || global.location.protocol === "https:") {
        const resp = await fetch(`../02_DATA_PROCESSED/tms_dashboard_data.json?t=${Date.now()}`, {
          cache: "no-store"
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}: Không đọc được 02_DATA_PROCESSED/tms_dashboard_data.json`);
        }
        global.TDMX_REAL_DATA = await resp.json();
        TDMX.STATE.triggerDataReload();
      } else {
        // Che do file:// offline: nap lai js/processedData.js voi cache-buster
        await new Promise((resolve, reject) => {
          const old = document.getElementById("tdmx-dynamic-reload");
          if (old) old.remove();
          const s = document.createElement("script");
          s.id = "tdmx-dynamic-reload";
          s.src = `js/processedData.js?t=${Date.now()}`;
          s.onload = resolve;
          s.onerror = () => reject(new Error("Không thể nạp lại tệp js/processedData.js."));
          document.head.appendChild(s);
        });
        TDMX.STATE.triggerDataReload();
      }
    } catch (err) {
      renderMissingData(`Lỗi làm mới dữ liệu: ${err.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Làm mới dữ liệu";
      }
    }
  }

  function openMobileSidebar() {
    document.getElementById("sidebar")?.classList.add("open");
    document.getElementById("sidebar-backdrop")?.classList.add("open");
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("sidebar-backdrop")?.classList.remove("open");
  }

  function bindGlobalEvents() {
    document.getElementById("filter-year")?.addEventListener("change", (e) => {
      TDMX.STATE.setFilter("year", e.target.value);
    });
    document.getElementById("filter-date-from")?.addEventListener("change", (e) => {
      TDMX.STATE.setFilter("dateFrom", e.target.value);
    });
    document.getElementById("filter-date-to")?.addEventListener("change", (e) => {
      TDMX.STATE.setFilter("dateTo", e.target.value);
    });
    document.addEventListener("click", () => {
      document.querySelectorAll(".multi-select.open").forEach((el) => el.classList.remove("open"));
    });
    document.getElementById("filter-product-group")?.addEventListener("change", (e) => {
      TDMX.STATE.setFilter("productGroup", e.target.value);
    });
    const btnRegionMode = document.getElementById("btn-region-mode");
    btnRegionMode?.addEventListener("click", () => {
      const current = TDMX.STATE.getFilters().regionMode || "old";
      const next = current === "old" ? "new" : "old";
      btnRegionMode.dataset.mode = next;
      btnRegionMode.textContent = next === "new" ? "Vùng mới" : "Vùng cũ";
      btnRegionMode.classList.toggle("btn-primary", next === "new");
      TDMX.STATE.setFilter("regionMode", next);
    });
    document.getElementById("btn-reset-filters")?.addEventListener("click", () => {
      if (btnRegionMode) {
        btnRegionMode.dataset.mode = "old";
        btnRegionMode.textContent = "Vùng cũ";
        btnRegionMode.classList.remove("btn-primary");
      }
      TDMX.STATE.resetFilters();
    });
    document.getElementById("btn-refresh-data")?.addEventListener("click", refreshProcessedData);

    document.getElementById("menu-toggle-btn")?.addEventListener("click", () => {
      const sb = document.getElementById("sidebar");
      if (sb?.classList.contains("open")) closeMobileSidebar();
      else openMobileSidebar();
    });
    document.getElementById("sidebar-backdrop")?.addEventListener("click", closeMobileSidebar);
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindGlobalEvents();
    TDMX.STATE.subscribe(() => renderCurrentView());

    // Render ngay neu da co du lieu tu processedData.js
    if (global.TDMX_REAL_DATA) {
      renderCurrentView();
    }

    // Neu dang chay tren HTTP server, uu tien fetch JSON moi nhat tu 02_DATA_PROCESSED
    if (global.location.protocol === "http:" || global.location.protocol === "https:") {
      fetch(`../02_DATA_PROCESSED/tms_dashboard_data.json?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json) {
            global.TDMX_REAL_DATA = json;
            renderCurrentView();
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!global.TDMX_REAL_DATA) renderCurrentView();
        });
    } else if (!global.TDMX_REAL_DATA) {
      renderCurrentView();
    }
  });

  global.addEventListener("load", () => {
    if (global.TDMX_REAL_DATA) renderCurrentView();
  });
})(window);
