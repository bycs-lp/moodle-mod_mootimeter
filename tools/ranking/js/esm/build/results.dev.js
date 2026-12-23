var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Results of the ranking tool: the ranking of the group by average place or score and, with a correct order, how often
 * it was hit.
 *
 * @module     mootimetertool_ranking/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { FormattedHtml, Loading } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT } from "./types";
function ResultsView({ page, settingsVersion, answersVersion }) {
  const s = useStrings(COMPONENT, [
    "resultsnotpublished",
    "averageposition",
    "correctposition",
    "correctcount",
    "fullycorrect",
    "responses",
    "noitems",
    "score",
    "upvotes",
    "downvotes"
  ]);
  const results = useResource(COMPONENT, `/pages/${page.id}/results`, [settingsVersion, answersVersion]);
  if (!results) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 46,
      columnNumber: 16
    }, this);
  }
  if (!results.available) {
    return /* @__PURE__ */ jsxDEV("div", { className: "mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-vertical-align", children: s.resultsnotpublished }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 50,
      columnNumber: 13
    }, this);
  }
  const count = results.items.length;
  const scores = results.items.map((item) => Math.abs(item.score ?? 0));
  const maxscore = Math.max(1, ...scores);
  const width = /* @__PURE__ */ __name((item) => item.score === null ? Math.max(4, (count - (item.averagePosition ?? count) + 1) / count * 100) : Math.max(4, Math.abs(item.score) / maxscore * 100), "width");
  const format = new Intl.NumberFormat(document.documentElement.lang || void 0, { maximumFractionDigits: 2 });
  const fill = /* @__PURE__ */ __name((template, values) => Object.entries(values).reduce((text, [key, value]) => text.replace(`{$a->${key}}`, String(value)), template), "fill");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto", children: [
    /* @__PURE__ */ jsxDEV(FormattedHtml, { tag: "h4", html: page.questionHtml }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 69,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("p", { "data-region": "summary", children: [
      s.responses.replace("{$a}", String(results.responses)),
      results.fullyCorrect !== null && ` \xB7 ${fill(s.fullycorrect, { count: results.fullyCorrect, total: results.responses })}`
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 70,
      columnNumber: 13
    }, this),
    !count && /* @__PURE__ */ jsxDEV("p", { children: s.noitems }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 75,
      columnNumber: 24
    }, this),
    /* @__PURE__ */ jsxDEV("ol", { className: "mootimetertool-ranking-list mootimetertool-ranking-results list-unstyled", "data-region": "results", children: results.items.map((item, index) => /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-ranking-entry", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-place", "aria-hidden": "true", children: index + 1 }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
        lineNumber: 79,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: [
        /* @__PURE__ */ jsxDEV(FormattedHtml, { html: item.textHtml }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
          lineNumber: 81,
          columnNumber: 29
        }, this),
        (item.averagePosition !== null || item.score !== null) && /* @__PURE__ */ jsxDEV(
          "span",
          {
            className: (item.score ?? 0) < 0 ? "mootimetertool-ranking-bar mootimetertool-ranking-negative" : "mootimetertool-ranking-bar",
            style: { width: `${width(item)}%` },
            "aria-hidden": "true"
          },
          void 0,
          false,
          {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
            lineNumber: 83,
            columnNumber: 33
          },
          this
        ),
        /* @__PURE__ */ jsxDEV("span", { className: "small d-block", children: [
          item.score !== null && /* @__PURE__ */ jsxDEV(Fragment, { children: [
            s.score,
            ": ",
            /* @__PURE__ */ jsxDEV("strong", { children: item.score }, void 0, false, {
              fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
              lineNumber: 94,
              columnNumber: 52
            }, this),
            ` \xB7 ${s.upvotes}: ${item.up} \xB7 ${s.downvotes}: ${item.down}`
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
            lineNumber: 93,
            columnNumber: 37
          }, this),
          item.score === null && /* @__PURE__ */ jsxDEV(Fragment, { children: [
            s.averageposition,
            ": ",
            item.averagePosition === null ? "\u2013" : format.format(item.averagePosition)
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
            lineNumber: 99,
            columnNumber: 37
          }, this),
          item.correctPosition !== null && /* @__PURE__ */ jsxDEV(Fragment, { children: [
            " \xB7 ",
            s.correctposition,
            ": ",
            item.correctPosition,
            " \xB7 ",
            fill(s.correctcount, { count: item.correctCount ?? 0, total: item.count })
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
            lineNumber: 106,
            columnNumber: 37
          }, this)
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
          lineNumber: 91,
          columnNumber: 29
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
        lineNumber: 80,
        columnNumber: 25
      }, this)
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 78,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
      lineNumber: 76,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/results.tsx",
    lineNumber: 68,
    columnNumber: 9
  }, this);
}
__name(ResultsView, "ResultsView");
export {
  ResultsView as default
};
//# sourceMappingURL=results.dev.js.map
