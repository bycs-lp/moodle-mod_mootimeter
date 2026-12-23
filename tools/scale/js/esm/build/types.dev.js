var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Types of the scale tool, mirroring mootimetertool_scale\route\schema.
 *
 * @module     mootimetertool_scale/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
const COMPONENT = "mootimetertool_scale";
const MAX_LENGTH = 255;
const scaleValues = /* @__PURE__ */ __name((min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i), "scaleValues");
export {
  COMPONENT,
  MAX_LENGTH,
  scaleValues
};
//# sourceMappingURL=types.dev.js.map
