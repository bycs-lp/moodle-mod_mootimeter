var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * React hooks shared between mod_mootimeter and the mootimetertool subplugins.
 *
 * @module     mod_mootimeter/lib/hooks
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { getStrings } from "@moodle/lms/core/stringUtils";
import { ApiError, get, STATUS_NO_RESPONSE } from "./api";
import { displayError, errorMessage } from "./moodle";
const stringcache = /* @__PURE__ */ new Map();
function useStrings(component, keys) {
  const cached = /* @__PURE__ */ __name(() => Object.fromEntries(keys.flatMap((key) => {
    const value = stringcache.get(`${component}/${key}`);
    return value === void 0 ? [] : [[key, value]];
  })), "cached");
  const [strings, setStrings] = useState(cached);
  const keylist = keys.join(",");
  useEffect(() => {
    let active = true;
    if (keys.every((key) => stringcache.has(`${component}/${key}`))) {
      setStrings(cached());
      return void 0;
    }
    preloadStrings(component, keys).then(() => active && setStrings(cached())).catch(displayError);
    return () => {
      active = false;
    };
  }, [component, keylist]);
  return new Proxy(strings, { get: /* @__PURE__ */ __name((target, key) => target[key] ?? "", "get") });
}
__name(useStrings, "useStrings");
async function preloadStrings(component, keys) {
  const missing = keys.filter((key) => !stringcache.has(`${component}/${key}`));
  if (!missing.length) {
    return;
  }
  const values = await getStrings(missing.map((key) => ({ key, component })));
  missing.forEach((key, index) => stringcache.set(`${component}/${key}`, values[index]));
}
__name(preloadStrings, "preloadStrings");
const inflight = /* @__PURE__ */ new Map();
function getShared(component, path, version) {
  const key = `${component}${path}#${version}`;
  let promise = inflight.get(key);
  if (!promise) {
    promise = get(component, path).finally(() => inflight.delete(key));
    inflight.set(key, promise);
  }
  return promise;
}
__name(getShared, "getShared");
function useResource(component, path, deps) {
  const [data, setData] = useState(null);
  const version = JSON.stringify(deps);
  useEffect(() => {
    let active = true;
    getShared(component, path, version).then((resource) => active && setData(resource)).catch((error) => {
      if (active && !(error instanceof ApiError && error.code === "pagelocked")) {
        displayError(error);
      }
    });
    return () => {
      active = false;
    };
  }, [component, path, version]);
  return data;
}
__name(useResource, "useResource");
function useCollection(component, path, deps) {
  const [page, setPage] = useState(1);
  const separator = path.includes("?") ? "&" : "?";
  const collection = useResource(component, `${path}${separator}page=${page}`, deps);
  if (!collection) {
    return null;
  }
  const { pageSize, totalItems } = collection.pagination;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (page > totalPages) {
    setPage(totalPages);
  }
  return { items: collection.items, page, pageSize, totalPages, setPage };
}
__name(useCollection, "useCollection");
const MAX_EXPIRY_ATTEMPTS = 5;
function useCountdown(closesAt, offset, open, onExpired) {
  const end = closesAt === null ? null : Date.parse(closesAt);
  const remainingAt = /* @__PURE__ */ __name(() => end === null ? null : Math.max(0, Math.ceil((end - Date.now() - offset) / 1e3)), "remainingAt");
  const [remaining, setRemaining] = useState(remainingAt);
  const expired = useRef(onExpired);
  expired.current = onExpired;
  const stillOpen = useRef(open);
  stillOpen.current = open;
  useEffect(() => {
    setRemaining(remainingAt());
    if (end === null) {
      return void 0;
    }
    let attempts = 0;
    let nextAttempt = 0;
    const timer = window.setInterval(() => {
      const value = remainingAt();
      setRemaining(value);
      if (value !== 0) {
        return;
      }
      if (attempts > 0 && (!stillOpen.current || attempts >= MAX_EXPIRY_ATTEMPTS)) {
        window.clearInterval(timer);
      } else if (Date.now() >= nextAttempt) {
        attempts++;
        nextAttempt = Date.now() + 1e3;
        expired.current();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [end, offset]);
  return remaining;
}
__name(useCountdown, "useCountdown");
function useFocusFallback(shown) {
  const target = useRef(null);
  const before = useRef(shown);
  useEffect(() => {
    if (before.current && !shown && document.activeElement === document.body) {
      target.current?.focus({ preventScroll: true });
    }
    before.current = shown;
  }, [shown]);
  return target;
}
__name(useFocusFallback, "useFocusFallback");
function useSubmission(submissionOpen, closesAt) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const sending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => setProblem(""), [submissionOpen, closesAt]);
  const run = /* @__PURE__ */ __name(async (send) => {
    if (sending.current) {
      return false;
    }
    sending.current = true;
    setBusy(true);
    setProblem("");
    try {
      await send();
      return true;
    } catch (error) {
      if (!mounted.current) {
        return false;
      }
      if (error instanceof ApiError && [STATUS_NO_RESPONSE, 409, 412, 422].includes(error.status)) {
        setProblem(errorMessage(error));
      } else {
        displayError(error);
      }
      return false;
    } finally {
      sending.current = false;
      if (mounted.current) {
        setBusy(false);
      }
    }
  }, "run");
  return { busy, problem, setProblem, run };
}
__name(useSubmission, "useSubmission");
export {
  getShared,
  preloadStrings,
  useCollection,
  useCountdown,
  useFocusFallback,
  useResource,
  useStrings,
  useSubmission
};
//# sourceMappingURL=hooks.dev.js.map
