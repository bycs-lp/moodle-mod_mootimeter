var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Content view of the info page tool.
 *
 * @module     mootimetertool_info/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { FormattedHtml, Loading } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT } from "./types";
function Content({ page, settingsVersion }) {
  const s = useStrings(COMPONENT, ["nocontent"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/info/js/esm/src/content.tsx",
      lineNumber: 42,
      columnNumber: 16
    }, this);
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto mootimetertool-info", children: [
    page.questionHtml && /* @__PURE__ */ jsxDEV(FormattedHtml, { tag: "h4", html: page.questionHtml, className: "mootimetertool-info-title" }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/info/js/esm/src/content.tsx",
      lineNumber: 47,
      columnNumber: 35
    }, this),
    data.hasContent ? /* @__PURE__ */ jsxDEV(FormattedHtml, { tag: "div", html: data.contentHtml, className: "mootimetertool-info-content no-overflow" }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/info/js/esm/src/content.tsx",
      lineNumber: 49,
      columnNumber: 19
    }, this) : /* @__PURE__ */ jsxDEV("p", { className: "text-body-secondary", children: s.nocontent }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/info/js/esm/src/content.tsx",
      lineNumber: 50,
      columnNumber: 19
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/info/js/esm/src/content.tsx",
    lineNumber: 46,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
