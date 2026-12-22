var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * UI components shared between mod_mootimeter and the mootimetertool subplugins.
 *
 * The markup reuses the CSS classes of styles.scss.
 *
 * @module     mod_mootimeter/lib/components
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import React, { Component, useEffect, useRef, useState } from "react";
import { Pagination } from "@moodlehq/design-system";
import { patch } from "./api";
import { useStrings } from "./hooks";
import { confirmDelete, displayError, notifyFilterContentUpdated } from "./moodle";
function IconButton({ icon, title, onClick, active = false, disabled = false }) {
  return /* @__PURE__ */ jsxDEV(
    "button",
    {
      type: "button",
      className: `mootimeter-btn-icon-only-rounded${active ? " active" : ""}`,
      title,
      "aria-label": title,
      "aria-pressed": active,
      disabled,
      onClick,
      children: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${icon}`, "aria-hidden": "true" }, void 0, false, {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 59,
        columnNumber: 13
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 50,
      columnNumber: 9
    },
    this
  );
}
__name(IconButton, "IconButton");
function TransparentButton({ icon, title, onClick, className = "" }) {
  return /* @__PURE__ */ jsxDEV(
    "button",
    {
      type: "button",
      className: `mootimeter-btn-icon-only-transparent ${className}`,
      title,
      "aria-label": title,
      onClick,
      children: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${icon}`, "aria-hidden": "true" }, void 0, false, {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 87,
        columnNumber: 13
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 80,
      columnNumber: 9
    },
    this
  );
}
__name(TransparentButton, "TransparentButton");
function IconTextButton({ icon, text, onClick, className = "" }) {
  return /* @__PURE__ */ jsxDEV("button", { type: "button", className: `button-icon-with-text mootimeter-btn-reset ${className}`, onClick, children: [
    /* @__PURE__ */ jsxDEV("span", { className: "mootimeter-btn-icon-only-transparent", "aria-hidden": "true", children: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${icon}` }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 109,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 108,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("span", { children: text }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 111,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 107,
    columnNumber: 9
  }, this);
}
__name(IconTextButton, "IconTextButton");
function SubmitButton({ label, busy, disabled = false, className = "mootimeter-btn mootimeter-btn-full", onClick }) {
  return /* @__PURE__ */ jsxDEV(
    "button",
    {
      type: onClick ? "button" : "submit",
      className,
      disabled: busy || disabled,
      "aria-busy": busy,
      onClick,
      children: [
        busy && /* @__PURE__ */ jsxDEV("span", { className: "spinner-border spinner-border-sm me-2", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 142,
          columnNumber: 22
        }, this),
        label
      ]
    },
    void 0,
    true,
    {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 135,
      columnNumber: 9
    },
    this
  );
}
__name(SubmitButton, "SubmitButton");
class ErrorBoundary extends Component {
  static {
    __name(this, "ErrorBoundary");
  }
  state = { error: null, resetKey: this.props.resetKey };
  /**
   * Remember the error to show the fallback.
   *
   * @param {Error} error
   * @returns {Partial<ErrorBoundaryState>}
   */
  static getDerivedStateFromError(error) {
    return { error };
  }
  /**
   * Show the view again once the user switched to another page or view.
   *
   * @param {ErrorBoundaryProps} props
   * @param {ErrorBoundaryState} state
   * @returns {Partial<ErrorBoundaryState>|null}
   */
  static getDerivedStateFromProps(props, state) {
    return props.resetKey === state.resetKey ? null : { error: null, resetKey: props.resetKey };
  }
  /**
   * Report the error.
   *
   * @param {Error} error
   * @param {ErrorInfo} info
   */
  componentDidCatch(error, info) {
    displayError(Object.assign(error, { backtrace: info.componentStack }));
  }
  /**
   * Render the view or, after an error, a notice.
   *
   * @returns {ReactNode}
   */
  render() {
    return this.state.error ? /* @__PURE__ */ jsxDEV(ViewFailed, {}, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 202,
      columnNumber: 35
    }, this) : this.props.children;
  }
}
function ViewFailed() {
  const s = useStrings("mod_mootimeter", ["viewfailed"]);
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-s", role: "alert", children: /* @__PURE__ */ jsxDEV("p", { children: s.viewfailed }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 215,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 214,
    columnNumber: 9
  }, this);
}
__name(ViewFailed, "ViewFailed");
function Notification({ type, text, icon = "", iconclass = "" }) {
  return /* @__PURE__ */ jsxDEV("div", { className: `mootimeter-colcontent-preview-notification notification-${type}`, role: "status", children: [
    /* @__PURE__ */ jsxDEV("span", { className: iconclass, children: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${icon}`, "aria-hidden": "true" }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 236,
      columnNumber: 41
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 236,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("p", { children: text }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 237,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 235,
    columnNumber: 9
  }, this);
}
__name(Notification, "Notification");
function FormattedHtml({ html, tag = "span", className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    notifyFilterContentUpdated(ref.current);
  }, [html]);
  return React.createElement(tag, { ref, className, dangerouslySetInnerHTML: { __html: html } });
}
__name(FormattedHtml, "FormattedHtml");
function QuestionHeader({ page, children, actions }) {
  const s = useStrings("mod_mootimeter", ["submissionclosed"]);
  const pill = /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-pill", children: /* @__PURE__ */ jsxDEV("span", { children: page.toolName }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 277,
    columnNumber: 51
  }, this) }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 277,
    columnNumber: 18
  }, this);
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview-header filter_mathjaxloader_equation", children: [
    actions ? /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-header-actions", children: [
      pill,
      actions
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 280,
      columnNumber: 24
    }, this) : pill,
    /* @__PURE__ */ jsxDEV(FormattedHtml, { tag: "h4", html: page.questionHtml }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 281,
      columnNumber: 13
    }, this),
    !page.submissionOpen && /* @__PURE__ */ jsxDEV(Notification, { type: "info", icon: "fa-lock", text: s.submissionclosed }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 282,
      columnNumber: 38
    }, this),
    children
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 279,
    columnNumber: 9
  }, this);
}
__name(QuestionHeader, "QuestionHeader");
function Choice({ type, checked, label, onChange, name, disabled = false, wrapperclass = "" }) {
  const prefix = type === "checkbox" ? "mootimeter-checkbox" : "mootimeter-radio-btn";
  const iconprefix = type === "checkbox" ? "checkbox" : "radio-btn";
  return /* @__PURE__ */ jsxDEV("div", { className: `${prefix} ${wrapperclass}`, children: /* @__PURE__ */ jsxDEV("label", { children: [
    /* @__PURE__ */ jsxDEV(
      "input",
      {
        type,
        className: type === "checkbox" ? "mootimeter-checkbox-switch" : "mootimeter-radio-btn",
        name,
        checked,
        disabled,
        onChange: (e) => onChange(e.target.checked)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 312,
        columnNumber: 17
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("span", { className: `${iconprefix}-icon-wrapper`, children: /* @__PURE__ */ jsxDEV("i", { className: `icon fa fa-check ${iconprefix}-icon`, "aria-hidden": "true" }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 321,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 320,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("span", { children: label }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 323,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 311,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 310,
    columnNumber: 9
  }, this);
}
__name(Choice, "Choice");
function TextSetting({ value, placeholder, label, etag, onSave }) {
  const [current, setCurrent] = useState(value);
  const focused = useRef(false);
  const draftEtag = useRef(etag);
  useEffect(() => {
    if (!focused.current) {
      setCurrent(value);
    }
  }, [value]);
  const store = /* @__PURE__ */ __name(() => {
    focused.current = false;
    if (current === value) {
      return;
    }
    onSave(current, draftEtag.current).catch(displayError);
  }, "store");
  return /* @__PURE__ */ jsxDEV(
    "input",
    {
      type: "text",
      className: "mootimeter-input mootimeterfullwidth mootimeter_settings_selector",
      "aria-label": label,
      placeholder,
      value: current,
      "data-mootimeter-editing": true,
      onFocus: () => {
        focused.current = true;
        draftEtag.current = etag;
      },
      onChange: (e) => setCurrent(e.target.value),
      onBlur: store,
      onKeyDown: (e) => e.key === "Enter" && e.target.blur()
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 371,
      columnNumber: 9
    },
    this
  );
}
__name(TextSetting, "TextSetting");
function NumberSetting({ value, label, min = 0, onSave }) {
  const [current, setCurrent] = useState(String(value));
  useEffect(() => setCurrent(String(value)), [value]);
  const store = /* @__PURE__ */ __name((newvalue) => {
    const cleaned = Math.max(min, Number.isFinite(newvalue) ? Math.trunc(newvalue) : min);
    setCurrent(String(cleaned));
    if (cleaned === value) {
      return;
    }
    onSave(cleaned).catch(displayError);
  }, "store");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-number-input", children: /* @__PURE__ */ jsxDEV("label", { children: [
    /* @__PURE__ */ jsxDEV("span", { className: "mootimeter-number-input-wrapper", children: [
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          type: "number",
          className: "mootimeter_settings_selector",
          min,
          value: current,
          onChange: (e) => setCurrent(e.target.value),
          onBlur: () => store(Number(current)),
          onKeyDown: (e) => e.key === "Enter" && e.target.blur()
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 419,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "mootimeter-btn-icon-only-transparent mootimeter-number-input-btn-up",
          "aria-hidden": "true",
          tabIndex: -1,
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => store(Number(current) + 1),
          children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-sort-up", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 436,
            columnNumber: 25
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 428,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "mootimeter-btn-icon-only-transparent mootimeter-number-input-btn-down",
          "aria-hidden": "true",
          tabIndex: -1,
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => store(Number(current) - 1),
          children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-sort-down", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 446,
            columnNumber: 25
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 438,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 418,
      columnNumber: 17
    }, this),
    label
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 417,
    columnNumber: 13
  }, this) }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 416,
    columnNumber: 9
  }, this);
}
__name(NumberSetting, "NumberSetting");
function CheckboxSetting({ value, label, disabled = false, onSave }) {
  const [current, setCurrent] = useState(value);
  useEffect(() => setCurrent(value), [value]);
  const change = /* @__PURE__ */ __name((checked) => {
    setCurrent(checked);
    onSave(checked).catch((error) => {
      setCurrent(value);
      displayError(error);
    });
  }, "change");
  return /* @__PURE__ */ jsxDEV(Choice, { type: "checkbox", checked: current, label, disabled, onChange: change }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 480,
    columnNumber: 12
  }, this);
}
__name(CheckboxSetting, "CheckboxSetting");
function AnonymousModeSetting({ page, onStored }) {
  const s = useStrings("mod_mootimeter", ["anonymousmode", "anonymousmode_desc"]);
  return /* @__PURE__ */ jsxDEV(
    CheckboxSetting,
    {
      value: page.anonymousMode,
      label: `${s.anonymousmode} ${s.anonymousmode_desc}`,
      disabled: page.hasAnswers,
      onSave: (anonymousMode) => patch("mod_mootimeter", `/pages/${page.id}`, { anonymousMode }).then(() => onStored?.())
    },
    void 0,
    false,
    {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 497,
      columnNumber: 9
    },
    this
  );
}
__name(AnonymousModeSetting, "AnonymousModeSetting");
function Divider() {
  return /* @__PURE__ */ jsxDEV("hr", { className: "divider" }, void 0, false, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 512,
    columnNumber: 12
  }, this);
}
__name(Divider, "Divider");
function Loading() {
  const s = useStrings("mod_mootimeter", ["loading"]);
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-render-loading", role: "status", children: [
    /* @__PURE__ */ jsxDEV("span", { className: "spinner-border spinner-border-sm", "aria-hidden": "true" }, void 0, false, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 524,
      columnNumber: 13
    }, this),
    " ",
    s.loading
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 523,
    columnNumber: 9
  }, this);
}
__name(Loading, "Loading");
function OverviewTable(props) {
  const { rows, offset, totalPages, currentPage, onPageChange, renderAnswer, onDelete, deleteTitle, deleteQuestion } = props;
  const s = useStrings("core", ["name", "answer", "date", "time", "options", "delete", "nothingtodisplay", "previous", "next"]);
  const m = useStrings("mod_mootimeter", ["show_answer_overview"]);
  const remove = /* @__PURE__ */ __name(async (row) => {
    if (await confirmDelete(deleteTitle, deleteQuestion)) {
      onDelete(row).catch(displayError);
    }
  }, "remove");
  return /* @__PURE__ */ jsxDEV("div", { className: `mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto ${props.className ?? ""}`, children: [
    /* @__PURE__ */ jsxDEV("table", { className: "table", children: [
      /* @__PURE__ */ jsxDEV("caption", { className: "sr-only", children: m.show_answer_overview }, void 0, false, {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 570,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("thead", { children: /* @__PURE__ */ jsxDEV("tr", { children: [
        /* @__PURE__ */ jsxDEV("th", { scope: "col", children: "#" }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 573,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("th", { scope: "col", children: s.name }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 574,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("th", { scope: "col", children: s.answer }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 575,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("th", { scope: "col", children: [
          s.date,
          " / ",
          s.time
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 576,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("th", { scope: "col", children: s.options }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 577,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 572,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 571,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("tbody", { children: [
        !rows.length && /* @__PURE__ */ jsxDEV("tr", { children: /* @__PURE__ */ jsxDEV("td", { colSpan: 5, children: s.nothingtodisplay }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 583,
          columnNumber: 29
        }, this) }, void 0, false, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 582,
          columnNumber: 25
        }, this),
        rows.map((row, index) => /* @__PURE__ */ jsxDEV("tr", { children: [
          /* @__PURE__ */ jsxDEV("td", { children: offset + index + 1 }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 588,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: row.fullName }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 589,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: renderAnswer(row) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 590,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: row.createdAtText ?? "" }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 591,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("td", { children: /* @__PURE__ */ jsxDEV(IconButton, { icon: "fa-trash", title: s.delete, onClick: () => remove(row) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 593,
            columnNumber: 33
          }, this) }, void 0, false, {
            fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
            lineNumber: 592,
            columnNumber: 29
          }, this)
        ] }, row.id, true, {
          fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
          lineNumber: 587,
          columnNumber: 25
        }, this))
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 580,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
      lineNumber: 569,
      columnNumber: 13
    }, this),
    totalPages > 1 && /* @__PURE__ */ jsxDEV(
      Pagination,
      {
        totalPages,
        currentPage,
        onPageChange,
        ariaLabel: m.show_answer_overview,
        previousPageLabel: s.previous,
        nextPageLabel: s.next
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
        lineNumber: 600,
        columnNumber: 17
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/js/esm/src/lib/components.tsx",
    lineNumber: 568,
    columnNumber: 9
  }, this);
}
__name(OverviewTable, "OverviewTable");
export {
  AnonymousModeSetting,
  CheckboxSetting,
  Choice,
  Divider,
  ErrorBoundary,
  FormattedHtml,
  IconButton,
  IconTextButton,
  Loading,
  Notification,
  NumberSetting,
  OverviewTable,
  QuestionHeader,
  SubmitButton,
  TextSetting,
  TransparentButton
};
//# sourceMappingURL=components.dev.js.map
