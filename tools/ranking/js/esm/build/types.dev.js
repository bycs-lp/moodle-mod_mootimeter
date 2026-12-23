var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Types of the ranking tool, mirroring mootimetertool_ranking\route\schema.
 *
 * @module     mootimetertool_ranking/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
const COMPONENT = "mootimetertool_ranking";
const MAX_LENGTH = 255;
function move(list, from, to) {
  const moved = [...list];
  const [entry] = moved.splice(from, 1);
  moved.splice(to, 0, entry);
  return moved;
}
__name(move, "move");
const fill = /* @__PURE__ */ __name((template, value) => template.replace("{$a}", String(value)), "fill");
export {
  COMPONENT,
  MAX_LENGTH,
  fill,
  move
};
//# sourceMappingURL=types.dev.js.map
