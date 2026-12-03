var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// node_modules/cookie/dist/index.js
var require_dist = __commonJS({
  "node_modules/cookie/dist/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.parseCookie = parseCookie2;
    exports.parse = parseCookie2;
    exports.stringifyCookie = stringifyCookie;
    exports.stringifySetCookie = stringifySetCookie;
    exports.serialize = stringifySetCookie;
    exports.parseSetCookie = parseSetCookie;
    exports.stringifySetCookie = stringifySetCookie;
    exports.serialize = stringifySetCookie;
    var cookieNameRegExp = /^[\u0021-\u003A\u003C\u003E-\u007E]+$/;
    var cookieValueRegExp = /^[\u0021-\u003A\u003C-\u007E]*$/;
    var domainValueRegExp = /^([.]?[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)([.][a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;
    var pathValueRegExp = /^[\u0020-\u003A\u003D-\u007E]*$/;
    var maxAgeRegExp = /^-?\d+$/;
    var __toString = Object.prototype.toString;
    var NullObject = /* @__PURE__ */ (() => {
      const C = function() {
      };
      C.prototype = /* @__PURE__ */ Object.create(null);
      return C;
    })();
    function parseCookie2(str, options) {
      const obj = new NullObject();
      const len = str.length;
      if (len < 2)
        return obj;
      const dec = options?.decode || decode;
      let index = 0;
      do {
        const eqIdx = eqIndex(str, index, len);
        if (eqIdx === -1)
          break;
        const endIdx = endIndex(str, index, len);
        if (eqIdx > endIdx) {
          index = str.lastIndexOf(";", eqIdx - 1) + 1;
          continue;
        }
        const key = valueSlice(str, index, eqIdx);
        if (obj[key] === void 0) {
          obj[key] = dec(valueSlice(str, eqIdx + 1, endIdx));
        }
        index = endIdx + 1;
      } while (index < len);
      return obj;
    }
    function stringifyCookie(cookie, options) {
      const enc = options?.encode || encodeURIComponent;
      const cookieStrings = [];
      for (const name of Object.keys(cookie)) {
        const val = cookie[name];
        if (val === void 0)
          continue;
        if (!cookieNameRegExp.test(name)) {
          throw new TypeError(`cookie name is invalid: ${name}`);
        }
        const value = enc(val);
        if (!cookieValueRegExp.test(value)) {
          throw new TypeError(`cookie val is invalid: ${val}`);
        }
        cookieStrings.push(`${name}=${value}`);
      }
      return cookieStrings.join("; ");
    }
    function stringifySetCookie(_name, _val, _opts) {
      const cookie = typeof _name === "object" ? _name : { ..._opts, name: _name, value: String(_val) };
      const options = typeof _val === "object" ? _val : _opts;
      const enc = options?.encode || encodeURIComponent;
      if (!cookieNameRegExp.test(cookie.name)) {
        throw new TypeError(`argument name is invalid: ${cookie.name}`);
      }
      const value = cookie.value ? enc(cookie.value) : "";
      if (!cookieValueRegExp.test(value)) {
        throw new TypeError(`argument val is invalid: ${cookie.value}`);
      }
      let str = cookie.name + "=" + value;
      if (cookie.maxAge !== void 0) {
        if (!Number.isInteger(cookie.maxAge)) {
          throw new TypeError(`option maxAge is invalid: ${cookie.maxAge}`);
        }
        str += "; Max-Age=" + cookie.maxAge;
      }
      if (cookie.domain) {
        if (!domainValueRegExp.test(cookie.domain)) {
          throw new TypeError(`option domain is invalid: ${cookie.domain}`);
        }
        str += "; Domain=" + cookie.domain;
      }
      if (cookie.path) {
        if (!pathValueRegExp.test(cookie.path)) {
          throw new TypeError(`option path is invalid: ${cookie.path}`);
        }
        str += "; Path=" + cookie.path;
      }
      if (cookie.expires) {
        if (!isDate(cookie.expires) || !Number.isFinite(cookie.expires.valueOf())) {
          throw new TypeError(`option expires is invalid: ${cookie.expires}`);
        }
        str += "; Expires=" + cookie.expires.toUTCString();
      }
      if (cookie.httpOnly) {
        str += "; HttpOnly";
      }
      if (cookie.secure) {
        str += "; Secure";
      }
      if (cookie.partitioned) {
        str += "; Partitioned";
      }
      if (cookie.priority) {
        const priority = typeof cookie.priority === "string" ? cookie.priority.toLowerCase() : void 0;
        switch (priority) {
          case "low":
            str += "; Priority=Low";
            break;
          case "medium":
            str += "; Priority=Medium";
            break;
          case "high":
            str += "; Priority=High";
            break;
          default:
            throw new TypeError(`option priority is invalid: ${cookie.priority}`);
        }
      }
      if (cookie.sameSite) {
        const sameSite = typeof cookie.sameSite === "string" ? cookie.sameSite.toLowerCase() : cookie.sameSite;
        switch (sameSite) {
          case true:
          case "strict":
            str += "; SameSite=Strict";
            break;
          case "lax":
            str += "; SameSite=Lax";
            break;
          case "none":
            str += "; SameSite=None";
            break;
          default:
            throw new TypeError(`option sameSite is invalid: ${cookie.sameSite}`);
        }
      }
      return str;
    }
    function parseSetCookie(str, options) {
      const dec = options?.decode || decode;
      const len = str.length;
      const endIdx = endIndex(str, 0, len);
      const eqIdx = eqIndex(str, 0, endIdx);
      const setCookie = eqIdx === -1 ? { name: "", value: dec(valueSlice(str, 0, endIdx)) } : {
        name: valueSlice(str, 0, eqIdx),
        value: dec(valueSlice(str, eqIdx + 1, endIdx))
      };
      let index = endIdx + 1;
      while (index < len) {
        const endIdx2 = endIndex(str, index, len);
        const eqIdx2 = eqIndex(str, index, endIdx2);
        const attr = eqIdx2 === -1 ? valueSlice(str, index, endIdx2) : valueSlice(str, index, eqIdx2);
        const val = eqIdx2 === -1 ? void 0 : valueSlice(str, eqIdx2 + 1, endIdx2);
        switch (attr.toLowerCase()) {
          case "httponly":
            setCookie.httpOnly = true;
            break;
          case "secure":
            setCookie.secure = true;
            break;
          case "partitioned":
            setCookie.partitioned = true;
            break;
          case "domain":
            setCookie.domain = val;
            break;
          case "path":
            setCookie.path = val;
            break;
          case "max-age":
            if (val && maxAgeRegExp.test(val))
              setCookie.maxAge = Number(val);
            break;
          case "expires":
            if (!val)
              break;
            const date = new Date(val);
            if (Number.isFinite(date.valueOf()))
              setCookie.expires = date;
            break;
          case "priority":
            if (!val)
              break;
            const priority = val.toLowerCase();
            if (priority === "low" || priority === "medium" || priority === "high") {
              setCookie.priority = priority;
            }
            break;
          case "samesite":
            if (!val)
              break;
            const sameSite = val.toLowerCase();
            if (sameSite === "lax" || sameSite === "strict" || sameSite === "none") {
              setCookie.sameSite = sameSite;
            }
            break;
        }
        index = endIdx2 + 1;
      }
      return setCookie;
    }
    function endIndex(str, min, len) {
      const index = str.indexOf(";", min);
      return index === -1 ? len : index;
    }
    function eqIndex(str, min, max) {
      const index = str.indexOf("=", min);
      return index < max ? index : -1;
    }
    function valueSlice(str, min, max) {
      let start = min;
      let end = max;
      do {
        const code = str.charCodeAt(start);
        if (code !== 32 && code !== 9)
          break;
      } while (++start < end);
      while (end > start) {
        const code = str.charCodeAt(end - 1);
        if (code !== 32 && code !== 9)
          break;
        end--;
      }
      return str.slice(start, end);
    }
    function decode(str) {
      if (str.indexOf("%") === -1)
        return str;
      try {
        return decodeURIComponent(str);
      } catch (e) {
        return str;
      }
    }
    function isDate(val) {
      return __toString.call(val) === "[object Date]";
    }
  }
});

// src/server/open-next-edge-converter.mjs
var open_next_edge_converter_exports = {};
__export(open_next_edge_converter_exports, {
  default: () => open_next_edge_converter_default
});
var import_cookie, nullBodyStatuses, getQuery, parseSetCookieHeader, converter, open_next_edge_converter_default;
var init_open_next_edge_converter = __esm({
  "src/server/open-next-edge-converter.mjs"() {
    "use strict";
    import_cookie = __toESM(require_dist(), 1);
    nullBodyStatuses = /* @__PURE__ */ new Set([101, 103, 204, 205, 304]);
    getQuery = (searchParams) => {
      const query = {};
      for (const [key, value] of searchParams.entries()) {
        const current = query[key];
        query[key] = current === void 0 ? value : Array.isArray(current) ? [...current, value] : [current, value];
      }
      return query;
    };
    parseSetCookieHeader = (cookies) => {
      if (!cookies) return [];
      if (Array.isArray(cookies)) return cookies;
      return cookies.split(/(?<!Expires=\w+),/i).map((cookie) => cookie.trim());
    };
    converter = {
      name: "edge",
      convertFrom: async (event) => {
        const url = new URL(event.url);
        const headers = {};
        event.headers.forEach((value, key) => {
          headers[key] = value;
        });
        const shouldHaveBody = event.method !== "GET" && event.method !== "HEAD";
        const cookieHeader = event.headers.get("cookie");
        return {
          type: "core",
          method: event.method,
          rawPath: url.pathname,
          url: event.url,
          body: shouldHaveBody ? Buffer.from(await event.arrayBuffer()) : void 0,
          headers,
          remoteAddress: event.headers.get("x-forwarded-for") ?? "::1",
          query: getQuery(url.searchParams),
          cookies: cookieHeader ? (0, import_cookie.parse)(cookieHeader) : {}
        };
      },
      convertTo: async (result) => {
        if ("internalEvent" in result) {
          const request = new Request(result.internalEvent.url, {
            body: result.internalEvent.body,
            method: result.internalEvent.method,
            headers: {
              ...result.internalEvent.headers,
              "x-forwarded-host": result.internalEvent.headers.host
            }
          });
          if (globalThis.__dangerous_ON_edge_converter_returns_request === true) return request;
          const rawPath = result.internalEvent.rawPath;
          const isMatchPage = /^\/live\/(sp|lb)\/[^/]+$/.test(rawPath);
          const cache = (result.isISR || isMatchPage || rawPath.startsWith("/_next/image")) && process.env.DISABLE_CACHE !== "true" ? { cacheEverything: true } : {};
          return fetch(request, { cf: cache });
        }
        const headers = new Headers();
        for (const [key, value] of Object.entries(result.headers)) {
          if (key === "set-cookie" && typeof value === "string") {
            for (const cookie of parseSetCookieHeader(value)) headers.append(key, cookie);
            continue;
          }
          if (Array.isArray(value)) {
            for (const item of value) headers.append(key, item);
          } else {
            headers.set(key, value);
          }
        }
        return new Response(nullBodyStatuses.has(result.statusCode) ? null : result.body, {
          status: result.statusCode,
          headers
        });
      }
    };
    open_next_edge_converter_default = converter;
  }
});

// node_modules/@opennextjs/aws/dist/utils/error.js
function isOpenNextError(e) {
  try {
    return "__openNextInternal" in e;
  } catch {
    return false;
  }
}
var IgnorableError;
var init_error = __esm({
  "node_modules/@opennextjs/aws/dist/utils/error.js"() {
    IgnorableError = class extends Error {
      constructor(message) {
        super(message);
        __publicField(this, "__openNextInternal", true);
        __publicField(this, "canIgnore", true);
        __publicField(this, "logLevel", 0);
        this.name = "IgnorableError";
      }
    };
  }
});

// node_modules/@opennextjs/aws/dist/adapters/logger.js
function debug(...args) {
  if (globalThis.openNextDebug) {
    console.log(...args);
  }
}
function warn(...args) {
  console.warn(...args);
}
function error(...args) {
  if (args.some((arg) => isDownplayedErrorLog(arg))) {
    return debug(...args);
  }
  if (args.some((arg) => isOpenNextError(arg))) {
    const error2 = args.find((arg) => isOpenNextError(arg));
    if (error2.logLevel < getOpenNextErrorLogLevel()) {
      return;
    }
    if (error2.logLevel === 0) {
      return console.log(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    if (error2.logLevel === 1) {
      return warn(...args.map((arg) => isOpenNextError(arg) ? `${arg.name}: ${arg.message}` : arg));
    }
    return console.error(...args);
  }
  console.error(...args);
}
function getOpenNextErrorLogLevel() {
  const strLevel = process.env.OPEN_NEXT_ERROR_LOG_LEVEL ?? "1";
  switch (strLevel.toLowerCase()) {
    case "debug":
    case "0":
      return 0;
    case "error":
    case "2":
      return 2;
    default:
      return 1;
  }
}
var DOWNPLAYED_ERROR_LOGS, isDownplayedErrorLog;
var init_logger = __esm({
  "node_modules/@opennextjs/aws/dist/adapters/logger.js"() {
    init_error();
    DOWNPLAYED_ERROR_LOGS = [
      {
        clientName: "S3Client",
        commandName: "GetObjectCommand",
        errorName: "NoSuchKey"
      }
    ];
    isDownplayedErrorLog = (errorLog) => DOWNPLAYED_ERROR_LOGS.some((downplayedInput) => downplayedInput.clientName === errorLog?.clientName && downplayedInput.commandName === errorLog?.commandName && (downplayedInput.errorName === errorLog?.error?.name || downplayedInput.errorName === errorLog?.error?.Code));
  }
});

// node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js
function getCloudflareContext(options = { async: false }) {
  return options.async ? getCloudflareContextAsync() : getCloudflareContextSync();
}
function getCloudflareContextFromGlobalScope() {
  const global = globalThis;
  return global[cloudflareContextSymbol];
}
function inSSG() {
  const global = globalThis;
  return global.__NEXT_DATA__?.nextExport === true;
}
function getCloudflareContextSync() {
  const cloudflareContext = getCloudflareContextFromGlobalScope();
  if (cloudflareContext) {
    return cloudflareContext;
  }
  if (inSSG()) {
    throw new Error(`

ERROR: \`getCloudflareContext\` has been called in sync mode in either a static route or at the top level of a non-static one, both cases are not allowed but can be solved by either:
  - make sure that the call is not at the top level and that the route is not static
  - call \`getCloudflareContext({async: true})\` to use the \`async\` mode
  - avoid calling \`getCloudflareContext\` in the route
`);
  }
  throw new Error(initOpenNextCloudflareForDevErrorMsg);
}
async function getCloudflareContextAsync() {
  const cloudflareContext = getCloudflareContextFromGlobalScope();
  if (cloudflareContext) {
    return cloudflareContext;
  }
  const inNodejsRuntime = process.env.NEXT_RUNTIME === "nodejs";
  if (inNodejsRuntime || inSSG()) {
    const cloudflareContext2 = await getCloudflareContextFromWrangler();
    addCloudflareContextToNodejsGlobal(cloudflareContext2);
    return cloudflareContext2;
  }
  throw new Error(initOpenNextCloudflareForDevErrorMsg);
}
function addCloudflareContextToNodejsGlobal(cloudflareContext) {
  const global = globalThis;
  global[cloudflareContextSymbol] = cloudflareContext;
}
async function getCloudflareContextFromWrangler(options) {
  const { getPlatformProxy } = await import(
    /* webpackIgnore: true */
    `${"__wrangler".replaceAll("_", "")}`
  );
  const environment = options?.environment ?? process.env.NEXT_DEV_WRANGLER_ENV;
  const { env, cf, ctx } = await getPlatformProxy({
    ...options,
    // The `env` passed to the fetch handler does not contain variables from `.env*` files.
    // because we invoke wrangler with `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV`=`"false"`.
    // Initializing `envFiles` with an empty list is the equivalent for this API call.
    envFiles: [],
    environment
  });
  return {
    env,
    cf,
    ctx
  };
}
var cloudflareContextSymbol, initOpenNextCloudflareForDevErrorMsg;
var init_cloudflare_context = __esm({
  "node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js"() {
    cloudflareContextSymbol = /* @__PURE__ */ Symbol.for("__cloudflare-context__");
    initOpenNextCloudflareForDevErrorMsg = `

ERROR: \`getCloudflareContext\` has been called without having called \`initOpenNextCloudflareForDev\` from the Next.js config file.
You should update your Next.js config file as shown below:

   \`\`\`
   // next.config.mjs

   import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

   initOpenNextCloudflareForDev();

   const nextConfig = { ... };
   export default nextConfig;
   \`\`\`

`;
  }
});

// node_modules/@opennextjs/cloudflare/dist/api/overrides/internal.js
import { createHash } from "node:crypto";
function computeCacheKey(key, options) {
  const { cacheType = "cache", prefix = DEFAULT_PREFIX, buildId = FALLBACK_BUILD_ID } = options;
  const hash = createHash("sha256").update(key).digest("hex");
  return `${prefix}/${buildId}/${hash}.${cacheType}`.replace(/\/+/g, "/");
}
function isPurgeCacheEnabled() {
  const cdnInvalidation = globalThis.openNextConfig?.default?.override?.cdnInvalidation;
  return cdnInvalidation !== void 0 && cdnInvalidation !== "dummy";
}
var debugCache, FALLBACK_BUILD_ID, DEFAULT_PREFIX;
var init_internal = __esm({
  "node_modules/@opennextjs/cloudflare/dist/api/overrides/internal.js"() {
    init_logger();
    debugCache = (name, ...args) => {
      if (process.env.NEXT_PRIVATE_DEBUG_CACHE) {
        console.log(`[${name}] `, ...args);
      }
    };
    FALLBACK_BUILD_ID = "no-build-id";
    DEFAULT_PREFIX = "incremental-cache";
  }
});

// node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/r2-incremental-cache.js
var r2_incremental_cache_exports = {};
__export(r2_incremental_cache_exports, {
  BINDING_NAME: () => BINDING_NAME,
  NAME: () => NAME,
  PREFIX_ENV_NAME: () => PREFIX_ENV_NAME,
  default: () => r2_incremental_cache_default
});
var NAME, BINDING_NAME, PREFIX_ENV_NAME, R2IncrementalCache, r2_incremental_cache_default;
var init_r2_incremental_cache = __esm({
  "node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/r2-incremental-cache.js"() {
    init_logger();
    init_error();
    init_cloudflare_context();
    init_internal();
    NAME = "cf-r2-incremental-cache";
    BINDING_NAME = "NEXT_INC_CACHE_R2_BUCKET";
    PREFIX_ENV_NAME = "NEXT_INC_CACHE_R2_PREFIX";
    R2IncrementalCache = class {
      constructor() {
        __publicField(this, "name", NAME);
      }
      async get(key, cacheType) {
        const r2 = getCloudflareContext().env[BINDING_NAME];
        if (!r2)
          throw new IgnorableError("No R2 bucket");
        debugCache("R2IncrementalCache", `get ${key}`);
        try {
          const r2Object = await r2.get(this.getR2Key(key, cacheType));
          if (!r2Object)
            return null;
          return {
            value: await r2Object.json(),
            lastModified: r2Object.uploaded.getTime()
          };
        } catch (e) {
          error("Failed to get from cache", e);
          return null;
        }
      }
      async set(key, value, cacheType) {
        const r2 = getCloudflareContext().env[BINDING_NAME];
        if (!r2)
          throw new IgnorableError("No R2 bucket");
        debugCache("R2IncrementalCache", `set ${key}`);
        try {
          await r2.put(this.getR2Key(key, cacheType), JSON.stringify(value));
        } catch (e) {
          error("Failed to set to cache", e);
        }
      }
      async delete(key) {
        const r2 = getCloudflareContext().env[BINDING_NAME];
        if (!r2)
          throw new IgnorableError("No R2 bucket");
        debugCache("R2IncrementalCache", `delete ${key}`);
        try {
          await r2.delete(this.getR2Key(key));
        } catch (e) {
          error("Failed to delete from cache", e);
        }
      }
      getR2Key(key, cacheType) {
        return computeCacheKey(key, {
          prefix: getCloudflareContext().env[PREFIX_ENV_NAME],
          buildId: process.env.OPEN_NEXT_BUILD_ID,
          cacheType
        });
      }
    };
    r2_incremental_cache_default = new R2IncrementalCache();
  }
});

// node_modules/@opennextjs/aws/dist/utils/semver.js
function compareSemver(v1, operator, v2) {
  let versionDiff = 0;
  if (v1 === "latest") {
    versionDiff = 1;
  } else {
    if (/^[^\d]/.test(v1)) {
      v1 = v1.substring(1);
    }
    if (/^[^\d]/.test(v2)) {
      v2 = v2.substring(1);
    }
    const [major1, minor1 = 0, patch1 = 0] = v1.split(".").map(Number);
    const [major2, minor2 = 0, patch2 = 0] = v2.split(".").map(Number);
    if (Number.isNaN(major1) || Number.isNaN(major2)) {
      throw new Error("The major version is required.");
    }
    if (major1 !== major2) {
      versionDiff = major1 - major2;
    } else if (minor1 !== minor2) {
      versionDiff = minor1 - minor2;
    } else if (patch1 !== patch2) {
      versionDiff = patch1 - patch2;
    }
  }
  switch (operator) {
    case "=":
      return versionDiff === 0;
    case ">=":
      return versionDiff >= 0;
    case "<=":
      return versionDiff <= 0;
    case ">":
      return versionDiff > 0;
    case "<":
      return versionDiff < 0;
    default:
      throw new Error(`Unsupported operator: ${operator}`);
  }
}
var init_semver = __esm({
  "node_modules/@opennextjs/aws/dist/utils/semver.js"() {
  }
});

// node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/regional-cache.js
var regional_cache_exports = {};
__export(regional_cache_exports, {
  withRegionalCache: () => withRegionalCache
});
function withRegionalCache(cache, opts) {
  return new RegionalCache(cache, opts);
}
function getTagsFromCacheEntry(entry) {
  if ("tags" in entry.value && entry.value.tags) {
    return entry.value.tags;
  }
  if ("meta" in entry.value && entry.value.meta && "headers" in entry.value.meta && entry.value.meta.headers) {
    const rawTags = entry.value.meta.headers["x-next-cache-tags"];
    if (typeof rawTags === "string") {
      return rawTags.split(",");
    }
  }
  if ("value" in entry.value) {
    return entry.value.tags;
  }
}
var ONE_MINUTE_IN_SECONDS, THIRTY_MINUTES_IN_SECONDS, RegionalCache;
var init_regional_cache = __esm({
  "node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/regional-cache.js"() {
    init_logger();
    init_semver();
    init_cloudflare_context();
    init_internal();
    ONE_MINUTE_IN_SECONDS = 60;
    THIRTY_MINUTES_IN_SECONDS = ONE_MINUTE_IN_SECONDS * 30;
    RegionalCache = class {
      constructor(store, opts) {
        __publicField(this, "store");
        __publicField(this, "opts");
        __publicField(this, "name");
        __publicField(this, "localCache");
        var _a, _b, _c, _d;
        this.store = store;
        this.opts = opts;
        this.name = this.store.name;
        const { nextVersion } = globalThis;
        if (nextVersion) {
          if (compareSemver(nextVersion, "<", "16")) {
            (_a = this.opts).shouldLazilyUpdateOnCacheHit ?? (_a.shouldLazilyUpdateOnCacheHit = this.opts.mode === "long-lived" && !isPurgeCacheEnabled());
            (_b = this.opts).bypassTagCacheOnCacheHit ?? (_b.bypassTagCacheOnCacheHit = isPurgeCacheEnabled());
          } else {
            (_c = this.opts).bypassTagCacheOnCacheHit ?? (_c.bypassTagCacheOnCacheHit = false);
            if (this.opts.bypassTagCacheOnCacheHit) {
              debugCache("RegionalCache", `bypassTagCacheOnCacheHit is not recommended for Next 16+ as it is not compatible with SWR tags. Make sure to always use \`revalidateTag\` with \`{ expire: 0 }\` if you want to bypass the tag cache.`);
            }
            (_d = this.opts).shouldLazilyUpdateOnCacheHit ?? (_d.shouldLazilyUpdateOnCacheHit = !this.opts.bypassTagCacheOnCacheHit);
            if (this.opts.shouldLazilyUpdateOnCacheHit !== this.opts.bypassTagCacheOnCacheHit) {
              debugCache("RegionalCache", `\`shouldLazilyUpdateOnCacheHit\` and \`bypassTagCacheOnCacheHit\` are mutually exclusive for Next 16+.`);
            }
          }
        }
      }
      /**
       * Reads a cache entry from the Cache API, or from the store on a miss.
       *
       * Keys without a Cache API URL (see `getCacheUrlKey`) are only read from the store.
       *
       * @param key The cache key.
       * @param cacheType The type of the cache entry.
       * @returns The cache entry, or `null` when it does not exist or the read fails.
       */
      async get(key, cacheType) {
        try {
          const cache = await this.getCacheInstance();
          const urlKey = this.getCacheUrlKey(key, cacheType);
          const cachedResponse = urlKey === null ? void 0 : await cache.match(urlKey);
          if (cachedResponse) {
            debugCache("RegionalCache", `get ${key} -> cached response`);
            if (this.opts.shouldLazilyUpdateOnCacheHit) {
              getCloudflareContext().ctx.waitUntil(this.store.get(key, cacheType).then(async (rawEntry2) => {
                const { value: value2, lastModified: lastModified2 } = rawEntry2 ?? {};
                if (value2 && typeof lastModified2 === "number") {
                  await this.putToCache({ key, cacheType, entry: { value: value2, lastModified: lastModified2 } });
                }
              }));
            }
            const responseJson = await cachedResponse.json();
            return {
              ...responseJson,
              shouldBypassTagCache: this.opts.bypassTagCacheOnCacheHit
            };
          }
          const rawEntry = await this.store.get(key, cacheType);
          const { value, lastModified } = rawEntry ?? {};
          if (!value || typeof lastModified !== "number")
            return null;
          debugCache("RegionalCache", `get ${key} -> put to cache`);
          getCloudflareContext().ctx.waitUntil(this.putToCache({ key, cacheType, entry: { value, lastModified } }));
          return { value, lastModified };
        } catch (e) {
          error("Failed to get from regional cache", e);
          return null;
        }
      }
      async set(key, value, cacheType) {
        try {
          debugCache("RegionalCache", `set ${key}`);
          await this.store.set(key, value, cacheType);
          await this.putToCache({
            key,
            cacheType,
            entry: {
              value,
              // Note: `Date.now()` returns the time of the last IO rather than the actual time.
              //       See https://developers.cloudflare.com/workers/reference/security-model/
              lastModified: Date.now()
            }
          });
        } catch (e) {
          error(`Failed to set the regional cache`, e);
        }
      }
      /**
       * Deletes a cache entry from the store and from the Cache API.
       *
       * @param key The cache key.
       */
      async delete(key) {
        debugCache("RegionalCache", `delete ${key}`);
        try {
          await this.store.delete(key);
          const urlKey = this.getCacheUrlKey(key);
          if (urlKey !== null) {
            const cache = await this.getCacheInstance();
            await cache.delete(urlKey);
          }
        } catch (e) {
          error("Failed to delete from regional cache", e);
        }
      }
      async getCacheInstance() {
        if (this.localCache)
          return this.localCache;
        this.localCache = await caches.open("incremental-cache");
        return this.localCache;
      }
      /**
       * Returns the Cache API URL of the entry for `key`.
       *
       * The key is opaque and may contain characters that are meaningful in a URL (`%`, `\`, `?`, `#`, ...).
       * Each segment is encoded so that the URL parser can not resolve the key to the URL of a different entry
       * (i.e. `x/%2e%2e/admin` or `x\..\admin` to `admin`).
       *
       * @param key The cache key.
       * @param cacheType The type of the cache entry.
       * @returns The Cache API URL, or `null` when the key contains a `.` or `..` segment that the URL parser would resolve.
       */
      getCacheUrlKey(key, cacheType) {
        const buildId = process.env.OPEN_NEXT_BUILD_ID ?? FALLBACK_BUILD_ID;
        const segments = `/${buildId}/${key}.${cacheType ?? "cache"}`.replace(/\/+/g, "/").split("/");
        if (segments.some((segment) => segment === "." || segment === "..")) {
          return null;
        }
        return `http://cache.local${segments.map(encodeURIComponent).join("/")}`;
      }
      /**
       * Stores an entry in the Cache API.
       *
       * Nothing is stored when the key has no Cache API URL (see `getCacheUrlKey`).
       *
       * @param input The key, type and entry to store.
       */
      async putToCache({ key, cacheType, entry }) {
        const urlKey = this.getCacheUrlKey(key, cacheType);
        if (urlKey === null) {
          debugCache("RegionalCache", `invalid key ${key}`);
          return;
        }
        const cache = await this.getCacheInstance();
        const age = this.opts.mode === "short-lived" ? ONE_MINUTE_IN_SECONDS : entry.value.revalidate || this.opts.defaultLongLivedTtlSec || THIRTY_MINUTES_IN_SECONDS;
        const tags = getTagsFromCacheEntry(entry) ?? [key];
        await cache.put(urlKey, new Response(JSON.stringify(entry), {
          headers: new Headers({
            "cache-control": `max-age=${age}`,
            ...tags.length > 0 ? {
              "cache-tag": tags.join(",")
            } : {}
          })
        }));
      }
    };
  }
});

// node_modules/@opennextjs/cloudflare/dist/api/overrides/queue/do-queue.js
var do_queue_exports = {};
__export(do_queue_exports, {
  default: () => do_queue_default
});
var do_queue_default;
var init_do_queue = __esm({
  "node_modules/@opennextjs/cloudflare/dist/api/overrides/queue/do-queue.js"() {
    init_error();
    init_cloudflare_context();
    do_queue_default = {
      name: "durable-queue",
      send: async (msg) => {
        const durableObject = getCloudflareContext().env.NEXT_CACHE_DO_QUEUE;
        if (!durableObject)
          throw new IgnorableError("No durable object binding for cache revalidation");
        const id = durableObject.idFromName(msg.MessageGroupId);
        const stub = durableObject.get(id);
        await stub.revalidate({
          ...msg
        });
      }
    };
  }
});

// open-next.config.ts
var edgeConverter = () => Promise.resolve().then(() => (init_open_next_edge_converter(), open_next_edge_converter_exports)).then((module) => module.default);
var incrementalCache = async () => {
  const [{ default: r2IncrementalCache }, { withRegionalCache: withRegionalCache2 }] = await Promise.all([
    Promise.resolve().then(() => (init_r2_incremental_cache(), r2_incremental_cache_exports)),
    Promise.resolve().then(() => (init_regional_cache(), regional_cache_exports))
  ]);
  return withRegionalCache2(r2IncrementalCache, { mode: "long-lived" });
};
var revalidationQueue = () => Promise.resolve().then(() => (init_do_queue(), do_queue_exports)).then((module) => module.default);
var incrementalCacheOverride = process.env.ENABLE_R2_CACHE === "true" ? incrementalCache : "dummy";
var config = {
  // Cache les pages ISR et les résultats `unstable_cache` dans R2, avec le
  // cache régional Workers pour accélérer les lectures répétées à chaque POP.
  dangerous: { enableCacheInterception: true },
  // OpenNext's Cloudflare validator only accepts the built-in converter name.
  // This custom converter fixes the cookie CJS interop exception in the Worker.
  cloudflare: { dangerousDisableConfigValidation: true },
  default: {
    override: {
      wrapper: "cloudflare-node",
      converter: edgeConverter,
      proxyExternalRequest: "fetch",
      incrementalCache: incrementalCacheOverride,
      tagCache: "dummy",
      queue: revalidationQueue
    }
  },
  edgeExternals: ["node:crypto"],
  middleware: {
    external: true,
    override: {
      wrapper: "cloudflare-edge",
      converter: edgeConverter,
      proxyExternalRequest: "fetch",
      incrementalCache: "dummy",
      tagCache: "dummy",
      queue: "dummy"
    }
  }
};
var open_next_config_default = config;
export {
  open_next_config_default as default
};
