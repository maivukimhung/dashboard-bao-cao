/**
 * Component dung chung: KPI Cards, Modal Xem chi tiet va Bang du lieu tuong tac
 * (tim kiem, sap xep, phan trang, xem chi tiet, xuat CSV).
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureModalRoot() {
    let root = document.getElementById("tdmx-detail-modal");
    if (root) return root;
    root = document.createElement("div");
    root.id = "tdmx-detail-modal";
    root.className = "modal-backdrop";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <h3 class="panel-title" id="tdmx-modal-title">Chi tiết bản ghi</h3>
          <button type="button" class="btn btn-sm btn-ghost" id="tdmx-modal-close">Đóng</button>
        </div>
        <div class="modal-body" id="tdmx-modal-body"></div>
      </div>
    `;
    document.body.appendChild(root);

    const close = () => root.classList.remove("open");
    root.querySelector("#tdmx-modal-close")?.addEventListener("click", close);
    root.addEventListener("click", (e) => {
      if (e.target === root) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && root.classList.contains("open")) close();
    });
    return root;
  }

  TDMX.UI = {
    escapeHtml,

    renderKpiGrid(cards, gridClass = "kpi-grid") {
      const html = cards
        .map((c) => {
          const tone = c.tone ? `tone-${c.tone}` : "";
          const badge = c.badge
            ? `<span class="badge badge-${c.badge.type || "info"}">${escapeHtml(c.badge.text)}</span>`
            : "";
          return `
            <div class="kpi-card ${tone}">
              <div class="kpi-top">
                <span class="kpi-label">${escapeHtml(c.label)}</span>
                ${badge}
              </div>
              <div class="kpi-value">${escapeHtml(c.value)}</div>
              <div class="kpi-sub">
                <span>${c.sub || ""}</span>
                ${c.subRight ? `<span>${c.subRight}</span>` : ""}
              </div>
            </div>
          `;
        })
        .join("");
      return `<div class="${gridClass}">${html}</div>`;
    },

    openDetailModal(title, fields) {
      const root = ensureModalRoot();
      const titleEl = root.querySelector("#tdmx-modal-title");
      const bodyEl = root.querySelector("#tdmx-modal-body");
      if (titleEl) titleEl.textContent = title || "Chi tiết";
      if (bodyEl) {
        const itemsHtml = (fields || [])
          .map(
            (f) => `
              <div class="detail-item">
                <span class="detail-label">${escapeHtml(f.label)}</span>
                <span class="detail-value">${f.html ? f.html : escapeHtml(f.value ?? "—")}</span>
              </div>
            `
          )
          .join("");
        bodyEl.innerHTML = `<div class="detail-grid">${itemsHtml}</div>`;
      }
      root.classList.add("open");
    },

    /**
     * Render va gan su kien cho bang du lieu co tim kiem, sap xep, phan trang, xem chi tiet va xuat CSV.
     */
    mountTable(containerId, config) {
      const container = document.getElementById(containerId);
      if (!container) return;

      let searchQuery = config.initialSearch || "";
      let sortKey = config.defaultSortKey || null;
      let sortDir = config.defaultSortDir || "desc";
      let pageSize = config.pageSize || 15;
      let currentPage = 1;
      const hasDetail = typeof config.onDetail === "function";

      function getSortedFilteredRows() {
        let list = config.rows.slice();
        if (searchQuery.trim() !== "") {
          const q = searchQuery.trim().toLowerCase();
          list = list.filter((row) =>
            config.columns.some((col) => {
              const raw = col.searchVal ? col.searchVal(row) : row[col.key];
              return String(raw ?? "").toLowerCase().includes(q);
            })
          );
        }
        if (sortKey) {
          const col = config.columns.find((c) => c.key === sortKey);
          list.sort((a, b) => {
            const va = col?.sortVal ? col.sortVal(a) : a[sortKey];
            const vb = col?.sortVal ? col.sortVal(b) : b[sortKey];
            if (typeof va === "number" && typeof vb === "number") {
              return sortDir === "asc" ? va - vb : vb - va;
            }
            const sa = String(va ?? "").localeCompare(String(vb ?? ""), "vi");
            return sortDir === "asc" ? sa : -sa;
          });
        }
        return list;
      }

      function renderBody() {
        const list = getSortedFilteredRows();
        const totalRows = list.length;
        const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        const startIdx = (currentPage - 1) * pageSize;
        const visibleRows = list.slice(startIdx, startIdx + pageSize);

        const thead =
          config.columns
            .map((col) => {
              const cls = col.align === "right" ? "num" : "";
              const ind = sortKey === col.key ? (sortDir === "asc" ? "▲" : "▼") : "";
              return `<th class="${cls}" data-sort="${escapeHtml(col.key)}">${escapeHtml(
                col.label
              )}<span class="sort-ind">${ind}</span></th>`;
            })
            .join("") + (hasDetail ? `<th class="no-sort">Thao tác</th>` : "");

        const colSpan = config.columns.length + (hasDetail ? 1 : 0);
        const tbody =
          visibleRows.length === 0
            ? `<tr><td colspan="${colSpan}" class="empty-state">${escapeHtml(
                config.emptyText || "Không có dữ liệu phù hợp bộ lọc / từ khóa tìm kiếm."
              )}</td></tr>`
            : visibleRows
                .map((row, rIdx) => {
                  const tds = config.columns
                    .map((col) => {
                      const cls = col.align === "right" ? "num" : "";
                      let content;
                      if (col.render) {
                        content = col.render(row);
                      } else if (col.format) {
                        content = escapeHtml(col.format(row[col.key], row));
                      } else {
                        content = escapeHtml(row[col.key]);
                      }
                      return `<td class="${cls}">${content}</td>`;
                    })
                    .join("");
                  const detailTd = hasDetail
                    ? `<td><button type="button" class="btn btn-sm btn-row-detail" data-row-idx="${rIdx}">Xem chi tiết</button></td>`
                    : "";
                  return `<tr>${tds}${detailTd}</tr>`;
                })
                .join("");

        const theadEl = container.querySelector("thead tr");
        const tbodyEl = container.querySelector("tbody");
        const countEl = container.querySelector(".table-count-info");
        const pageInfoEl = container.querySelector(".page-info");
        const prevBtn = container.querySelector(".btn-page-prev");
        const nextBtn = container.querySelector(".btn-page-next");

        if (theadEl) theadEl.innerHTML = thead;
        if (tbodyEl) tbodyEl.innerHTML = tbody;
        if (countEl) {
          const from = totalRows === 0 ? 0 : startIdx + 1;
          const to = Math.min(totalRows, startIdx + visibleRows.length);
          countEl.textContent = `Hiển thị ${from}–${to} / ${totalRows} dòng`;
        }
        if (pageInfoEl) {
          pageInfoEl.textContent = `Trang ${currentPage} / ${totalPages}`;
        }
        if (prevBtn) prevBtn.disabled = currentPage <= 1;
        if (nextBtn) nextBtn.disabled = currentPage >= totalPages;

        container.querySelectorAll("thead th[data-sort]").forEach((th) => {
          th.onclick = () => {
            const k = th.getAttribute("data-sort");
            if (sortKey === k) {
              sortDir = sortDir === "asc" ? "desc" : "asc";
            } else {
              sortKey = k;
              sortDir = "desc";
            }
            currentPage = 1;
            renderBody();
          };
        });

        if (hasDetail) {
          container.querySelectorAll(".btn-row-detail").forEach((btn) => {
            btn.addEventListener("click", () => {
              const i = Number(btn.getAttribute("data-row-idx"));
              if (visibleRows[i]) config.onDetail(visibleRows[i]);
            });
          });
        }
      }

      const sizeOptions = [10, 15, 25, 50, 100];
      if (!sizeOptions.includes(pageSize)) sizeOptions.unshift(pageSize);

      container.innerHTML = `
        <div class="panel-header">
          <div>
            <h3 class="panel-title">${escapeHtml(config.title)}</h3>
            ${config.subtitle ? `<p class="panel-subtitle">${escapeHtml(config.subtitle)}</p>` : ""}
          </div>
          <div class="table-toolbar">
            <button type="button" class="btn btn-sm btn-export-csv">Xuất CSV</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr></tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <div class="pagination-bar">
          <span class="panel-subtitle table-count-info"></span>
          <div class="pagination-controls">
            <label class="page-size-label">
              Số dòng:
              <select class="page-size-select">
                ${sizeOptions
                  .map(
                    (n) =>
                      `<option value="${n}" ${n === pageSize ? "selected" : ""}>${n}</option>`
                  )
                  .join("")}
              </select>
            </label>
            <button type="button" class="btn btn-sm btn-page-prev">← Trước</button>
            <span class="page-info">Trang 1 / 1</span>
            <button type="button" class="btn btn-sm btn-page-next">Sau →</button>
          </div>
        </div>
      `;

      container.querySelector(".page-size-select").addEventListener("change", (e) => {
        pageSize = Number(e.target.value) || 15;
        currentPage = 1;
        renderBody();
      });

      container.querySelector(".btn-page-prev").addEventListener("click", () => {
        if (currentPage > 1) {
          currentPage -= 1;
          renderBody();
        }
      });

      container.querySelector(".btn-page-next").addEventListener("click", () => {
        currentPage += 1;
        renderBody();
      });

      container.querySelector(".btn-export-csv").addEventListener("click", () => {
        const list = getSortedFilteredRows();
        const headers = config.columns.map((c) => c.label);
        const rows = list.map((r) =>
          config.columns.map((c) => {
            if (c.exportVal) return c.exportVal(r);
            if (c.format) return c.format(r[c.key], r);
            return r[c.key] ?? "";
          })
        );
        TDMX.ENGINE.exportCSV(config.exportFilename || "tdmx_bddk_report.csv", headers, rows);
      });

      renderBody();
    }
  };
})(window);
