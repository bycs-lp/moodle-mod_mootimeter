var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Moderator view of a ranking page: the statements are corrected and deleted here, added and ordered in modals.
 *
 * @module     mootimetertool_ranking/manage
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { etagOf, patch, remove } from "@moodle/lms/mod_mootimeter/lib/api";
import { Notification, TextSetting, TransparentButton } from "@moodle/lms/mod_mootimeter/lib/components";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { confirmDelete, displayError, plainText, showReactModal } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { AddItemModal, CorrectOrderModal } from "./modals";
import { VoteButtons, VotesLeft } from "./votes";
import { COMPONENT, MAX_LENGTH } from "./types";
function ManageActions({ page, data, refresh }) {
  const s = useStrings(COMPONENT, ["additem", "definecorrectorder"]);
  if (page.hasAnswers) {
    return null;
  }
  const add = /* @__PURE__ */ __name(() => {
    showReactModal(s.additem, AddItemModal, { pageId: page.id, onChanged: refresh }).catch(displayError);
  }, "add");
  const order = /* @__PURE__ */ __name(() => {
    const props = { pageId: page.id, items: data.items, etag: etagOf(data), onChanged: refresh };
    showReactModal(s.definecorrectorder, CorrectOrderModal, props, true).catch(displayError);
  }, "order");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV(TransparentButton, { icon: "fa-plus", title: s.additem, className: "text-body", onClick: add }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 61,
      columnNumber: 13
    }, this),
    data.useCorrectOrder && data.items.length > 1 && /* @__PURE__ */ jsxDEV(TransparentButton, { icon: "fa-sort", title: s.definecorrectorder, className: "text-body", onClick: order }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 63,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
    lineNumber: 60,
    columnNumber: 9
  }, this);
}
__name(ManageActions, "ManageActions");
function Manage(props) {
  const { page, data, refresh } = props;
  const voting = data.method === "votes" && data.phase === "rank";
  const s = useStrings(COMPONENT, [
    "edititem",
    "deleteitem",
    "deleteitem_confirm",
    "noitems_teacher",
    "itemslocked",
    "suggestedby",
    "correctorder_defined"
  ]);
  const locked = page.hasAnswers;
  const path = `/pages/${page.id}/items`;
  const removeItem = /* @__PURE__ */ __name(async (item) => {
    if (await confirmDelete(s.deleteitem, s.deleteitem_confirm)) {
      remove(COMPONENT, `${path}/${item.id}`).then(refresh).catch(displayError);
    }
  }, "removeItem");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-ranking", children: [
    locked && /* @__PURE__ */ jsxDEV(Notification, { type: "info", icon: "fa-lock", text: s.itemslocked }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 94,
      columnNumber: 24
    }, this),
    !data.items.length && /* @__PURE__ */ jsxDEV("p", { children: s.noitems_teacher }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 95,
      columnNumber: 36
    }, this),
    data.useCorrectOrder && data.items.length > 1 && /* @__PURE__ */ jsxDEV("p", { className: "small mb-0", children: s.correctorder_defined }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 96,
      columnNumber: 63
    }, this),
    voting && data.items.length > 0 && /* @__PURE__ */ jsxDEV(VotesLeft, { data }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 97,
      columnNumber: 49
    }, this),
    /* @__PURE__ */ jsxDEV("ol", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "items", children: data.items.map((item, index) => /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-ranking-entry", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-place", "aria-hidden": "true", children: data.useCorrectOrder ? index + 1 : "\u2022" }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
        lineNumber: 101,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: [
        /* @__PURE__ */ jsxDEV(
          TextSetting,
          {
            value: item.text,
            label: `${s.edititem}: ${plainText(item.textHtml)}`,
            maxLength: MAX_LENGTH,
            onSave: (changed) => patch(COMPONENT, `${path}/${item.id}`, { text: changed }).then(refresh)
          },
          void 0,
          false,
          {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
            lineNumber: 105,
            columnNumber: 29
          },
          this
        ),
        item.suggested && /* @__PURE__ */ jsxDEV("span", { className: "small d-block", children: s.suggestedby }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
          lineNumber: 111,
          columnNumber: 48
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
        lineNumber: 104,
        columnNumber: 25
      }, this),
      voting && /* @__PURE__ */ jsxDEV(VoteButtons, { ...props, item }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
        lineNumber: 113,
        columnNumber: 36
      }, this),
      !locked && /* @__PURE__ */ jsxDEV(
        TransparentButton,
        {
          icon: "fa-trash",
          title: `${s.deleteitem}: ${plainText(item.textHtml)}`,
          className: "text-body",
          onClick: () => removeItem(item)
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
          lineNumber: 115,
          columnNumber: 29
        },
        this
      )
    ] }, item.id, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 100,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
      lineNumber: 98,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/manage.tsx",
    lineNumber: 93,
    columnNumber: 9
  }, this);
}
__name(Manage, "Manage");
export {
  ManageActions,
  Manage as default
};
//# sourceMappingURL=manage.dev.js.map
