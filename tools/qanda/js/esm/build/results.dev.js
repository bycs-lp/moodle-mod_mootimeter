var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Projection of the Q&A wall: the most voted open questions in large cards.
 *
 * @module     mootimetertool_qanda/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import React from "react";
import { FormattedHtml, Loading } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import QuestionCard, { AnsweredSeparator, startsAnswered } from "./card";
import { COMPONENT } from "./types";
function ResultsView(props) {
  const { page, isModerator, settingsVersion, answersVersion, refresh } = props;
  const s = useStrings(COMPONENT, ["noquestions", "resultsnotpublished"]);
  const results = useResource(COMPONENT, `/pages/${page.id}/results`, [settingsVersion, answersVersion]);
  if (!results) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
      lineNumber: 44,
      columnNumber: 16
    }, this);
  }
  if (!results.available) {
    return /* @__PURE__ */ jsxDEV("div", { className: "mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-vertical-align", children: s.resultsnotpublished }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
      lineNumber: 48,
      columnNumber: 13
    }, this);
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto", children: [
    /* @__PURE__ */ jsxDEV(FormattedHtml, { tag: "h4", html: page.questionHtml }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
      lineNumber: 56,
      columnNumber: 13
    }, this),
    !results.questions.length && /* @__PURE__ */ jsxDEV("p", { className: "text-body-secondary", children: s.noquestions }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
      lineNumber: 57,
      columnNumber: 43
    }, this),
    /* @__PURE__ */ jsxDEV("ol", { className: "mootimetertool-qanda-list list-unstyled", "data-region": "results", children: results.questions.map((question, index) => /* @__PURE__ */ jsxDEV(React.Fragment, { children: [
      startsAnswered(results.questions, index) && /* @__PURE__ */ jsxDEV(AnsweredSeparator, {}, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
        lineNumber: 61,
        columnNumber: 70
      }, this),
      /* @__PURE__ */ jsxDEV(QuestionCard, { pageId: page.id, question, isModerator, onChanged: refresh, large: true }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
        lineNumber: 62,
        columnNumber: 25
      }, this)
    ] }, question.id, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
      lineNumber: 60,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
      lineNumber: 58,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/results.tsx",
    lineNumber: 55,
    columnNumber: 9
  }, this);
}
__name(ResultsView, "ResultsView");
export {
  ResultsView as default
};
//# sourceMappingURL=results.dev.js.map
