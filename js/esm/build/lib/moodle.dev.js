var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Moodle user interface services that are not available as ESM modules yet: dialogues, toasts, filters and the edit mode.
 *
 * @module     mod_mootimeter/lib/moodle
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { requireAsync } from "@moodle/lms/core/amd";
import { mountReactApp } from "@moodle/lms/core/mount";
import { getString } from "@moodle/lms/core/stringUtils";
import { ApiError, STATUS_NO_RESPONSE } from "./api";
let offlinemessages = null;
async function preloadErrorHandling() {
  const [networkerror] = await Promise.all([
    getString("networkerror", "mod_mootimeter"),
    requireAsync("core/toast"),
    requireAsync("core/notification")
  ]);
  offlinemessages = { networkerror };
}
__name(preloadErrorHandling, "preloadErrorHandling");
function errorMessage(error) {
  return error.status === STATUS_NO_RESPONSE ? offlinemessages?.networkerror ?? error.message : error.message;
}
__name(errorMessage, "errorMessage");
const escapeHtml = /* @__PURE__ */ __name((text) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`), "escapeHtml");
async function displayError(error) {
  if (error instanceof ApiError) {
    try {
      await addToast(errorMessage(error), "danger");
    } catch {
    }
    return;
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return;
  }
  const Notification = await requireAsync("core/notification");
  Notification.exception(error);
}
__name(displayError, "displayError");
async function confirmDelete(title, question) {
  const Notification = await requireAsync("core/notification");
  try {
    await Notification.deleteCancelPromise(title, question, await getString("delete", "core"));
    return true;
  } catch {
    return false;
  }
}
__name(confirmDelete, "confirmDelete");
async function addToast(message, type = "success") {
  const Toast = await requireAsync("core/toast");
  await Toast.add(escapeHtml(message), { type });
}
__name(addToast, "addToast");
const EDIT_MODE_SET_EVENT = "core/edit_switch/editModeSet";
function enableEditMode() {
  const editswitch = document.querySelector('input[name="setmode"][data-context]');
  if (editswitch?.checked) {
    editswitch.dispatchEvent(new Event("change", { bubbles: true }));
  } else {
    editswitch?.click();
  }
}
__name(enableEditMode, "enableEditMode");
async function notifyFilterContentUpdated(node) {
  if (node) {
    const FilterEvents = await requireAsync("core_filters/events");
    FilterEvents.notifyFilterContentUpdated([node]);
  }
}
__name(notifyFilterContentUpdated, "notifyFilterContentUpdated");
async function showModalForm(formClass, args, title, onSubmitted, returnFocus = null, saveButtonText) {
  const ModalForm = await requireAsync("core_form/modalform");
  const form = new ModalForm({ formClass, args, modalConfig: { title }, returnFocus, saveButtonText });
  form.addEventListener(form.events.FORM_SUBMITTED, (e) => onSubmitted(e.detail));
  await form.show();
}
__name(showModalForm, "showModalForm");
async function showReactModal(title, component, props, large = false) {
  const [Modal, ModalEvents] = await Promise.all([
    requireAsync("core/modal"),
    requireAsync("core/modal_events")
  ]);
  const modal = await Modal.create({ title, body: "", large, show: true, removeOnClose: true });
  const container = document.createElement("div");
  container.className = "mootimeter-modal-content";
  modal.getBody().get(0).append(container);
  const unmount = mountReactApp(container, component, { ...props, close: /* @__PURE__ */ __name(() => modal.hide(), "close") });
  modal.getRoot().on(ModalEvents.hidden, unmount);
}
__name(showReactModal, "showReactModal");
const plainText = /* @__PURE__ */ __name((html) => new DOMParser().parseFromString(html, "text/html").body.textContent ?? "", "plainText");
export {
  EDIT_MODE_SET_EVENT,
  addToast,
  confirmDelete,
  displayError,
  enableEditMode,
  errorMessage,
  notifyFilterContentUpdated,
  plainText,
  preloadErrorHandling,
  showModalForm,
  showReactModal
};
//# sourceMappingURL=moodle.dev.js.map
