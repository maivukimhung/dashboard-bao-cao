/**
 * Quan ly trang thai bo loc toan cuc (Nam, Thang, Vung, Tinh, Group phong ban, Nhom san pham)
 * va trang thai module / tab dang chon.
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});

  const DEFAULT_FILTERS = {
    year: "ALL",
    month: [],
    dateFrom: "",
    dateTo: "",
    region: [],
    province: [],
    deptGroup: [],
    productGroup: "ALL",
    regionMode: "old"
  };

  function cloneDefaultFilters() {
    return {
      year: DEFAULT_FILTERS.year,
      month: [],
      dateFrom: "",
      dateTo: "",
      region: [],
      province: [],
      deptGroup: [],
      productGroup: DEFAULT_FILTERS.productGroup,
      regionMode: DEFAULT_FILTERS.regionMode
    };
  }

  const MULTI_KEYS = new Set(["month", "region", "province", "deptGroup"]);

  let state = {
    activeModule: "overview",
    activeMappingTab: "province_region",
    filters: cloneDefaultFilters(),
    actionStatuses: loadActionStatuses()
  };

  const listeners = new Set();

  function loadActionStatuses() {
    try {
      const raw = global.localStorage.getItem("tdmx_bddk_action_statuses");
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveActionStatuses() {
    try {
      global.localStorage.setItem(
        "tdmx_bddk_action_statuses",
        JSON.stringify(state.actionStatuses)
      );
    } catch (_) {}
  }

  function notify(reason) {
    listeners.forEach((fn) => fn(state, reason));
  }

  TDMX.STATE = {
    get() {
      return state;
    },
    getFilters() {
      return {
        ...state.filters,
        month: [...state.filters.month],
        region: [...state.filters.region],
        province: [...state.filters.province],
        deptGroup: [...state.filters.deptGroup]
      };
    },
    setFilter(key, value) {
      let nextVal = value;
      if (MULTI_KEYS.has(key)) {
        if (!value || value === "ALL") {
          nextVal = [];
        } else if (Array.isArray(value)) {
          nextVal = value.map(String);
        } else {
          nextVal = [String(value)];
        }
        const prev = state.filters[key] || [];
        if (
          prev.length === nextVal.length &&
          prev.every((v, idx) => v === nextVal[idx])
        ) {
          return;
        }
      } else if (state.filters[key] === nextVal) {
        return;
      }

      state.filters[key] = nextVal;

      const provinces = global.TDMX_REAL_DATA?.dimensions?.provinces || [];
      if (key === "regionMode") {
      state.filters.region = [];
      state.filters.province = [];
    }
    if (key === "region" && nextVal.length > 0 && state.filters.province.length > 0) {
        state.filters.province = state.filters.province.filter((provName) => {
          const match = provinces.find((p) => p.tinh === provName);
          return match && nextVal.includes(match.vung);
        });
      }

      notify("filter");
    },
    resetFilters() {
      state.filters = cloneDefaultFilters();
      notify("filter");
    },
    setModule(moduleId) {
      if (state.activeModule === moduleId) return;
      state.activeModule = moduleId;
      notify("module");
    },
    setMappingTab(tabId) {
      if (state.activeMappingTab === tabId) return;
      state.activeMappingTab = tabId;
      notify("tab");
    },
    getActionStatus(actionKey) {
      return state.actionStatuses[actionKey] || "Mới đề xuất";
    },
    setActionStatus(actionKey, statusLabel) {
      state.actionStatuses[actionKey] = statusLabel;
      saveActionStatuses();
      notify("action");
    },
    triggerDataReload() {
      notify("reload");
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})(window);
