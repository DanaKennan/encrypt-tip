"use client";
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BrowserProvider, JsonRpcProvider, ethers } from "ethers";
import { useMetaMaskProvider, type Eip1193Provider } from "./useMetaMaskProvider";

type Ctx = {
  provider: Eip1193Provider | undefined;
  chainId: number | undefined;
  accounts: string[];
  isConnected: boolean;
  connect: () => Promise<void>;
  ethersSigner: ethers.Signer | undefined;
  ethersReadonlyProvider: JsonRpcProvider | undefined;
  sameChain: React.MutableRefObject<(c?: number) => boolean>;
  sameSigner: React.MutableRefObject<(s?: ethers.Signer) => boolean>;
};

const C = createContext<Ctx | undefined>(undefined);

export function MetaMaskEthersSignerProvider({
  children,
  initialMockChains,
}: {
  children: React.ReactNode;
  initialMockChains?: Readonly<Record<number, string>>;
}) {
  const mm = useMetaMaskProvider();
  const [ethersSigner, setSigner] = useState<ethers.Signer | undefined>(undefined);
  const [readonly, setReadonly] = useState<JsonRpcProvider | undefined>(undefined);
  const sameChain = useRef<(c?: number) => boolean>(() => true);
  const sameSigner = useRef<(s?: ethers.Signer) => boolean>(() => true);

  useEffect(() => {
    let disposed = false;
    async function init() {
      if (!mm.provider) {
        setSigner(undefined);
        setReadonly(undefined);
        return;
      }
      try {
        const browser = new BrowserProvider(mm.provider as never);
        const signer = await (async () => {
          try {
            if (mm.accounts && mm.accounts.length > 0) {
              return await browser.getSigner(mm.accounts[0]);
            }
            return await browser.getSigner();
          } catch {
            return undefined;
          }
        })();
        if (disposed) return;
        setSigner(signer);
        // prefer provided RPC when in mock chains map
        const rpcUrl = (mm.chainId && initialMockChains?.[mm.chainId]) || undefined;
        setReadonly(rpcUrl ? new JsonRpcProvider(rpcUrl) : undefined);
        const currentSigner = signer;
        const currentChainId = mm.chainId;
        sameChain.current = (c?: number) => c === currentChainId;
        sameSigner.current = (s?: ethers.Signer) => s === currentSigner;
      } catch {
        setSigner(undefined);
        setReadonly(undefined);
      }
    }
    init();
    return () => {
      disposed = true;
    };
  }, [mm.provider, mm.chainId, mm.accounts, initialMockChains]);

  const value = useMemo<Ctx>(() => ({
    provider: mm.provider,
    chainId: mm.chainId,
    accounts: mm.accounts,
    isConnected: mm.isConnected,
    connect: mm.connect,
    ethersSigner,
    ethersReadonlyProvider: readonly,
    sameChain,
    sameSigner,
  }), [mm.provider, mm.chainId, mm.accounts, mm.isConnected, mm.connect, ethersSigner, readonly]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useMetaMaskEthersSigner() {
  const ctx = useContext(C);
  if (!ctx) throw new Error("useMetaMaskEthersSigner must be used within MetaMaskEthersSignerProvider");
  return ctx;
}


