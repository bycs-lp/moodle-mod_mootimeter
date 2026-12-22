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
const pageIdOf = /* @__PURE__ */ __name((path) => Number(/^\/pages\/(\d+)(\/|\?|$)/.exec(path)?.[1] ?? 0), "pageIdOf");
const forgetPageEtag = /* @__PURE__ */ __name((pageId) => {
  pageEtags.delete(pageId);
}, "forgetPageEtag");
async function request(method, component, path, body, options = {}) {
  const pending = new Pending(`${component}:${method} ${path}`);
  const controller = new AbortController();
  const abort = /* @__PURE__ */ __name(() => controller.abort(), "abort");
  options.signal?.addEventListener("abort", abort);
  const timer = window.setTimeout(abort, options.timeout ?? REQUEST_TIMEOUT);
  const pageid = pageIdOf(path);
  try {
    const headers = { "Accept": "application/json, application/problem+json" };
    if (body !== void 0) {
      headers["Content-Type"] = "application/json";
    }
    if (method !== "GET") {
      headers["X-Moodle-Sesskey"] = config.sesskey;
    }
    if (["PATCH", "PUT"].includes(method) && pageEtags.has(pageid)) {
      headers["If-Match"] = pageEtags.get(pageid);
    }
    let response;
    try {
      response = await fetch(`${config.apibase}/rest/v2/${component}${path}`, {
        method,
        headers,
        credentials: "same-origin",
        body: body === void 0 ? void 0 : JSON.stringify(body),
        signal: controller.signal
      });
    } catch (error) {
      if (options.signal?.aborted) {
        throw error;
      }
      throw new ApiError(STATUS_NO_RESPONSE, { code: "networkerror" }, String(error?.message ?? error));
    }
    const etag = response.headers.get("ETag");
    if (pageid && etag) {
      pageEtags.set(pageid, etag);
    }
    if (response.status === 204) {
      return void 0;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 412) {
        forgetPageEtag(pageid);
      }
      throw new ApiError(response.status, data, response.statusText);
    }
    return data;
  } finally {
    window.clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
    pending.resolve();
  }
}
__name(request, "request");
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
const put = /* @__PURE__ */ __name((component, path, body) => request("PUT", component, path, body), "put");
const patch = /* @__PURE__ */ __name((component, path, body) => request("PATCH", component, path, body), "patch");
const remove = /* @__PURE__ */ __name((component, path) => request("DELETE", component, path), "remove");
export {
  ApiError,
  REQUEST_TIMEOUT,
  STATUS_NO_RESPONSE,
  forgetPageEtag,
  get,
  getAll,
  patch,
  post,
  put,
  remove,
  request
};
//# sourceMappingURL=api.dev.js.map
