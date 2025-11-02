"use client";
import React, { createContext, useContext, useMemo, useState } from "react";
import type { GenericStringStorage } from "../fhevm/GenericStringStorage";
import { GenericStringInMemoryStorage } from "../fhevm/GenericStringStorage";

type State = { storage: GenericStringStorage };
const Ctx = createContext<State | undefined>(undefined);

export function InMemoryStorageProvider({ children }: { children: React.ReactNode }) {
  const [storage] = useState<GenericStringStorage>(new GenericStringInMemoryStorage());
  const value = useMemo(() => ({ storage }), [storage]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInMemoryStorage() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useInMemoryStorage must be used within InMemoryStorageProvider");
  return ctx;
}


