/**
 * Module: Kiem soat Du lieu & Ket qua Mapping (Ket noi truc tiep 02_DATA_PROCESSED)
 * Bao gom 4 khu vuc:
 * A. Tong quan du lieu (RAW, Processed, Thanh cong, Chua Mapping, Thoi gian, Trang thai)
 * B. Ket qua 4 bang Mapping (Tinh->Vung, Phong ban->Bo phan, Bo phan->Group, San pham->Group)
 * C. Kiem soat chat luong (Ty le thanh cong, Chua mapping, Trung/Xung dot, Doi soat RAW vs Processed)
 * D. Chi tiet du lieu da xu ly (Xem chi tiet, Tim kiem, Loc, Phan trang)
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  TDMX.MODULES = TDMX.MODULES || {};

  function renderMappingTabContent(tabId, mappingTables, filters) {
    const F = TDMX.FMT;
    const UI = TDMX.UI;

    if (tabId === "province_region") {
      UI.mountTable("dc-mapping-table", {
        title: "Bảng 1: Mapping Tỉnh/Thành → Vùng (MAP_TINH_VUNG.csv)",
        subtitle: "Hỗ trợ cơ cấu cũ (đến 31/12/2026) & cơ cấu mới (từ 01/01/2027) kèm số liệu thực tế từ TMS",
        searchPlaceholder: "Tìm tỉnh hoặc vùng...",
        exportFilename: "Mapping_Tinh_Vung_ThucTe.csv",
        defaultSortKey: "so_dong_tms",
        defaultSortDir: "desc",
        pageSize: 15,
        rows: mappingTables.province_region,
        columns: [
          { key: "tinh_cu", label: "Tỉnh cũ (≤ 2026)" },
          { key: "vung_cu", label: "Vùng cũ (≤ 2026)" },
          { key: "tinh_moi", label: "Tỉnh mới (≥ 2027)" },
          { key: "vung_moi", label: "Vùng mới (≥ 2027)" },
          { key: "so_dong_tms", label: "Số dòng TMS", align: "right", format: (v) => F.int(v) },
          { key: "san_luong_tms", label: "Sản lượng", align: "right", format: (v) => F.int(v) },
          { key: "doanh_thu_tms", label: "Doanh thu", align: "right", format: (v) => F.currency(v) }
        ],
        onDetail: (r) =>
          UI.openDetailModal(`Chi tiết Mapping Tỉnh: ${r.tinh_cu}`, [
            { label: "Tỉnh cũ (≤ 31/12/2026)", value: r.tinh_cu },
            { label: "Vùng cũ (≤ 31/12/2026)", value: r.vung_cu },
            { label: "Tỉnh mới (≥ 01/01/2027)", value: r.tinh_moi },
            { label: "Vùng mới (≥ 01/01/2027)", value: r.vung_moi },
            { label: "Số dòng TMS phát sinh", value: F.int(r.so_dong_tms) },
            { label: "Sản lượng ghi nhận", value: F.int(r.san_luong_tms) },
            { label: "Doanh thu ghi nhận", value: F.currency(r.doanh_thu_tms) }
          ])
      });
      return;
    }

    if (tabId === "dept_bophan") {
      UI.mountTable("dc-mapping-table", {
        title: "Bảng 2: Mapping Tầng 1 — Tên phòng ban → Bộ phận (MAP_PHONG_BAN_BO_PHAN.csv)",
        subtitle: "Hiển thị đầy đủ 71 phòng ban chuẩn hóa, trạng thái liên kết Tầng 2 và số dòng TMS",
        searchPlaceholder: "Tìm tên phòng ban hoặc bộ phận...",
        exportFilename: "Mapping_PhongBan_BoPhan_ThucTe.csv",
        defaultSortKey: "so_dong_tms",
        defaultSortDir: "desc",
        pageSize: 15,
        rows: mappingTables.dept_bophan,
        columns: [
          { key: "ten_phong_ban", label: "Tên phòng ban gốc" },
          { key: "bo_phan", label: "Bộ phận (Tầng 1)" },
          { key: "group_phong_ban", label: "Group phòng ban (Tầng 2)" },
          {
            key: "trang_thai",
            label: "Trạng thái",
            render: (r) =>
              F.statusBadge(r.trang_thai === "MATCHED" ? "good" : "warn", r.trang_thai)
          },
          { key: "so_dong_tms", label: "Số dòng TMS", align: "right", format: (v) => F.int(v) },
          { key: "doanh_thu_tms", label: "Doanh thu", align: "right", format: (v) => F.compactCurrency(v) }
        ],
        onDetail: (r) =>
          UI.openDetailModal("Chi tiết Mapping Phòng ban", [
            { label: "Tên phòng ban", value: r.ten_phong_ban },
            { label: "Bộ phận (Tầng 1)", value: r.bo_phan },
            { label: "Group phòng ban (Tầng 2)", value: r.group_phong_ban },
            { label: "Trạng thái Mapping", value: r.trang_thai },
            { label: "Số dòng TMS", value: F.int(r.so_dong_tms) },
            { label: "Sản lượng TMS", value: F.int(r.san_luong_tms) },
            { label: "Doanh thu TMS", value: F.currency(r.doanh_thu_tms) }
          ])
      });
      return;
    }

    if (tabId === "bophan_group") {
      UI.mountTable("dc-mapping-table", {
        title: "Bảng 3: Mapping Tầng 2 — Bộ phận → Group phòng ban (MAP_BO_PHAN_GROUP.csv)",
        subtitle: "Quy tắc gom nhóm 7 Bộ phận thành 4 Group phòng ban điều hành",
        searchPlaceholder: "Tìm bộ phận hoặc group...",
        exportFilename: "Mapping_BoPhan_Group_ThucTe.csv",
        defaultSortKey: "so_dong_tms",
        defaultSortDir: "desc",
        pageSize: 10,
        rows: mappingTables.bophan_group,
        columns: [
          { key: "bo_phan", label: "Bộ phận" },
          { key: "group_phong_ban", label: "Group phòng ban" },
          { key: "so_dong_tms", label: "Số dòng TMS", align: "right", format: (v) => F.int(v) },
          { key: "san_luong_tms", label: "Sản lượng", align: "right", format: (v) => F.int(v) },
          { key: "doanh_thu_tms", label: "Doanh thu", align: "right", format: (v) => F.currency(v) }
        ],
        onDetail: (r) =>
          UI.openDetailModal(`Chi tiết Bộ phận: ${r.bo_phan}`, [
            { label: "Bộ phận", value: r.bo_phan },
            { label: "Group phòng ban", value: r.group_phong_ban },
            { label: "Số dòng TMS", value: F.int(r.so_dong_tms) },
            { label: "Sản lượng", value: F.int(r.san_luong_tms) },
            { label: "Doanh thu", value: F.currency(r.doanh_thu_tms) }
          ])
      });
      return;
    }

    UI.mountTable("dc-mapping-table", {
      title: "Bảng 4: Mapping Mã sản phẩm → Group sản phẩm (Product_Master_Catalog.csv)",
      subtitle: "Danh mục chuẩn 497 mã (202 TÍNH, 295 KHÔNG) + quy tắc mặc định TLLN cho mã mới",
      searchPlaceholder: "Tìm mã sản phẩm, tên sản phẩm, group...",
      exportFilename: "Mapping_MaSanPham_Group_ThucTe.csv",
      defaultSortKey: "doanh_thu_tms",
      defaultSortDir: "desc",
      pageSize: 15,
      rows: mappingTables.product_group,
      columns: [
        { key: "ma_san_pham", label: "Mã sản phẩm" },
        { key: "ten_san_pham", label: "Tên sản phẩm" },
        { key: "group_code", label: "Group Code" },
        { key: "group_ten", label: "Group tên sản phẩm" },
        {
          key: "loai_tinh_khong",
          label: "LOẠI (DT/SL)",
          render: (r) =>
            F.statusBadge(r.loai_tinh_khong === "TÍNH" ? "good" : "warn", r.loai_tinh_khong)
        },
        { key: "so_dong_tms", label: "Số dòng TMS", align: "right", format: (v) => F.int(v) },
        { key: "san_luong_tms", label: "Sản lượng", align: "right", format: (v) => F.int(v) },
        { key: "doanh_thu_tms", label: "Doanh thu", align: "right", format: (v) => F.compactCurrency(v) }
      ],
      onDetail: (r) =>
        UI.openDetailModal(`Chi tiết Sản phẩm: ${r.ma_san_pham}`, [
          { label: "Mã sản phẩm", value: r.ma_san_pham },
          { label: "Tên sản phẩm", value: r.ten_san_pham },
          { label: "Tên viết tắt chuẩn", value: r.ten_viet_tat || "—" },
          { label: "Group Code", value: r.group_code },
          { label: "Group tên sản phẩm", value: r.group_ten },
          { label: "Cờ LOẠI (TÍNH/KHÔNG)", value: r.loai_tinh_khong },
          { label: "Trạng thái danh mục", value: r.trang_thai },
          { label: "Số dòng TMS", value: F.int(r.so_dong_tms) },
          { label: "Sản lượng ghi nhận", value: F.int(r.san_luong_tms) },
          { label: "Doanh thu ghi nhận", value: F.currency(r.doanh_thu_tms) }
        ])
    });
  }

  TDMX.MODULES.dataControl = {
    render(root, filters) {
      const E = TDMX.ENGINE;
      const F = TDMX.FMT;
      const UI = TDMX.UI;
      const C = TDMX.CONFIG.COLORS;

      const meta = E.getMeta();
      if (!meta) {
        root.innerHTML = `<div class="panel-card"><div class="empty-state">Chưa có dữ liệu đã xử lý trong <code>02_DATA_PROCESSED</code>. Vui lòng chạy pipeline ETL trước khi xem.</div></div>`;
        return;
      }

      const filtered = E.getSummary(filters);
      const mappingTables = E.getMappingTables(filters);
      const qc = E.getQcControl();
      const detailRecords = E.getDetailRecords(filters);
      const activeTab = TDMX.STATE.get().activeMappingTab || "province_region";

      const matchRate =
        meta.processed_rows > 0 ? (meta.fully_mapped_rows / meta.processed_rows) * 100 : 0;

      // A. Tong quan du lieu (6 chi so bat buoc)
      const kpiCards = [
        {
          label: "Tổng số dòng RAW",
          value: F.int(meta.raw_rows),
          tone: "cyan",
          badge: { type: "info", text: meta.raw_source_name },
          sub: `Đã lọc trùng: <strong>${F.int(meta.duplicate_item_rows)}</strong> dòng`,
          subRight: `Theo Mã item vận đơn`
        },
        {
          label: "Tổng dòng Đã xử lý",
          value: F.int(meta.processed_rows),
          tone: "good",
          badge: { type: "good", text: "02_DATA_PROCESSED" },
          sub: `TÍNH: <strong>${F.int(meta.tinh_rows)}</strong>`,
          subRight: `KHÔNG: <strong>${F.int(meta.khong_rows)}</strong>`
        },
        {
          label: "Mapping thành công",
          value: F.int(meta.fully_mapped_rows),
          tone: "good",
          badge: { type: "good", text: F.pct(matchRate) },
          sub: `Địa lý: <strong>${F.int(meta.geo_ok)}</strong>`,
          subRight: `Phòng ban: <strong>${F.int(meta.dept_ok)}</strong>`
        },
        {
          label: "Số dòng chưa Mapping",
          value: F.int(meta.unmapped_rows),
          tone: meta.unmapped_rows === 0 ? "good" : "bad",
          badge: {
            type: meta.unmapped_rows === 0 ? "good" : "bad",
            text: meta.unmapped_rows === 0 ? "0 lỗi TMS" : "Cần xử lý"
          },
          sub: `Cảnh báo cấu hình: <strong>${qc.unmapped_items.length}</strong>`,
          subRight: `Trùng/Xung đột: <strong>${qc.duplicates_conflicts.length}</strong>`
        },
        {
          label: "Thời gian xử lý gần nhất",
          value: meta.last_processed_at.split(" ")[1] || meta.last_processed_at,
          tone: "cyan",
          badge: { type: "info", text: meta.last_processed_at.split(" ")[0] || "" },
          sub: `Nguồn: <strong>${meta.source_name}</strong>`,
          subRight: `Không tự chạy lại ETL`
        },
        {
          label: "Trạng thái xử lý dữ liệu",
          value: meta.pipeline_status,
          tone: meta.pipeline_status === "THÀNH CÔNG" ? "good" : "warn",
          badge: {
            type: meta.pipeline_status === "THÀNH CÔNG" ? "good" : "warn",
            text: `SL: ${F.int(meta.total_qty)}`
          },
          sub: `Tổng DT: <strong>${F.compactCurrency(meta.total_revenue)}</strong>`,
          subRight: `BDĐK + Khách lẻ`
        }
      ];

      const tabs = [
        { id: "province_region", label: `1. Tỉnh → Vùng (${mappingTables.province_region.length})` },
        { id: "dept_bophan", label: `2. Phòng ban → Bộ phận (${mappingTables.dept_bophan.length})` },
        { id: "bophan_group", label: `3. Bộ phận → Group (${mappingTables.bophan_group.length})` },
        { id: "product_group", label: `4. Sản phẩm → Group (${mappingTables.product_group.length})` }
      ];

      root.innerHTML = `
        <div class="callout-banner">
          <div>
            <strong>Kết quả theo Bộ lọc hiện tại:</strong>
            Số dòng: <strong>${F.int(filtered.totalRows)}</strong> •
            Sản lượng: <strong>${F.int(filtered.actualQty)}</strong> •
            Tổng Doanh thu: <strong>${F.currency(filtered.totalRevenue)}</strong>
            (BDĐK: <strong>${F.compactCurrency(filtered.bddkRevenue)}</strong> | Khách lẻ: <strong>${F.compactCurrency(filtered.crossSellRevenue)}</strong>)
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="dc-btn-view-audit-summary">
            Xem chi tiết đối soát
          </button>
        </div>

        ${UI.renderKpiGrid(kpiCards)}

        <div class="charts-grid">
          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Tỷ lệ Mapping thành công theo 3 lớp (%)</h3>
                <p class="panel-subtitle">Đo lường độ phủ Địa lý, Phòng ban 2 tầng & Sản phẩm trên ${F.int(meta.processed_rows)} dòng thực tế</p>
              </div>
            </div>
            <div class="chart-box short">
              <canvas id="dc-qc-rate-chart"></canvas>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-header">
              <div>
                <h3 class="panel-title">Doanh thu theo Group sản phẩm (BDĐK vs Khách lẻ)</h3>
                <p class="panel-subtitle">Tự động cập nhật theo bộ lọc Tỉnh/Vùng, Group phòng ban & Nhóm sản phẩm</p>
              </div>
            </div>
            <div class="chart-box short">
              <canvas id="dc-rev-group-chart"></canvas>
            </div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">Khu vực B: Kết quả 4 Bảng Mapping chuẩn</h3>
              <p class="panel-subtitle">Chọn bảng để kiểm tra quy tắc Mapping và sản lượng/doanh thu thực tế tương ứng</p>
            </div>
          </div>
          <div class="tab-bar" id="dc-mapping-tabs">
            ${tabs
              .map(
                (t) =>
                  `<button type="button" class="tab-btn ${t.id === activeTab ? "active" : ""}" data-tab="${t.id}">${t.label}</button>`
              )
              .join("")}
          </div>
          <div id="dc-mapping-table"></div>
        </div>

        <div class="panel-card" id="dc-reconcile-table"></div>

        <div class="charts-grid">
          <div class="panel-card" id="dc-unmapped-table"></div>
          <div class="panel-card" id="dc-dup-table"></div>
        </div>

        <div class="panel-card" id="dc-detail-records-table"></div>
      `;

      // Bind sub-tabs
      root.querySelectorAll("#dc-mapping-tabs .tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          TDMX.STATE.setMappingTab(btn.getAttribute("data-tab"));
        });
      });

      document.getElementById("dc-btn-view-audit-summary")?.addEventListener("click", () => {
        UI.openDetailModal("Tổng hợp Đối soát Dữ liệu RAW & Processed", [
          { label: "File RAW nguồn", value: meta.raw_source_name },
          { label: "File Processed", value: meta.source_name },
          { label: "Tổng dòng RAW", value: F.int(meta.raw_rows) },
          { label: "Dòng trùng Mã item vận đơn đã loại", value: F.int(meta.duplicate_item_rows) },
          { label: "Tổng dòng Processed hợp lệ", value: F.int(meta.processed_rows) },
          { label: "Số dòng Mapping thành công đủ 3 lớp", value: `${F.int(meta.fully_mapped_rows)} (${F.pct(matchRate)})` },
          { label: "Số dòng chưa Mapping", value: F.int(meta.unmapped_rows) },
          { label: "Tổng Sản lượng (TÍNH)", value: F.int(meta.total_qty) },
          { label: "Doanh thu BDĐK", value: F.currency(meta.total_rev_bddk) },
          { label: "Doanh thu Khách lẻ", value: F.currency(meta.total_rev_khach_le) },
          { label: "Tổng Doanh thu ghi nhận", value: F.currency(meta.total_revenue) },
          { label: "Thời gian xử lý gần nhất", value: meta.last_processed_at }
        ]);
      });

      // Charts
      const pRate = (num) => +(meta.processed_rows > 0 ? (num / meta.processed_rows) * 100 : 0).toFixed(2);
      TDMX.CHARTS.renderBar(
        "dc-qc-rate-chart",
        ["Địa lý (Kho→Tỉnh→Vùng)", "Phòng ban 2 tầng", "Sản phẩm (TÍNH/KHÔNG)", "Toàn vẹn cả 3 lớp"],
        [
          {
            label: "Tỷ lệ thành công (%)",
            data: [pRate(meta.geo_ok), pRate(meta.dept_ok), pRate(meta.prod_ok), pRate(meta.fully_mapped_rows)],
            backgroundColor: [C.blue, C.cyan, C.emerald, C.indigo],
            borderRadius: 6
          }
        ],
        {
          horizontal: true,
          yTickFormatter: (v) => `${v}%`
        }
      );

      const bySvc = E.getByService(filters).filter((s) => s.service_id !== "KHONG_TINH_DT_SL");
      TDMX.CHARTS.renderBar(
        "dc-rev-group-chart",
        bySvc.map((s) => s.service_name),
        [
          {
            label: "DT BDĐK (tr.đ)",
            data: bySvc.map((s) => +(s.bddkRevenue / 1e6).toFixed(1)),
            backgroundColor: C.blue,
            stack: "g"
          },
          {
            label: "DT Khách lẻ (tr.đ)",
            data: bySvc.map((s) => +(s.crossSellRevenue / 1e6).toFixed(1)),
            backgroundColor: C.cyan,
            stack: "g"
          }
        ],
        {
          stacked: true,
          yTickFormatter: (v) => `${F.int(v)} tr`
        }
      );

      // B. Render active Mapping Table tab
      renderMappingTabContent(activeTab, mappingTables, filters);

      // C1. Doi soat RAW & Processed Data
      UI.mountTable("dc-reconcile-table", {
        title: "Khu vực C1: Kết quả Đối soát RAW và Processed Data",
        subtitle: "Đối chiếu số dòng, tỷ lệ khớp và tổng sản lượng / doanh thu sau lọc trùng Mã item vận đơn",
        searchPlaceholder: "Tìm chỉ tiêu đối soát...",
        exportFilename: "DoiSoat_RAW_Processed.csv",
        pageSize: 10,
        rows: qc.reconciliation,
        columns: [
          { key: "chi_tieu", label: "Chỉ tiêu đối soát" },
          { key: "gia_tri_raw", label: "Giá trị RAW / Gốc", align: "right", format: (v) => F.int(v) },
          { key: "gia_tri_processed", label: "Giá trị Processed", align: "right", format: (v) => F.int(v) },
          { key: "chenh_lech", label: "Chênh lệch", align: "right", format: (v) => F.int(v) },
          { key: "giai_thich", label: "Diễn giải" },
          {
            key: "trang_thai",
            label: "Trạng thái",
            render: (r) => F.statusBadge(r.trang_thai === "KHỚP" ? "good" : "warn", r.trang_thai)
          }
        ],
        onDetail: (r) =>
          UI.openDetailModal(`Chi tiết Đối soát: ${r.chi_tieu}`, [
            { label: "Chỉ tiêu", value: r.chi_tieu },
            { label: "Giá trị RAW / Gốc", value: F.int(r.gia_tri_raw) },
            { label: "Giá trị Processed", value: F.int(r.gia_tri_processed) },
            { label: "Chênh lệch", value: F.int(r.chenh_lech) },
            { label: "Diễn giải", value: r.giai_thich },
            { label: "Trạng thái", value: r.trang_thai }
          ])
      });

      // C2. Danh sach du lieu chua Mapping (co tim kiem & phan trang)
      UI.mountTable("dc-unmapped-table", {
        title: "Khu vực C2: Danh sách Dữ liệu & Cấu hình chưa Mapping",
        subtitle: "Tìm kiếm các mã/tỉnh/bộ phận chưa map đủ tầng (gồm cả cấu hình Campuchia & Phòng ban Tầng 2)",
        searchPlaceholder: "Tìm kiếm dữ liệu chưa Mapping...",
        exportFilename: "QC_DuLieu_Chua_Mapping.csv",
        defaultSortKey: "so_dong",
        defaultSortDir: "desc",
        pageSize: 10,
        rows: qc.unmapped_items,
        emptyText: "Không có dữ liệu chưa Mapping nào.",
        columns: [
          { key: "nguon", label: "Nguồn kiểm tra" },
          { key: "ma_hoac_ten", label: "Mã / Tên" },
          { key: "so_dong", label: "Số dòng/kho", align: "right", format: (v) => F.int(v) },
          {
            key: "trang_thai",
            label: "Trạng thái",
            render: (r) => F.statusBadge("warn", r.trang_thai)
          }
        ],
        onDetail: (r) =>
          UI.openDetailModal("Chi tiết Chưa Mapping", [
            { label: "Nguồn kiểm tra", value: r.nguon },
            { label: "Mã / Tên", value: r.ma_hoac_ten },
            { label: "Chi tiết", value: r.chi_tiet },
            { label: "Số dòng / kho ảnh hưởng", value: F.int(r.so_dong) },
            { label: "Trạng thái", value: r.trang_thai }
          ])
      });

      // C3. Danh sach trung lap / xung dot / loi phat sinh
      UI.mountTable("dc-dup-table", {
        title: "Khu vực C3: Danh sách Trùng lặp, Xung đột & Lỗi dữ liệu",
        subtitle: "Gồm 6 dòng trùng Mã item vận đơn đã loại và các cảnh báo cấu hình",
        searchPlaceholder: "Tìm mã trùng hoặc loại lỗi...",
        exportFilename: "QC_TrungLap_XungDot.csv",
        pageSize: 10,
        rows: qc.duplicates_conflicts,
        emptyText: "Không ghi nhận lỗi trùng lặp hoặc xung đột.",
        columns: [
          { key: "nguon", label: "Nguồn" },
          { key: "loai", label: "Loại vấn đề" },
          { key: "khoa", label: "Khóa / Mã" },
          {
            key: "muc_do",
            label: "Mức độ",
            render: (r) =>
              F.statusBadge(r.muc_do === "Cao" ? "bad" : "info", r.muc_do)
          }
        ],
        onDetail: (r) =>
          UI.openDetailModal("Chi tiết Trùng lặp / Lỗi dữ liệu", [
            { label: "Nguồn", value: r.nguon },
            { label: "Loại vấn đề", value: r.loai },
            { label: "Khóa / Mã", value: r.khoa },
            { label: "Mức độ", value: r.muc_do },
            { label: "Chi tiết", value: r.chi_tiet }
          ])
      });

      // D. Bang mau du lieu da xu ly (co loc theo bo loc toan cuc, phan trang, Xem chi tiet)
      UI.mountTable("dc-detail-records-table", {
        title: "Khu vực D: Chi tiết Bản ghi TMS đã xử lý (Mẫu đại diện từ 02_DATA_PROCESSED)",
        subtitle: "Hỗ trợ lọc theo Tỉnh/Vùng, Group phòng ban, Nhóm sản phẩm, Phân trang & Xem chi tiết",
        searchPlaceholder: "Tìm mã vận đơn, mã item, mã SP, phòng ban...",
        exportFilename: "TMS_DaXuLy_ChiTiet_Mau.csv",
        defaultSortKey: "doanh_thu",
        defaultSortDir: "desc",
        pageSize: 10,
        rows: detailRecords,
        columns: [
          { key: "ma_van_don", label: "Mã vận đơn" },
          { key: "tinh", label: "Tỉnh" },
          { key: "vung", label: "Vùng" },
          { key: "group_phong_ban", label: "Group PB" },
          { key: "ma_san_pham", label: "Mã SP" },
          { key: "group_code", label: "Nhóm SP" },
          {
            key: "loai_ghi_nhan",
            label: "Loại ghi nhận",
            render: (r) => {
              const t =
                r.loai_ghi_nhan === "BDĐK"
                  ? "info"
                  : r.loai_ghi_nhan === "KHÁCH LẺ"
                  ? "good"
                  : "warn";
              return F.statusBadge(t, r.loai_ghi_nhan);
            }
          },
          { key: "so_luong", label: "SL", align: "right", format: (v) => F.int(v) },
          { key: "doanh_thu", label: "Doanh thu", align: "right", format: (v) => F.currency(v) }
        ],
        onDetail: (r) =>
          UI.openDetailModal(`Chi tiết Vận đơn: ${r.ma_van_don}`, [
            { label: "Mã item vận đơn", value: r.ma_item },
            { label: "Mã vận đơn", value: r.ma_van_don },
            { label: "Ngày nghiệp vụ", value: r.ngay },
            { label: "Mã kho điều phối", value: r.ma_kho },
            { label: "Tỉnh / Thành", value: r.tinh },
            { label: "Vùng", value: r.vung },
            { label: "Tên phòng ban gốc", value: r.ten_phong_ban_goc },
            { label: "Bộ phận (Tầng 1)", value: r.bo_phan },
            { label: "Group phòng ban (Tầng 2)", value: r.group_phong_ban },
            { label: "Mã sản phẩm", value: r.ma_san_pham },
            { label: "Tên sản phẩm", value: r.ten_san_pham },
            { label: "Nhóm sản phẩm (Group Code)", value: r.group_code },
            { label: "Ghi nhận DT & SL (LOẠI)", value: r.ghi_nhan },
            { label: "Loại ghi nhận", value: r.loai_ghi_nhan },
            { label: "Đơn giá áp dụng", value: F.currency(r.don_gia) },
            { label: "Số lượng ghi nhận", value: F.int(r.so_luong) },
            { label: "Doanh thu ghi nhận", value: F.currency(r.doanh_thu) },
            { label: "Trạng thái vận đơn", value: r.trang_thai_van_don }
          ])
      });
    }
  };
})(window);
