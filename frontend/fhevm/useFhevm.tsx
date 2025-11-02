"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFhevmInstance, FhevmAbortError } from "./internal/fhevm";
import type { FhevmInstance } from "./fhevmTypes";
import type { Eip1193Provider } from "../hooks/metamask/useMetaMaskProvider";

export type FhevmGoState = "idle" | "loading" | "ready" | "error";

export function useFhevm(parameters: {
  provider: string | Eip1193Provider | undefined;
  chainId: number | undefined;
  enabled?: boolean;
  initialMockChains?: Readonly<Record<number, string>>;
}): {
  instance: FhevmInstance | undefined;
  refresh: () => void;
  error: Error | undefined;
  status: FhevmGoState;
} {
  const { provider, chainId, enabled = true, initialMockChains } = parameters;
  const [instance, _setInstance] = useState<FhevmInstance | undefined>(undefined);
  const [status, _setStatus] = useState<FhevmGoState>("idle");
  const [error, _setError] = useState<Error | undefined>(undefined);

  const _abortControllerRef = useRef<AbortController | null>(null);
  const _providerRef = useRef<string | Eip1193Provider | undefined>(provider);
  const _chainIdRef = useRef<number | undefined>(chainId);
  const _providerChangedRef = useRef<number>(0);

  const refresh = useCallback(() => {
    if (_abortControllerRef.current) {
      _abortControllerRef.current.abort();
      _abortControllerRef.current = null;
    }
    _providerRef.current = provider;
    _chainIdRef.current = chainId;
    _setInstance(undefined);
    _setError(undefined);
    _setStatus("idle");
    if (provider !== undefined) {
      _providerChangedRef.current++;
    }
  }, [provider, chainId]);

  const isRunning = enabled && provider !== undefined && chainId !== undefined;

  useEffect(() => {
    if (!isRunning) return;
    // sync the latest props into refs before starting
    _providerRef.current = provider;
    _chainIdRef.current = chainId;
    const abort = new AbortController();
    _abortControllerRef.current = abort;
    const run = async () => {
      try {
        _setStatus("loading");
        _setError(undefined);
        const newInstance = await createFhevmInstance({
          signal: abort.signal,
          provider: _providerRef.current!,
          mockChains: initialMockChains as Record<number, string> | undefined,
          onStatusChange: () => void 0,
        });
        if (abort.signal.aborted) return;
        _setInstance(newInstance);
        _setStatus("ready");
      } catch (e) {
        if (abort.signal.aborted || e instanceof FhevmAbortError) return;
        _setInstance(undefined);
        _setError(e as Error);
        _setStatus("error");
      }
    };
    run();
    return () => {
      abort.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, provider, chainId, _providerChangedRef.current]);

  return { instance, refresh, error, status };
}


