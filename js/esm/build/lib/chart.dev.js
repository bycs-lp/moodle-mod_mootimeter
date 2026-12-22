var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Charts drawn with the Chart.js of Moodle core, updated live without redrawing.
 *
 * @module     mod_mootimeter/lib/chart
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef } from "react";
import { requireAsync } from "@moodle/lms/core/amd";
const Chart = await requireAsync("core/chartjs");
const FONT_SIZE = 25;
const withFontSize = /* @__PURE__ */ __name((config) => {
  const font = { size: FONT_SIZE };
  const options = config.options;
  const plugins = options.plugins ?? {};
  const scales = Object.fromEntries(["x", "y", ...Object.keys(options.scales ?? {})].map((axis) => {
    const scale = options.scales?.[axis] ?? {};
    return [axis, { ...scale, ticks: { ...scale.ticks ?? {}, font } }];
  }));
  return {
    ...config,
    options: {
      ...config.options,
      ...config.type === "pie" ? {} : { scales },
      plugins: {
        ...plugins,
        legend: { ...plugins.legend, labels: { ...plugins.legend?.labels ?? {}, font } },
        tooltip: { ...plugins.tooltip, titleFont: font, bodyFont: font }
      }
    }
  };
}, "withFontSize");
function useChart(canvas, config) {
  const chart = useRef(null);
  const key = JSON.stringify(config);
  useEffect(() => {
    if (!config || !canvas.current) {
      return;
    }
    const current = chart.current;
    if (current && current.canvas === canvas.current && current.config.type === config.type) {
      current.data = config.data;
      current.options = withFontSize(config).options;
      current.update("none");
      return;
    }
    current?.destroy();
    chart.current = new Chart(canvas.current, withFontSize(config));
  }, [key]);
  useEffect(() => () => chart.current?.destroy(), []);
}
__name(useChart, "useChart");
export {
  useChart
};
//# sourceMappingURL=chart.dev.js.map
