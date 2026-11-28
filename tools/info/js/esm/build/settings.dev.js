var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Settings of the info page tool.
 *
 * @module     mootimetertool_info/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { displayError, showModalForm } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT } from "./types";
function Settings({ page, refresh }) {
  const s = useStrings(COMPONENT, ["editcontent"]);
  const edit = /* @__PURE__ */ __name((e) => {
    showModalForm(
      "mootimetertool_info\\form\\edit_content",
      { pageid: page.id },
      s.editcontent,
      refresh,
      e.currentTarget
    ).catch(displayError);
  }, "edit");
  return /* @__PURE__ */ jsxDEV("button", { type: "button", className: "mootimeter-btn mootimeter-btn-full", onClick: edit, children: [
    /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-pencil fa-light", "aria-hidden": "true" }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/info/js/esm/src/settings.tsx",
      lineNumber: 52,
      columnNumber: 13
    }, this),
    " ",
    s.editcontent
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/info/js/esm/src/settings.tsx",
    lineNumber: 51,
    columnNumber: 9
  }, this);
}
__name(Settings, "Settings");
export {
  Settings as default
};
//# sourceMappingURL=settings.dev.js.map
