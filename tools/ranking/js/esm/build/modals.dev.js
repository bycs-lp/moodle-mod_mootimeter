var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Modals of moderators: add a statement and define the correct order.
 *
 * @module     mootimetertool_ranking/modals
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useState } from "react";
import { ApiError, post, put } from "@moodle/lms/mod_mootimeter/lib/api";
import { FormattedHtml } from "@moodle/lms/mod_mootimeter/lib/components";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { addToast, displayError, plainText } from "@moodle/lms/mod_mootimeter/lib/moodle";
import Sortable from "./sortable";
import { COMPONENT, MAX_LENGTH } from "./types";
function AddItemModal({ pageId, onChanged, close }) {
  const s = useStrings(COMPONENT, ["additem", "additem_placeholder", "itemadded"]);
  const c = useStrings("core", ["closebuttontitle"]);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const add = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    try {
      await post(COMPONENT, `/pages/${pageId}/items`, { text });
      addToast(s.itemadded.replace("{$a}", text.trim()));
      setText("");
      setProblem("");
      onChanged();
    } catch (error) {
      if (error instanceof ApiError && [409, 422].includes(error.status)) {
        setProblem(error.message);
      } else {
        displayError(error);
      }
    }
  }, "add");
  return /* @__PURE__ */ jsxDEV("form", { onSubmit: add, children: [
    /* @__PURE__ */ jsxDEV("div", { className: "input-group", children: [
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          type: "text",
          className: "form-control",
          maxLength: MAX_LENGTH,
          "aria-label": s.additem_placeholder,
          placeholder: s.additem_placeholder,
          value: text,
          autoFocus: true,
          onChange: (e) => {
            setText(e.target.value);
            setProblem("");
          }
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
          lineNumber: 70,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("button", { type: "submit", className: "btn btn-primary", disabled: !text.trim(), children: s.additem }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
        lineNumber: 83,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
      lineNumber: 69,
      columnNumber: 13
    }, this),
    problem && /* @__PURE__ */ jsxDEV("div", { className: "alert alert-warning mt-2 mb-0", role: "alert", children: problem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
      lineNumber: 85,
      columnNumber: 25
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex justify-content-end mt-3", children: /* @__PURE__ */ jsxDEV("button", { type: "button", className: "btn btn-secondary", onClick: close, children: c.closebuttontitle }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
      lineNumber: 87,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
      lineNumber: 86,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
    lineNumber: 68,
    columnNumber: 9
  }, this);
}
__name(AddItemModal, "AddItemModal");
function CorrectOrderModal({ pageId, items, etag, onChanged, close }) {
  const s = useStrings(COMPONENT, ["correctorder_undefined", "savecorrectorder"]);
  const c = useStrings("core", ["cancel"]);
  const [order, setOrder] = useState(items);
  const save = /* @__PURE__ */ __name(async () => {
    try {
      await put(COMPONENT, `/pages/${pageId}/items`, { items: order.map(({ id, text }) => ({ id, text })) }, { ifMatch: etag });
      onChanged();
      close();
    } catch (error) {
      if (error instanceof ApiError && error.status === 412) {
        close();
      }
      displayError(error);
    }
  }, "save");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-ranking-modal", children: [
    /* @__PURE__ */ jsxDEV("p", { children: s.correctorder_undefined }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
      lineNumber: 128,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      Sortable,
      {
        items: order,
        keyOf: (item) => item.id,
        labelOf: (item) => plainText(item.textHtml),
        render: (item) => /* @__PURE__ */ jsxDEV(FormattedHtml, { html: item.textHtml }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
          lineNumber: 133,
          columnNumber: 35
        }, this),
        onChange: setOrder
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
        lineNumber: 129,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("div", { className: "d-flex justify-content-end gap-2 mt-3", children: [
      /* @__PURE__ */ jsxDEV("button", { type: "button", className: "btn btn-secondary", onClick: close, children: c.cancel }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
        lineNumber: 137,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("button", { type: "button", className: "btn btn-primary", onClick: save, children: s.savecorrectorder }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
        lineNumber: 138,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
      lineNumber: 136,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/modals.tsx",
    lineNumber: 127,
    columnNumber: 9
  }, this);
}
__name(CorrectOrderModal, "CorrectOrderModal");
export {
  AddItemModal,
  CorrectOrderModal
};
//# sourceMappingURL=modals.dev.js.map
