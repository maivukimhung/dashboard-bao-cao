/**
 * Wrapper quan ly vong doi va render bieu do Chart.js offline theo theme Navy/Blue.
 */
(function (global) {
  const TDMX = (global.TDMX = global.TDMX || {});
  const instances = new Map();

  function getColors() {
    return TDMX.CONFIG.COLORS;
  }

  function destroyAll() {
    instances.forEach((chart) => {
      try {
        chart.destroy();
      } catch (_) {}
    });
    instances.clear();
  }

  function createChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;

    if (!global.Chart) {
      const parent = canvas.parentElement;
      if (parent) {
        parent.innerHTML =
          '<div class="empty-state">Không tìm thấy thư viện Chart.js offline (<code>libs/chart.umd.min.js</code>).</div>';
      }
      return null;
    }

    if (instances.has(canvasId)) {
      instances.get(canvasId).destroy();
      instances.delete(canvasId);
    }

    const C = getColors();
    const baseOptions = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: {
            color: C.textLight,
            boxWidth: 12,
            padding: 14,
            font: { size: 12, family: "Segoe UI, sans-serif" }
          }
        },
        tooltip: {
          backgroundColor: "#0a162e",
          titleColor: "#ffffff",
          bodyColor: "#e2e8f0",
          borderColor: "rgba(96, 165, 250, 0.45)",
          borderWidth: 1,
          padding: 10
        }
      }
    };

    const merged = deepMerge(baseOptions, config.options || {});
    const chart = new global.Chart(canvas.getContext("2d"), {
      type: config.type,
      data: config.data,
      options: merged
    });
    instances.set(canvasId, chart);
    return chart;
  }

  function deepMerge(target, source) {
    const out = { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === "object" &&
        !Array.isArray(source[key]) &&
        target[key] &&
        typeof target[key] === "object" &&
        !Array.isArray(target[key])
      ) {
        out[key] = deepMerge(target[key], source[key]);
      } else {
        out[key] = source[key];
      }
    }
    return out;
  }

  function defaultScales(options = {}) {
    const C = getColors();
    const scales = {
      x: {
        ticks: { color: C.textMuted, font: { size: 11 } },
        grid: { color: "rgba(148, 163, 184, 0.08)" }
      },
      y: {
        beginAtZero: options.beginAtZero !== false,
        ticks: {
          color: C.textMuted,
          font: { size: 11 },
          callback: options.yTickFormatter || undefined
        },
        grid: { color: C.gridLine }
      }
    };
    if (options.y2) {
      scales.y2 = {
        position: "right",
        beginAtZero: options.y2BeginAtZero !== false,
        grid: { drawOnChartArea: false },
        ticks: {
          color: C.amber,
          font: { size: 11 },
          callback: options.y2TickFormatter || undefined
        }
      };
    }
    return scales;
  }

  TDMX.CHARTS = {
    destroyAll,

    renderBar(canvasId, labels, datasets, opt = {}) {
      return createChart(canvasId, {
        type: "bar",
        data: { labels, datasets },
        options: {
          indexAxis: opt.horizontal ? "y" : "x",
          scales: {
            ...defaultScales(opt),
            x: {
              stacked: !!opt.stacked,
              ticks: {
                color: getColors().textMuted,
                font: { size: 11 },
                callback: opt.horizontal ? opt.yTickFormatter : undefined
              },
              grid: { color: opt.horizontal ? getColors().gridLine : "rgba(148,163,184,0.08)" }
            },
            y: {
              stacked: !!opt.stacked,
              beginAtZero: opt.beginAtZero !== false,
              ticks: {
                color: getColors().textMuted,
                font: { size: 11 },
                callback: opt.horizontal ? undefined : opt.yTickFormatter
              },
              grid: { color: opt.horizontal ? "rgba(148,163,184,0.08)" : getColors().gridLine }
            }
          },
          plugins: {
            tooltip: {
              callbacks: opt.tooltipCallbacks || {}
            }
          }
        }
      });
    },

    renderLine(canvasId, labels, datasets, opt = {}) {
      return createChart(canvasId, {
        type: "line",
        data: { labels, datasets },
        options: {
          scales: defaultScales(opt),
          plugins: {
            tooltip: {
              callbacks: opt.tooltipCallbacks || {}
            }
          }
        }
      });
    },

    renderCombo(canvasId, labels, datasets, opt = {}) {
      return createChart(canvasId, {
        type: "bar",
        data: { labels, datasets },
        options: {
          scales: defaultScales(opt),
          plugins: {
            tooltip: {
              callbacks: opt.tooltipCallbacks || {}
            }
          }
        }
      });
    },

    createChart,
    renderDoughnut(canvasId, labels, data, colors, opt = {}) {
      return createChart(canvasId, {
        type: "doughnut",
        data: {
          labels,
          datasets: [
            {
              data,
              backgroundColor: colors,
              borderColor: "#122547",
              borderWidth: 2
            }
          ]
        },
        options: {
          cutout: opt.cutout || "62%",
          plugins: {
            legend: { position: opt.legendPosition || "bottom" },
            tooltip: {
              callbacks: opt.tooltipCallbacks || {}
            }
          }
        }
      });
    }
  };
})(window);
