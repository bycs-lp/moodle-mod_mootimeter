var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Answer overview of the scale tool.
 *
 * @module     mootimetertool_scale/overview
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { remove } from "@moodle/lms/mod_mootimeter/lib/api";
import { FormattedHtml, Loading, OverviewTable } from "@moodle/lms/mod_mootimeter/lib/components";
import { useCollection, useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT } from "./types";
function OverviewView({ page, settingsVersion, answersVersion, refresh }) {
  const s = useStrings("mod_mootimeter", ["delete_single_answer_dialog_title", "delete_single_answer_dialog_question"]);
  const t = useStrings(COMPONENT, ["statement"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
  const responses = useCollection(COMPONENT, `/pages/${page.id}/responses?sort=id`, [answersVersion]);
  if (!data || !responses) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/overview.tsx",
      lineNumber: 45,
      columnNumber: 16
    }, this);
  }
  const position = Object.fromEntries(data.statements.map((statement, index) => [statement.id, index]));
  return /* @__PURE__ */ jsxDEV(
    OverviewTable,
    {
      rows: responses.items,
      offset: (responses.page - 1) * responses.pageSize,
      totalPages: responses.totalPages,
      currentPage: responses.page,
      onPageChange: responses.setPage,
      deleteTitle: s.delete_single_answer_dialog_title,
      deleteQuestion: s.delete_single_answer_dialog_question,
      onDelete: (row) => remove(COMPONENT, `/pages/${page.id}/responses/${row.id}`).then(refresh),
      renderAnswer: (row) => /* @__PURE__ */ jsxDEV("ul", { className: "list-unstyled mb-0", children: [...row.values].sort((a, b) => position[a.statementId] - position[b.statementId]).map((rating) => {
        const statement = data.statements[position[rating.statementId]];
        return /* @__PURE__ */ jsxDEV("li", { children: [
          statement.textHtml ? /* @__PURE__ */ jsxDEV(FormattedHtml, { html: statement.textHtml }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/scale/js/esm/src/overview.tsx",
            lineNumber: 66,
            columnNumber: 39
          }, this) : `${t.statement} ${position[rating.statementId] + 1}`,
          ": ",
          /* @__PURE__ */ jsxDEV("strong", { children: rating.value }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/scale/js/esm/src/overview.tsx",
            lineNumber: 67,
            columnNumber: 94
          }, this)
        ] }, rating.statementId, true, {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/overview.tsx",
          lineNumber: 64,
          columnNumber: 29
        }, this);
      }) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/overview.tsx",
        lineNumber: 60,
        columnNumber: 17
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/overview.tsx",
      lineNumber: 50,
      columnNumber: 9
    },
    this
  );
}
__name(OverviewView, "OverviewView");
export {
  OverviewView as default
};
//# sourceMappingURL=overview.dev.js.map
