var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Settings of the scale tool.
 *
 * @module     mootimetertool_scale/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { etagOf, patch, put } from "@moodle/lms/mod_mootimeter/lib/api";
import {
  AnonymousModeSetting,
  CheckboxSetting,
  IconTextButton,
  Loading,
  Notification,
  NumberSetting,
  TextSetting,
  TransparentButton
} from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { confirmDelete, displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT, MAX_LENGTH } from "./types";
function Settings({ page, settingsVersion, refresh }) {
  const s = useStrings(COMPONENT, [
    "scalemin",
    "scalemax",
    "scalelocked",
    "labelmin",
    "labelmid",
    "labelmax",
    "requireall",
    "statements",
    "statement",
    "statement_placeholder",
    "addstatement",
    "deletestatement"
  ]);
  const c = useStrings("core", ["settings", "delete", "moveup", "movedown"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 52,
      columnNumber: 16
    }, this);
  }
  const save = /* @__PURE__ */ __name((body) => patch(COMPONENT, `/pages/${page.id}`, body).then(refresh), "save");
  const items = data.statements.map(({ id, text }) => ({ id, text }));
  const etag = etagOf(data);
  const saveStatements = /* @__PURE__ */ __name((changed, draftEtag = etag) => put(COMPONENT, `/pages/${page.id}/statements`, { items: changed }, { ifMatch: draftEtag }).then(refresh), "saveStatements");
  const move = /* @__PURE__ */ __name((index, offset) => {
    const changed = [...items];
    [changed[index], changed[index + offset]] = [changed[index + offset], changed[index]];
    saveStatements(changed).catch(displayError);
  }, "move");
  const addStatement = /* @__PURE__ */ __name(() => {
    saveStatements([...items, { text: "" }]).catch(displayError);
  }, "addStatement");
  const removeStatement = /* @__PURE__ */ __name(async (index) => {
    if (!page.hasAnswers || await confirmDelete(s.statement, s.deletestatement)) {
      saveStatements(items.filter((_, i) => i !== index)).catch(displayError);
    }
  }, "removeStatement");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("p", { className: "text-bold", children: c.settings }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 78,
      columnNumber: 13
    }, this),
    page.hasAnswers ? /* @__PURE__ */ jsxDEV(Notification, { type: "info", icon: "fa-lock", text: `${s.scalelocked} (${data.min} \u2013 ${data.max})` }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 80,
      columnNumber: 17
    }, this) : /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(NumberSetting, { value: data.min, min: -100, label: s.scalemin, onSave: (min) => save({ min }) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
        lineNumber: 83,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(NumberSetting, { value: data.max, min: -99, label: s.scalemax, onSave: (max) => save({ max }) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
        lineNumber: 84,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 82,
      columnNumber: 17
    }, this),
    ["labelMin", "labelMid", "labelMax"].map((key) => /* @__PURE__ */ jsxDEV(
      TextSetting,
      {
        value: data[key],
        label: s[key.toLowerCase()],
        placeholder: s[key.toLowerCase()],
        maxLength: MAX_LENGTH,
        onSave: (value) => save({ [key]: value })
      },
      key,
      false,
      {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
        lineNumber: 88,
        columnNumber: 17
      },
      this
    )),
    /* @__PURE__ */ jsxDEV(CheckboxSetting, { value: data.requireAll, label: s.requireall, onSave: (requireAll) => save({ requireAll }) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 97,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("p", { className: "text-bold mt-3", children: s.statements }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 99,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("ol", { className: "mootimetertool-scale-statementlist list-unstyled", children: items.map((item, index) => /* @__PURE__ */ jsxDEV("li", { className: "d-flex align-items-center", children: [
      /* @__PURE__ */ jsxDEV(
        TextSetting,
        {
          value: item.text,
          label: `${s.statement} ${index + 1}`,
          placeholder: s.statement_placeholder,
          maxLength: MAX_LENGTH,
          etag,
          onSave: (text, draftEtag) => saveStatements(
            items.map((other, i) => i === index ? { ...other, text } : other),
            draftEtag
          )
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
          lineNumber: 103,
          columnNumber: 25
        },
        this
      ),
      index > 0 && /* @__PURE__ */ jsxDEV(TransparentButton, { icon: "fa-arrow-up", title: c.moveup, onClick: () => move(index, -1) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
        lineNumber: 114,
        columnNumber: 39
      }, this),
      index < items.length - 1 && /* @__PURE__ */ jsxDEV(TransparentButton, { icon: "fa-arrow-down", title: c.movedown, onClick: () => move(index, 1) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
        lineNumber: 116,
        columnNumber: 29
      }, this),
      items.length > 1 && /* @__PURE__ */ jsxDEV(
        TransparentButton,
        {
          icon: "fa-trash",
          title: `${c.delete}: ${s.statement} ${index + 1}`,
          onClick: () => removeStatement(index)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
          lineNumber: 119,
          columnNumber: 29
        },
        this
      )
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 102,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 100,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(IconTextButton, { icon: "fa-plus", text: s.addstatement, onClick: addStatement, className: "mb-3" }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 125,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(AnonymousModeSetting, { page, onStored: refresh }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
      lineNumber: 127,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/scale/js/esm/src/settings.tsx",
    lineNumber: 77,
    columnNumber: 9
  }, this);
}
__name(Settings, "Settings");
export {
  Settings as default
};
//# sourceMappingURL=settings.dev.js.map
