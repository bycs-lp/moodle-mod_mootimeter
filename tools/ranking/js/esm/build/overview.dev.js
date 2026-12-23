var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Answer overview of the ranking tool.
 *
 * @module     mootimetertool_ranking/overview
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { remove } from "@moodle/lms/mod_mootimeter/lib/api";
import { Loading, OverviewTable } from "@moodle/lms/mod_mootimeter/lib/components";
import { useCollection, useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { plainText } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT } from "./types";
function OverviewView({ page, settingsVersion, answersVersion, refresh }) {
  const s = useStrings("mod_mootimeter", ["delete_single_answer_dialog_title", "delete_single_answer_dialog_question"]);
  const t = useStrings(COMPONENT, ["correctcount", "voteup", "votedown"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
  const responses = useCollection(COMPONENT, `/pages/${page.id}/responses?sort=id`, [answersVersion]);
  if (!data || !responses) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
      lineNumber: 46,
      columnNumber: 16
    }, this);
  }
  const texts = Object.fromEntries(data.items.map((item) => [item.id, plainText(item.textHtml)]));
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
      renderAnswer: (row) => /* @__PURE__ */ jsxDEV(Fragment, { children: [
        data.method === "votes" ? /* @__PURE__ */ jsxDEV("ul", { className: "list-unstyled mb-0", children: row.votes.map((vote) => /* @__PURE__ */ jsxDEV("li", { children: [
          /* @__PURE__ */ jsxDEV(
            "i",
            {
              className: `icon fa ${vote.value > 0 ? "fa-thumbs-up" : "fa-thumbs-down"}`,
              title: vote.value > 0 ? t.voteup : t.votedown,
              "aria-label": vote.value > 0 ? t.voteup : t.votedown
            },
            void 0,
            false,
            {
              fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
              lineNumber: 66,
              columnNumber: 37
            },
            this
          ),
          texts[vote.itemId]
        ] }, vote.itemId, true, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
          lineNumber: 65,
          columnNumber: 33
        }, this)) }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
          lineNumber: 63,
          columnNumber: 25
        }, this) : /* @__PURE__ */ jsxDEV("ol", { className: "mb-0 ps-3", children: row.itemIds.map((id) => /* @__PURE__ */ jsxDEV("li", { children: texts[id] }, id, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
          lineNumber: 77,
          columnNumber: 54
        }, this)) }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
          lineNumber: 76,
          columnNumber: 25
        }, this),
        row.correctCount !== null && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-light", children: t.correctcount.replace("{$a->count}", String(row.correctCount)).replace("{$a->total}", String(row.itemIds.length)) }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
          lineNumber: 81,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
        lineNumber: 61,
        columnNumber: 17
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/overview.tsx",
      lineNumber: 51,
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
