import { FhevmRelayerSDKType, FhevmWindowType } from "./fhevmTypes";
import { SDK_CDN_URL } from "./constants";

type TraceType = (message?: unknown, ...optionalParams: unknown[]) => void;

export class RelayerSDKLoader {
  private _trace?: TraceType;

  constructor(options: { trace?: TraceType }) {
    this._trace = options.trace;
  }

  public load(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined") {
        reject(new Error("RelayerSDKLoader: can only be used in the browser."));
        return;
      }

      if ("relayerSDK" in window) {
        if (!isFhevmRelayerSDKType(window.relayerSDK, this._trace)) {
          reject(new Error("RelayerSDKLoader: Unable to load FHEVM Relayer SDK"));
          return;
        }
        resolve();
        return;
      }

      const existingScript = document.querySelector(`script[src="${SDK_CDN_URL}"]`);
      if (existingScript) {
        if (!isFhevmWindowType(window, this._trace)) {
          reject(new Error("RelayerSDKLoader: window.relayerSDK object is invalid."));
          return;
        }
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = SDK_CDN_URL;
      script.type = "text/javascript";
      script.async = true;

      script.onload = () => {
        if (!isFhevmWindowType(window, this._trace)) {
          reject(new Error(`RelayerSDKLoader: Relayer SDK script loaded from ${SDK_CDN_URL}, but window.relayerSDK is invalid.`));
          return;
        }
        resolve();
      };

      script.onerror = () => {
        reject(new Error(`RelayerSDKLoader: Failed to load Relayer SDK from ${SDK_CDN_URL}`));
      };

      document.head.appendChild(script);
    });
  }
}

function isFhevmRelayerSDKType(o: unknown, trace?: TraceType): o is FhevmRelayerSDKType {
  if (typeof o === "undefined") {
    trace?.("relayerSDK is undefined");
    return false;
  }
  if (o === null) {
    trace?.("relayerSDK is null");
    return false;
  }
  if (typeof o !== "object") {
    trace?.("relayerSDK is not an object");
    return false;
  }
  if (!objHasProperty(o, "initSDK", "function", trace)) return false;
  if (!objHasProperty(o, "createInstance", "function", trace)) return false;
  if (!objHasProperty(o, "SepoliaConfig", "object", trace)) return false;
  if ("__initialized__" in o) {
    if ((o as FhevmRelayerSDKType).__initialized__ !== true && (o as FhevmRelayerSDKType).__initialized__ !== false) {
      trace?.("relayerSDK.__initialized__ is invalid");
      return false;
    }
  }
  return true;
}

export function isFhevmWindowType(win: unknown, trace?: TraceType): win is FhevmWindowType {
  if (typeof win !== "object" || win === null) {
    trace?.("window is invalid");
    return false;
  }
  if (!("relayerSDK" in (win as Record<string, unknown>))) {
    trace?.("window.relayerSDK missing");
    return false;
  }
  return isFhevmRelayerSDKType((win as FhevmWindowType).relayerSDK, trace);
}

function objHasProperty<T extends object, K extends PropertyKey, V extends string>(
  obj: T,
  propertyName: K,
  propertyType: V,
  trace?: TraceType
): obj is T & Record<K,
  V extends "string" ? string :
  V extends "number" ? number :
  V extends "object" ? object :
  V extends "boolean" ? boolean :
  V extends "function" ? (...args: any[]) => any : unknown
> {
  if (!obj || typeof obj !== "object") return false;
  if (!(propertyName in obj)) {
    trace?.(`missing ${String(propertyName)}`);
    return false;
  }
  const value = (obj as Record<K, unknown>)[propertyName];
  if (value === null || value === undefined) return false;
  if (typeof value !== propertyType) return false;
  return true;
}


