var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * List whose entries are reordered by drag and drop or with buttons, which also work with the keyboard.
 *
 * @module     mootimetertool_ranking/sortable
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT, move } from "./types";
function Sortable(props) {
  const { items, keyOf, labelOf, render, onChange, disabled = false } = props;
  const s = useStrings(COMPONENT, ["moveup", "movedown", "movedto"]);
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const list = useRef(null);
  const [focus, setFocus] = useState(null);
  useEffect(() => {
    if (!focus || !list.current) {
      return;
    }
    const buttons = list.current.querySelectorAll(`[data-key="${focus.key}"] button[data-direction]`);
    const preferred = Array.from(buttons).find((button) => button.dataset.direction === focus.direction);
    const target = preferred && !preferred.disabled ? preferred : Array.from(buttons).find((button) => !button.disabled);
    target?.focus();
    setFocus(null);
  }, [focus, items]);
  const moveTo = /* @__PURE__ */ __name((from, to, direction) => {
    if (to < 0 || to >= items.length || from === to) {
      return;
    }
    onChange(move(items, from, to));
    setAnnouncement(s.movedto.replace("{$a->item}", labelOf(items[from])).replace("{$a->position}", String(to + 1)));
    if (direction) {
      setFocus({ key: keyOf(items[from]), direction });
    }
  }, "moveTo");
  const classesOf = /* @__PURE__ */ __name((index) => {
    const classes = ["mootimetertool-ranking-entry"];
    if (over === index && dragged !== index) {
      classes.push("mootimetertool-ranking-over");
    }
    if (dragged === index) {
      classes.push("mootimetertool-ranking-dragged");
    }
    return classes.join(" ");
  }, "classesOf");
  const drop = /* @__PURE__ */ __name((index) => {
    if (dragged !== null) {
      moveTo(dragged, index);
    }
    setDragged(null);
    setOver(null);
  }, "drop");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("ol", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "sortable", ref: list, children: items.map((item, index) => /* @__PURE__ */ jsxDEV(
      "li",
      {
        "data-key": keyOf(item),
        className: classesOf(index),
        draggable: !disabled,
        onDragStart: (e) => {
          e.dataTransfer.effectAllowed = "move";
          setDragged(index);
        },
        onDragOver: (e) => {
          if (dragged !== null) {
            e.preventDefault();
            setOver(index);
          }
        },
        onDragEnd: () => {
          setDragged(null);
          setOver(null);
        },
        onDrop: (e) => {
          e.preventDefault();
          drop(index);
        },
        children: [
          /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-place", "aria-hidden": "true", children: index + 1 }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 121,
            columnNumber: 25
          }, this),
          !disabled && /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-grip-vertical mootimetertool-ranking-handle", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 123,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: render(item, index) }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 125,
            columnNumber: 25
          }, this),
          !disabled && /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-buttons", children: [
            /* @__PURE__ */ jsxDEV(
              "button",
              {
                type: "button",
                className: "btn btn-link p-1",
                title: s.moveup,
                "aria-label": `${s.moveup}: ${labelOf(item)}`,
                disabled: index === 0,
                "data-direction": "up",
                onClick: () => moveTo(index, index - 1, "up"),
                children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-arrow-up", "aria-hidden": "true" }, void 0, false, {
                  fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                  lineNumber: 137,
                  columnNumber: 37
                }, this)
              },
              void 0,
              false,
              {
                fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                lineNumber: 128,
                columnNumber: 33
              },
              this
            ),
            /* @__PURE__ */ jsxDEV(
              "button",
              {
                type: "button",
                className: "btn btn-link p-1",
                title: s.movedown,
                "aria-label": `${s.movedown}: ${labelOf(item)}`,
                disabled: index === items.length - 1,
                "data-direction": "down",
                onClick: () => moveTo(index, index + 1, "down"),
                children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-arrow-down", "aria-hidden": "true" }, void 0, false, {
                  fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                  lineNumber: 148,
                  columnNumber: 37
                }, this)
              },
              void 0,
              false,
              {
                fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                lineNumber: 139,
                columnNumber: 33
              },
              this
            )
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 127,
            columnNumber: 29
          }, this)
        ]
      },
      keyOf(item),
      true,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
        lineNumber: 97,
        columnNumber: 21
      },
      this
    )) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
      lineNumber: 95,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "visually-hidden", "aria-live": "polite", children: announcement }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
      lineNumber: 155,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
    lineNumber: 94,
    columnNumber: 9
  }, this);
}
__name(Sortable, "Sortable");
export {
  Sortable as default
};
//# sourceMappingURL=sortable.dev.js.map
