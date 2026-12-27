/**
 * Module 10: Hanh dong (AI Action Center - Phat hien bat thuong & Theo doi xu ly)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  TDMX.MODULES.actions = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;

      const actions = E.getActionInsights(filters);
      const orders = E.getOrderDetails(filters).filter(
        (o) => o.status === "Quá hạn" || o.status === "Đơn tồn" || o.status === "Chờ nghiệm thu"
      );

      const highCnt = actions.filter((a) => a.priority === "Cao").length;
      const medCnt = actions.filter((a) => a.priority === "Trung bình").length;
      const doneCnt = actions.filter((a) => TDMX.STATE.getActionStatus(a.id) === "Đã xử lý").length;

      const cards = [
        {
          label: "Tổng đề xuất hành động",
          value: F.int(actions.length),
          tone: actions.length > 0 ? "warn" : "good",
          badge: { type: "info", text: "AI Rule Engine" },
          sub: `Quét tự động theo bộ lọc hiện tại`,
          subRight: `Ưu tiên cao: <strong>${highCnt}</strong>`
        },
        {
          label: "Cảnh báo ưu tiên Cao",
          value: F.int(highCnt),
          tone: highCnt > 0 ? "bad" : "good",
          badge: { type: highCnt > 0 ? "bad" : "good", text: highCnt > 0 ? "Cần xử lý ngay" : "Ổn định" },
          sub: `Lỗi bảo hành, thiếu định biên, quá hạn SLA`,
          subRight: `Trung bình: <strong>${medCnt}</strong>`
        },
        {
          label: "Tiến độ xử lý hành động",
          value: `${doneCnt} / ${actions.length}`,
          tone: "good",
          badge: {
            type: "good",
            text: actions.length ? F.pct((doneCnt / actions.length) * 100, 0) : "100%"
          },
          sub: `Lưu trạng thái theo phiên làm việc`,
          subRight: `Cập nhật tức thì`
        },
        {
          label: "Đơn cần đốc thúc (Mẫu)",
          value: F.int(orders.length),
          tone: orders.length > 30 ? "warn" : "cyan",
          badge: { type: "warn", text: "Quá hạn / Tồn / Chờ NT" },
          sub: `Chi tiết từng mã đơn từ fact_order`,
          subRight: `Sẵn sàng giao việc`
        }
      ];

      const actionCardsHtml =
        actions.length === 0
          ? `<div class="panel-card"><div class="empty-state">Không phát hiện chỉ số nào vượt ngưỡng cảnh báo trong phạm vi bộ lọc đang chọn. Toàn bộ hệ thống đang vận hành đạt chuẩn!</div></div>`
          : `<div class="action-list">
              ${actions
                .map((act) => {
                  const status = TDMX.STATE.getActionStatus(act.id);
                  const prioClass = act.priority.split(" ")[0];
                  const prioBadge =
                    act.priority === "Cao" ? "bad" : act.priority === "Trung bình" ? "warn" : "info";
                  const statusBadge =
                    status === "Đã xử lý" ? "good" : status === "Đang xử lý" ? "info" : "warn";
                  return `
                    <div class="action-card prio-${prioClass}">
                      <div class="action-meta">
                        <span class="action-scope">${escapeHtml(act.scope)}</span>
                        <div style="display:flex;gap:6px;align-items:center">
                          ${F.statusBadge(prioBadge, `Ưu tiên ${act.priority}`)}
                          ${F.statusBadge("info", act.module)}
                        </div>
                      </div>
                      <div class="action-issue">${escapeHtml(act.issue)}</div>
                      <div class="action-impact">Tác động: ${escapeHtml(act.impact)}</div>
                      <div class="action-rec"><strong>Đề xuất:</strong> ${escapeHtml(act.recommendation)}</div>
                      <div class="action-footer">
                        <span>Trạng thái: ${F.statusBadge(statusBadge, status)}</span>
                        <div style="display:flex;gap:6px">
                          <button type="button" class="btn btn-sm act-status-btn" data-id="${act.id}" data-next="Đang xử lý">Nhận xử lý</button>
                          <button type="button" class="btn btn-sm btn-primary act-status-btn" data-id="${act.id}" data-next="Đã xử lý">Hoàn tất</button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>`;

      root.innerHTML = `
        ${TDMX.UI.renderKpiGrid(cards)}

        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Danh sách Hành động khuyến nghị (AI Action Center)</h3>
              <p class="panel-subtitle">Tự động sinh từ ngưỡng kiểm soát Chất lượng, Định biên, Tồn/Quá hạn, Bán kèm & Chi phí</p>
            </div>
            <button type="button" class="btn btn-sm" id="act-export-btn">Xuất Kế hoạch Hành động (CSV)</button>
          </div>
          ${actionCardsHtml}
        </div>

        <div class="panel-card" id="act-stuck-orders"></div>
      `;

      root.querySelectorAll(".act-status-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          const next = btn.getAttribute("data-next");
          TDMX.STATE.setActionStatus(id, next);
        });
      });

      document.getElementById("act-export-btn")?.addEventListener("click", () => {
        const headers = ["Mã", "Ưu tiên", "Module", "Phạm vi", "Vấn đề", "Tác động", "Khuyến nghị", "Trạng thái"];
        const rows = actions.map((a) => [
          a.id,
          a.priority,
          a.module,
          a.scope,
          a.issue,
          a.impact,
          a.recommendation,
          TDMX.STATE.getActionStatus(a.id)
        ]);
        TDMX.ENGINE.exportCSV("TDMX_BDDK_KeHoach_HanhDong.csv", headers, rows);
      });

      TDMX.UI.mountTable("act-stuck-orders", {
        title: "Danh sách đơn Tồn / Quá hạn / Chờ nghiệm thu cần đốc thúc",
        subtitle: "Lọc từ fact_order để xử lý dứt điểm đơn tồn và mở khóa ghi nhận doanh thu",
        searchPlaceholder: "Tìm mã đơn, tỉnh, KTV, trạng thái...",
        exportFilename: "TDMX_BDDK_DonTon_QuaHan.csv",
        defaultSortKey: "created_date",
        defaultSortDir: "desc",
        pageSize: 15,
        rows: orders,
        columns: [
          { key: "order_id", label: "Mã đơn" },
          { key: "province_name", label: "Tỉnh/TP" },
          { key: "service_name", label: "Thiết bị / Dịch vụ" },
          { key: "staff_name", label: "KTV phụ trách" },
          { key: "created_date", label: "Ngày tạo" },
          { key: "due_date", label: "Hạn SLA" },
          {
            key: "status",
            label: "Tình trạng",
            render: (r) => {
              const map = { "Quá hạn": "bad", "Đơn tồn": "warn", "Chờ nghiệm thu": "info" };
              return F.statusBadge(map[r.status] || "warn", r.status);
            }
          }
        ]
      });
    }
  };
})(window);
