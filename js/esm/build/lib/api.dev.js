var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Client of the REST API of mod_mootimeter and the mootimetertool subplugins.
 *
 * core/fetch rejects failed requests with the status text only, this client exposes the RFC 9457 problem details.
 *
 * @module     mod_mootimeter/lib/api
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import config from "@moodle/lms/core/config";
import Pending from "@moodle/lms/core/pending";
class ApiError extends Error {
  static {
    __name(this, "ApiError");
  }
  status;
  code;
  details;
  constructor(status, problem, fallback) {
    super(String(problem?.detail ?? problem?.message ?? fallback));
    this.name = "ApiError";
    this.status = status;
    this.code = String(problem?.code ?? problem?.errorcode ?? "");
    this.details = Array.isArray(problem?.details) ? problem.details : [];
  }
}
const STATUS_NO_RESPONSE = 0;
const REQUEST_TIMEOUT = 2e4;
const pageEtags = /* @__PURE__ */ new Map();
const conflicted = /* @__PURE__ */ new Set();
const PAGE_CHANGED_EVENT = "mod_mootimeter:pagechanged";
const pageWrites = /* @__PURE__ */ new Map();
const completedWrites = /* @__PURE__ */ new Map();
const resourceEtags = /* @__PURE__ */ new WeakMap();
const isEditing = /* @__PURE__ */ __name(() => {
  const field = document.activeElement;
  const input = field?.matches('input, textarea, select, [contenteditable="true"]');
  return Boolean(input && field?.closest("[data-mootimeter-editing]"));
}, "isEditing");
const pageIdOf = /* @__PURE__ */ __name((path) => Number(/^\/pages\/(\d+)(\/|\?|$)/.exec(path)?.[1] ?? 0), "pageIdOf");
const forgetPageEtag = /* @__PURE__ */ __name((pageId) => {
  pageEtags.delete(pageId);
}, "forgetPageEtag");
const getPageEtag = /* @__PURE__ */ __name((pageId) => pageEtags.get(pageId), "getPageEtag");
const etagOf = /* @__PURE__ */ __name((resource) => resourceEtags.get(resource), "etagOf");
function request(method, component, path, body, options = {}) {
  const pageid = pageIdOf(path);
  if (method === "GET" || !pageid) {
    return send(method, component, path, body, options);
  }
  const previous = pageWrites.get(pageid) ?? Promise.resolve();
  const result = previous.catch(() => void 0).then(() => send(method, component, path, body, options));
  pageWrites.set(pageid, result);
  return result;
}
__name(request, "request");
function trackEtag(pageid, method, response, writes) {
  const etag = response.headers.get("ETag");
  if (method !== "GET") {
    completedWrites.set(pageid, writes + 1);
  }
  const outdated = method === "GET" && (completedWrites.get(pageid) ?? 0) !== writes;
  if (etag && !outdated && (method !== "GET" || !isEditing() || conflicted.has(pageid))) {
    pageEtags.set(pageid, etag);
    conflicted.delete(pageid);
  }
  if (response.status === 412) {
    conflicted.add(pageid);
    document.dispatchEvent(new CustomEvent(PAGE_CHANGED_EVENT, { detail: pageid }));
  }
}
__name(trackEtag, "trackEtag");
function rememberEtag(data, response) {
  const etag = response.headers.get("ETag");
  if (etag && data && typeof data === "object") {
    resourceEtags.set(data, etag);
  }
}
__name(rememberEtag, "rememberEtag");
async function send(method, component, path, body, options) {
  const pageid = pageIdOf(path);
  const writes = completedWrites.get(pageid) ?? 0;
  const pending = new Pending(`${component}:${method} ${path}`);
  const controller = new AbortController();
  const abort = /* @__PURE__ */ __name(() => controller.abort(), "abort");
  options.signal?.addEventListener("abort", abort);
  if (options.signal?.aborted) {
    abort();
  }
  const timer = window.setTimeout(abort, options.timeout ?? REQUEST_TIMEOUT);
  try {
    const headers = { "Accept": "application/json, application/problem+json" };
    if (body !== void 0) {
      headers["Content-Type"] = "application/json";
    }
    if (method !== "GET") {
      headers["X-Moodle-Sesskey"] = config.sesskey;
    }
    const ifmatch = options.ifMatch ?? pageEtags.get(pageid);
    if (method !== "GET" && ifmatch) {
      headers["If-Match"] = ifmatch;
    }
    let response;
    let text;
    try {
      response = await fetch(`${config.apibase}/rest/v2/${component}${path}`, {
        method,
        headers,
        credentials: "same-origin",
        body: body === void 0 ? void 0 : JSON.stringify(body),
        signal: controller.signal
      });
      text = await response.text();
    } catch (error) {
      if (options.signal?.aborted) {
        throw error;
      }
      throw new ApiError(STATUS_NO_RESPONSE, { code: "networkerror" }, String(error?.message ?? error));
    }
    if (pageid) {
      trackEtag(pageid, method, response, writes);
    }
    if (response.status === 204) {
      return void 0;
    }
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
    }
    if (!response.ok) {
      throw new ApiError(response.status, data, response.statusText);
    }
    rememberEtag(data, response);
    return data;
  } finally {
    window.clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
    pending.resolve();
  }
}
__name(send, "send");
const get = /* @__PURE__ */ __name((component, path, options = {}) => request("GET", component, path, void 0, options), "get");
async function getAll(component, path) {
  const separator = path.includes("?") ? "&" : "?";
  const items = [];
  for (let page = 1; ; page++) {
    const collection = await get(component, `${path}${separator}page=${page}&pagesize=100`);
    items.push(...collection.items);
    if (!collection.items.length || items.length >= collection.pagination.totalItems) {
      return items;
    }
  }
}
__name(getAll, "getAll");
const post = /* @__PURE__ */ __name((component, path, body = {}) => request("POST", component, path, body), "post");
const put = /* @__PURE__ */ __name((component, path, body, options = {}) => request("PUT", component, path, body, options), "put");
const patch = /* @__PURE__ */ __name((component, path, body) => request("PATCH", component, path, body), "patch");
const remove = /* @__PURE__ */ __name((component, path) => request("DELETE", component, path), "remove");
export {
  ApiError,
  PAGE_CHANGED_EVENT,
  REQUEST_TIMEOUT,
  STATUS_NO_RESPONSE,
  etagOf,
  forgetPageEtag,
  get,
  getAll,
  getPageEtag,
  patch,
  post,
  put,
  remove,
  request
};
//# sourceMappingURL=api.dev.js.map
