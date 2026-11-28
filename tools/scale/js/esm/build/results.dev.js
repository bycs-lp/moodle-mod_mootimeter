var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Results of the scale tool: histogram, mean and median per statement and the means of all statements.
 *
 * @module     mootimetertool_scale/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useRef, useState } from "react";
import { useChart } from "@moodle/lms/mod_mootimeter/lib/chart";
import { Loading } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT, scaleValues } from "./types";
const COLOR = "#D33F01";
function Chart({ config, label, fallback, className }) {
  const canvas = useRef(null);
  useChart(canvas, config);
  return /* @__PURE__ */ jsxDEV("div", { className: `position-relative w-100 ${className}`, children: /* @__PURE__ */ jsxDEV("canvas", { ref: canvas, role: "img", "aria-label": label, children: fallback }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
    lineNumber: 52,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
    lineNumber: 51,
    columnNumber: 9
  }, this);
}
__name(Chart, "Chart");
function Statistics({ statement }) {
  const s = useStrings(COMPONENT, ["mean", "median"]);
  const format = new Intl.NumberFormat(document.documentElement.lang || void 0, { maximumFractionDigits: 2 });
  const show = /* @__PURE__ */ __name((value) => value === null ? "\u2013" : format.format(value), "show");
  return /* @__PURE__ */ jsxDEV("p", { className: "mootimetertool-scale-statistics", "data-region": "statistics", children: [
    /* @__PURE__ */ jsxDEV("span", { children: [
      s.mean,
      ": ",
      /* @__PURE__ */ jsxDEV("strong", { children: show(statement.mean) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
        lineNumber: 73,
        columnNumber: 29
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
      lineNumber: 73,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("span", { children: [
      s.median,
      ": ",
      /* @__PURE__ */ jsxDEV("strong", { children: show(statement.median) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
        lineNumber: 74,
        columnNumber: 31
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
      lineNumber: 74,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("span", { children: [
      "n = ",
      /* @__PURE__ */ jsxDEV("strong", { children: statement.count }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
        lineNumber: 75,
        columnNumber: 23
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
      lineNumber: 75,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
    lineNumber: 72,
    columnNumber: 9
  }, this);
}
__name(Statistics, "Statistics");
function ResultsView({ page, settingsVersion, answersVersion }) {
  const s = useStrings(COMPONENT, ["means", "rating", "statement", "resultsnotpublished"]);
  const results = useResource(COMPONENT, `/pages/${page.id}/results`, [settingsVersion, answersVersion]);
  const [selected, setSelected] = useState(0);
  const question = new DOMParser().parseFromString(page.questionHtml, "text/html").body.textContent ?? "";
  const statements = results?.available ? results.statements : [];
  const current = statements[Math.min(selected, statements.length - 1)] ?? null;
  const labelof = /* @__PURE__ */ __name((statement, index) => statement.label || question || `${s.statement} ${index + 1}`, "labelof");
  const values = results ? scaleValues(results.min, results.max).map(String) : [];
  const histogram = current ? {
    type: "bar",
    data: { labels: values, datasets: [{ label: s.rating, data: current.counts, backgroundColor: COLOR, borderRadius: 8 }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { stepSize: 1 } } } }
  } : null;
  const means = statements.length > 1 && results ? {
    type: "bar",
    data: {
      labels: statements.map(labelof),
      datasets: [{
        label: s.means,
        data: statements.map((statement) => statement.mean),
        backgroundColor: COLOR,
        borderRadius: 8
      }]
    },
    options: {
      indexAxis: "y",
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { min: results.min, max: results.max, ticks: { stepSize: 1 } } }
    }
  } : null;
  if (!results) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
      lineNumber: 122,
      columnNumber: 16
    }, this);
  }
  if (!results.available) {
    return /* @__PURE__ */ jsxDEV("div", { className: "mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-vertical-align", children: s.resultsnotpublished }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
      lineNumber: 126,
      columnNumber: 13
    }, this);
  }
  return /* @__PURE__ */ jsxDEV(
    "div",
    {
      className: "mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto\n                mootimetertool-scale-results",
      children: [
        means && /* @__PURE__ */ jsxDEV("section", { children: [
          /* @__PURE__ */ jsxDEV("h5", { children: s.means }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
            lineNumber: 139,
            columnNumber: 21
          }, this),
          /* @__PURE__ */ jsxDEV(
            Chart,
            {
              config: means,
              label: s.means,
              className: "mootimetertool-scale-means",
              fallback: /* @__PURE__ */ jsxDEV("ul", { children: statements.map((st, i) => /* @__PURE__ */ jsxDEV("li", { children: [
                labelof(st, i),
                ": ",
                st.mean ?? "\u2013"
              ] }, st.id, true, {
                fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
                lineNumber: 144,
                columnNumber: 66
              }, this)) }, void 0, false, {
                fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
                lineNumber: 144,
                columnNumber: 35
              }, this)
            },
            void 0,
            false,
            {
              fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
              lineNumber: 140,
              columnNumber: 21
            },
            this
          )
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
          lineNumber: 138,
          columnNumber: 17
        }, this),
        statements.length > 1 && /* @__PURE__ */ jsxDEV("div", { className: "nav nav-pills my-3", role: "tablist", children: statements.map((statement, index) => /* @__PURE__ */ jsxDEV(
          "button",
          {
            type: "button",
            role: "tab",
            className: `nav-link${current?.id === statement.id ? " active" : ""}`,
            "aria-selected": current?.id === statement.id,
            onClick: () => setSelected(index),
            children: labelof(statement, index)
          },
          statement.id,
          false,
          {
            fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
            lineNumber: 151,
            columnNumber: 25
          },
          this
        )) }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
          lineNumber: 149,
          columnNumber: 17
        }, this),
        current && /* @__PURE__ */ jsxDEV("section", { children: [
          /* @__PURE__ */ jsxDEV(Statistics, { statement: current }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
            lineNumber: 166,
            columnNumber: 21
          }, this),
          /* @__PURE__ */ jsxDEV(
            Chart,
            {
              config: histogram,
              label: `${s.rating}: ${labelof(current, statements.indexOf(current))}`,
              className: "mootimetertool-scale-histogram",
              fallback: /* @__PURE__ */ jsxDEV("ul", { children: values.map((v, i) => /* @__PURE__ */ jsxDEV("li", { children: [
                v,
                ": ",
                current.counts[i]
              ] }, v, true, {
                fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
                lineNumber: 171,
                columnNumber: 61
              }, this)) }, void 0, false, {
                fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
                lineNumber: 171,
                columnNumber: 35
              }, this)
            },
            void 0,
            false,
            {
              fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
              lineNumber: 167,
              columnNumber: 21
            },
            this
          )
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
          lineNumber: 165,
          columnNumber: 17
        }, this)
      ]
    },
    void 0,
    true,
    {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/results.tsx",
      lineNumber: 133,
      columnNumber: 9
    },
    this
  );
}
__name(ResultsView, "ResultsView");
export {
  ResultsView as default
};
//# sourceMappingURL=results.dev.js.map
