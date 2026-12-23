var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Question view of the wordcloud tool.
 *
 * @module     mootimetertool_wordcloud/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useState } from "react";
import { post, remove as removeResource } from "@moodle/lms/mod_mootimeter/lib/api";
import { AnonymityHint, Loading, Notification, QuestionHeader, SubmitButton } from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings, useSubmission } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { confirmDelete, displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT, MAX_LENGTH } from "./types";
function Content({ page, isModerator, settingsVersion, refresh }) {
  const s = useStrings("mootimetertool_wordcloud", ["submit", "type_answer"]);
  const m = useStrings("mod_mootimeter", ["delete_single_answer_dialog_title", "delete_single_answer_dialog_question"]);
  const c = useStrings("core", ["delete"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
  const [answer, setAnswer] = useState("");
  const submission = useSubmission(page.submissionOpen, page.closesAt);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 49,
      columnNumber: 16
    }, this);
  }
  const submit = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (await submission.run(() => post(COMPONENT, `/pages/${page.id}/answers`, { text: answer }))) {
      setAnswer("");
      refresh();
    }
  }, "submit");
  const remove = /* @__PURE__ */ __name(async (answerid) => {
    if (await confirmDelete(m.delete_single_answer_dialog_title, m.delete_single_answer_dialog_question)) {
      removeResource(COMPONENT, `/pages/${page.id}/answers/${answerid}`).then(refresh).catch(displayError);
    }
  }, "remove");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-s", children: [
    /* @__PURE__ */ jsxDEV(QuestionHeader, { page, children: submission.problem && /* @__PURE__ */ jsxDEV(Notification, { type: "warning", icon: "fa-exclamation", text: submission.problem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 69,
      columnNumber: 40
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 68,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "filter_mathjaxloader_equation", id: "mtmt_wordcloud_pills", children: data.ownAnswers.map((item) => /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-pill mootimeter-pill-inline", children: /* @__PURE__ */ jsxDEV("span", { children: [
      item.text,
      (page.submissionOpen || isModerator) && /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "btn btn-link p-0 ms-1",
          title: c.delete,
          "aria-label": `${c.delete}: ${item.text}`,
          onClick: () => remove(item.id),
          children: /* @__PURE__ */ jsxDEV("i", { className: "fa fa-times", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
            lineNumber: 84,
            columnNumber: 33
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
          lineNumber: 77,
          columnNumber: 70
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 75,
      columnNumber: 25
    }, this) }, item.id, false, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 74,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 72,
      columnNumber: 13
    }, this),
    page.submissionOpen && /* @__PURE__ */ jsxDEV("form", { onSubmit: submit, className: "d-flex flex-column gap-3", children: [
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          type: "text",
          className: "mootimeter-input mootimeterfullwidth mtmt-wc-answerinput",
          "aria-label": s.type_answer,
          placeholder: s.type_answer,
          maxLength: MAX_LENGTH,
          value: answer,
          autoFocus: true,
          onChange: (e) => {
            setAnswer(e.target.value);
            submission.setProblem("");
          }
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
          lineNumber: 92,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(SubmitButton, { label: s.submit, busy: submission.busy }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
        lineNumber: 105,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(AnonymityHint, { page, isModerator }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
        lineNumber: 106,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
      lineNumber: 91,
      columnNumber: 37
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/wordcloud/js/esm/src/content.tsx",
    lineNumber: 67,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
