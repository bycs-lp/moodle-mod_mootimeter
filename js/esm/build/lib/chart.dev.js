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
Chart.defaults.font.size = 25;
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
      current.options = config.options;
      current.update("none");
      return;
    }
    current?.destroy();
    chart.current = new Chart(canvas.current, config);
  }, [key]);
  useEffect(() => () => chart.current?.destroy(), []);
}
__name(useChart, "useChart");
export {
  useChart
};
//# sourceMappingURL=chart.dev.js.map
