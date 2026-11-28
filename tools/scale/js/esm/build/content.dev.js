var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Question view of the scale tool: a slider per statement.
 *
 * @module     mootimetertool_scale/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useId, useState } from "react";
import { ApiError, post } from "@moodle/lms/mod_mootimeter/lib/api";
import { FormattedHtml, Loading, Notification, QuestionHeader } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { addToast, displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT, scaleValues } from "./types";
const MAX_LABELLED_VALUES = 11;
function Slider({ data, statement, value, disabled, onChange }) {
  const s = useStrings(COMPONENT, ["notrated", "rating"]);
  const id = useId();
  const { min, max } = data;
  const values = scaleValues(min, max);
  const rated = value !== null;
  const middle = Math.round((min + max) / 2);
  const plain = /* @__PURE__ */ __name((html) => new DOMParser().parseFromString(html, "text/html").body.textContent ?? "", "plain");
  const names = { [middle]: data.labelMidHtml, [min]: data.labelMinHtml, [max]: data.labelMaxHtml };
  const label = /* @__PURE__ */ __name((v) => names[v] ? `${v} (${plain(names[v])})` : String(v), "label");
  const select = /* @__PURE__ */ __name((e) => onChange(Number(e.currentTarget.value)), "select");
  return /* @__PURE__ */ jsxDEV("div", { className: `mootimetertool-scale-statement${rated ? "" : " mootimetertool-scale-unrated"}`, children: [
    statement.textHtml && /* @__PURE__ */ jsxDEV(FormattedHtml, { tag: "div", html: statement.textHtml, className: "mootimetertool-scale-text" }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 64,
      columnNumber: 36
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-scale-slider", children: [
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          type: "range",
          className: "form-range",
          min,
          max,
          step: 1,
          list: `${id}-ticks`,
          value: value ?? middle,
          disabled,
          "aria-label": plain(statement.textHtml) || s.rating,
          "aria-valuetext": value === null ? s.notrated : label(value),
          onChange: select,
          onPointerUp: select
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
          lineNumber: 66,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("output", { className: "mootimetertool-scale-value", "aria-hidden": "true", children: value ?? "\u2013" }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
        lineNumber: 81,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 65,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("datalist", { id: `${id}-ticks`, children: values.map((v) => /* @__PURE__ */ jsxDEV("option", { value: v }, v, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 84,
      columnNumber: 36
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 83,
      columnNumber: 13
    }, this),
    values.length <= MAX_LABELLED_VALUES && /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-scale-ticks", "aria-hidden": "true", children: values.map((v) => /* @__PURE__ */ jsxDEV("span", { children: v }, v, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 88,
      columnNumber: 40
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 87,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-scale-labels", "aria-hidden": "true", children: [
      /* @__PURE__ */ jsxDEV(FormattedHtml, { html: data.labelMinHtml }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
        lineNumber: 92,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(FormattedHtml, { html: data.labelMidHtml }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
        lineNumber: 93,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(FormattedHtml, { html: data.labelMaxHtml }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
        lineNumber: 94,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 91,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
    lineNumber: 63,
    columnNumber: 9
  }, this);
}
__name(Slider, "Slider");
function Content({ page, isModerator, settingsVersion, answersVersion, refresh }) {
  const s = useStrings(COMPONENT, ["submit", "submitted", "allstatementsrequired"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion, isModerator ? answersVersion : 0]);
  const [values, setValues] = useState({});
  const [problem, setProblem] = useState("");
  const own = JSON.stringify(data?.ownValues ?? []);
  useEffect(() => {
    setValues(Object.fromEntries((data?.ownValues ?? []).map((rating) => [rating.statementId, rating.value])));
  }, [own]);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 119,
      columnNumber: 16
    }, this);
  }
  const rated = data.statements.filter((statement) => values[statement.id] !== void 0);
  const complete = data.requireAll ? rated.length === data.statements.length : rated.length > 0;
  const submit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    try {
      await post(COMPONENT, `/pages/${page.id}/responses`, {
        values: rated.map((statement) => ({ statementId: statement.id, value: values[statement.id] }))
      });
      setProblem("");
      addToast(s.submitted);
      refresh();
    } catch (error) {
      if (error instanceof ApiError && [409, 422].includes(error.status)) {
        setProblem(error.message);
      } else {
        displayError(error);
      }
    }
  }, "submit");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-m", children: [
    /* @__PURE__ */ jsxDEV(QuestionHeader, { page, children: problem && /* @__PURE__ */ jsxDEV(Notification, { type: "warning", icon: "fa-exclamation", text: problem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 146,
      columnNumber: 29
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 145,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("form", { onSubmit: submit, className: "mootimetertool-scale", children: [
      data.statements.map((statement) => /* @__PURE__ */ jsxDEV(
        Slider,
        {
          data,
          statement,
          value: values[statement.id] ?? null,
          disabled: !page.submissionOpen,
          onChange: (value) => setValues((current) => ({ ...current, [statement.id]: value }))
        },
        statement.id,
        false,
        {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
          lineNumber: 150,
          columnNumber: 21
        },
        this
      )),
      page.submissionOpen && /* @__PURE__ */ jsxDEV(Fragment, { children: [
        data.requireAll && !complete && /* @__PURE__ */ jsxDEV("p", { className: "text-body-secondary", children: s.allstatementsrequired }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
          lineNumber: 161,
          columnNumber: 58
        }, this),
        /* @__PURE__ */ jsxDEV("button", { type: "submit", className: "mootimeter-btn mootimeter-btn-full", disabled: !complete, children: s.submit }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
          lineNumber: 162,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
        lineNumber: 160,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
      lineNumber: 148,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/scale/js/esm/src/content.tsx",
    lineNumber: 144,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
