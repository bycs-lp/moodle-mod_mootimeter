var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Overview of all questions of the Q&A wall, including the hidden ones.
 *
 * @module     mootimetertool_qanda/overview
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useState } from "react";
import { remove } from "@moodle/lms/mod_mootimeter/lib/api";
import { Loading, OverviewTable } from "@moodle/lms/mod_mootimeter/lib/components";
import { useCollection, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT } from "./types";
const FILTERS = ["all", "open", "answered", "hidden"];
function OverviewView({ page, answersVersion, refresh }) {
  const s = useStrings(COMPONENT, [
    "deletequestion",
    "deletequestion_confirm",
    "filter",
    "filter_all",
    "filter_open",
    "filter_answered",
    "filter_hidden",
    "answered",
    "hidden",
    "pinned",
    "votes"
  ]);
  const [filter, setFilter] = useState("all");
  const path = `/pages/${page.id}/questions?status=${filter}&order=new`;
  const questions = useCollection(COMPONENT, path, [answersVersion]);
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeterfullwidth", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "btn-group btn-group-sm mb-2", role: "group", "aria-label": s.filter, children: FILTERS.map((value) => /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: `btn ${filter === value ? "btn-primary" : "btn-outline-primary"}`,
        "aria-pressed": filter === value,
        onClick: () => setFilter(value),
        children: s[`filter_${value}`]
      },
      value,
      false,
      {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
        lineNumber: 53,
        columnNumber: 21
      },
      this
    )) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
      lineNumber: 51,
      columnNumber: 13
    }, this),
    !questions ? /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
      lineNumber: 64,
      columnNumber: 27
    }, this) : /* @__PURE__ */ jsxDEV(
      OverviewTable,
      {
        rows: questions.items,
        offset: (questions.page - 1) * questions.pageSize,
        totalPages: questions.totalPages,
        currentPage: questions.page,
        onPageChange: questions.setPage,
        deleteTitle: s.deletequestion,
        deleteQuestion: s.deletequestion_confirm,
        onDelete: (row) => remove(COMPONENT, `/pages/${page.id}/questions/${row.id}`).then(refresh),
        renderAnswer: (row) => /* @__PURE__ */ jsxDEV("span", { children: [
          row.text,
          " ",
          /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-light", children: [
            row.votes,
            " ",
            s.votes
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
            lineNumber: 77,
            columnNumber: 29
          }, this),
          row.pinned && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-warning ms-1", children: s.pinned }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
            lineNumber: 78,
            columnNumber: 44
          }, this),
          row.answered && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-success ms-1", children: s.answered }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
            lineNumber: 79,
            columnNumber: 46
          }, this),
          row.hidden && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-secondary ms-1", children: s.hidden }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
            lineNumber: 80,
            columnNumber: 44
          }, this)
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
          lineNumber: 75,
          columnNumber: 25
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
        lineNumber: 65,
        columnNumber: 17
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/overview.tsx",
    lineNumber: 50,
    columnNumber: 9
  }, this);
}
__name(OverviewView, "OverviewView");
export {
  OverviewView as default
};
//# sourceMappingURL=overview.dev.js.map
