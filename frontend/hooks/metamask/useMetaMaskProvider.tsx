"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Eip1193Provider = {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
};

type MetaMaskContextType = {
  provider: Eip1193Provider | undefined;
  chainId: number | undefined;
  accounts: string[];
  isConnected: boolean;
  connect: () => Promise<void>;
};

const MetaMaskContext = createContext<MetaMaskContextType | undefined>(undefined);

export function MetaMaskProvider({ children }: { children: React.ReactNode }) {
  const [provider, setProvider] = useState<Eip1193Provider | undefined>(undefined);
  const [chainId, setChainId] = useState<number | undefined>(undefined);
  const [accounts, setAccounts] = useState<string[]>([]);

  useEffect(() => {
    const anyWindow = window as unknown as { ethereum?: any };
    const injected = anyWindow.ethereum;
    const eth: Eip1193Provider | undefined = injected?.providers?.find?.((p: any) => p?.isMetaMask) ?? injected;
    if (eth) {
      setProvider(eth);
      eth.request({ method: "eth_chainId" }).then((cid) => {
        if (typeof cid === "string") setChainId(parseInt(cid, 16));
      }).catch(() => void 0);
      eth.request({ method: "eth_accounts" }).then((accs) => {
        if (Array.isArray(accs)) setAccounts(accs as string[]);
      }).catch(() => void 0);
      const onChainChanged = (...args: unknown[]) => {
        const cid = args[0];
        if (typeof cid === "string") setChainId(parseInt(cid, 16));
      };
      const onAccountsChanged = (...args: unknown[]) => {
        const accs = args[0];
        if (Array.isArray(accs)) setAccounts(accs as string[]);
      };
      eth.on?.("chainChanged", onChainChanged);
      eth.on?.("accountsChanged", onAccountsChanged);
      return () => {
        eth.removeListener?.("chainChanged", onChainChanged);
        eth.removeListener?.("accountsChanged", onAccountsChanged);
      };
    }
  }, []);

  const connect = useCallback(async () => {
    if (!provider) throw new Error("MetaMask not available");
    const accs = (await provider.request({ method: "eth_requestAccounts" })) as string[];
    setAccounts(accs);
    const cid = (await provider.request({ method: "eth_chainId" })) as string;
    setChainId(parseInt(cid, 16));
  }, [provider]);

  const value = useMemo(
    () => ({ provider, chainId, accounts, isConnected: accounts.length > 0, connect }),
    [provider, chainId, accounts, connect]
  );

  return <MetaMaskContext.Provider value={value}>{children}</MetaMaskContext.Provider>;
}

export function useMetaMaskProvider() {
  const ctx = useContext(MetaMaskContext);
  if (!ctx) throw new Error("useMetaMaskProvider must be used within MetaMaskProvider");
  return ctx;
}


