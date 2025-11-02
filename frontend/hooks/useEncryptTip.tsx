"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { ethers, JsonRpcProvider } from "ethers";
import type { FhevmInstance } from "../fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "../fhevm/FhevmDecryptionSignature";
import type { GenericStringStorage } from "../fhevm/GenericStringStorage";
import EncryptedTipABI from "../abi/EncryptedTipABI";
import EncryptedTipAddresses from "../abi/EncryptedTipAddresses";

type FHEContractInfo = {
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
  abi: any[];
};

export function useEncryptTip(parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: any;
  chainId: number | undefined;
  ethersSigner: ethers.Signer | undefined;
  ethersReadonlyProvider: JsonRpcProvider | undefined;
  sameChain: React.MutableRefObject<(c?: number) => boolean>;
  sameSigner: React.MutableRefObject<(s?: ethers.Signer) => boolean>;
}) {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [message, setMessage] = useState<string>("");
  const [creatorAddress, setCreatorAddress] = useState<string>("");
  const [tipAmount, setTipAmount] = useState<string>("");
  const [totalHandle, setTotalHandle] = useState<string | undefined>(undefined);
  const [clearTotal, setClearTotal] = useState<bigint | undefined>(undefined);

  const isRefreshingRef = useRef<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const isDecryptingRef = useRef<boolean>(false);

  const contractInfo: FHEContractInfo = useMemo(() => {
    if (!chainId) return { abi: EncryptedTipABI.abi } as FHEContractInfo;
    const entry = (EncryptedTipAddresses as Record<string, { address?: string; chainId?: number; chainName?: string } | undefined>)[String(chainId)];
    if (!entry) return { abi: EncryptedTipABI.abi, chainId } as FHEContractInfo;
    if (!entry.address) return { abi: EncryptedTipABI.abi, chainId } as FHEContractInfo;
    return { address: entry.address as `0x${string}`, chainId: entry.chainId, chainName: entry.chainName, abi: EncryptedTipABI.abi };
  }, [chainId]);

  const UINT64_MAX = (1n << 64n) - 1n;
  const tipAmountWei = (() => {
    try {
      const v = ethers.parseEther(tipAmount && tipAmount.trim() !== "" ? tipAmount : "0");
      return v < 0 ? 0n : v;
    } catch {
      return 0n;
    }
  })();
  const canSubmit = Boolean(instance && ethersSigner && contractInfo.address && creatorAddress && tipAmountWei > 0n);
  const canRefresh = Boolean(contractInfo.address && (ethersReadonlyProvider || ethersSigner) && creatorAddress);
  const canDecrypt = Boolean(instance && contractInfo.address && totalHandle && ethersSigner);

  const submitTip = useCallback(async () => {
    if (isSubmittingRef.current) return;
    if (!instance || !ethersSigner || !contractInfo.address) return;
    if (!creatorAddress || !ethers.isAddress(creatorAddress)) {
      setMessage("❌ Please enter a valid creator address");
      return;
    }
    try {
      isSubmittingRef.current = true;
      setMessage("🔐 Encrypting your tip amount securely...");

      if (tipAmountWei === 0n) {
        setMessage("❌ Please enter a valid tip amount greater than 0");
        return;
      }
      if (tipAmountWei > UINT64_MAX) {
        setMessage("❌ Tip amount is too large! Maximum allowed is approximately 18.4467 ETH");
        return;
      }

      const input = instance.createEncryptedInput(contractInfo.address, await ethersSigner.getAddress());
      input.add64(tipAmountWei);
      const enc = await input.encrypt();

      const contract = new ethers.Contract(contractInfo.address, contractInfo.abi, ethersSigner);
      setMessage("📤 Sending your encrypted tip to the blockchain...");
      const tx = await contract.submitTip(
        enc.handles[0],
        enc.inputProof,
        creatorAddress,
        { value: tipAmountWei }
      );
      const receipt = await tx.wait();
      if (receipt?.status === 1) {
        setMessage("✅ Success! Your tip has been sent securely");
      } else {
        setMessage("⚠️ Transaction completed but status is uncertain");
      }
    } catch (e: any) {
      setMessage(`❌ Failed to submit tip: ${e?.message ?? e}`);
    } finally {
      isSubmittingRef.current = false;
    }
  }, [instance, ethersSigner, contractInfo.address, contractInfo.abi, creatorAddress, tipAmount]);

  const refreshCreatorTotal = useCallback(async () => {
    if (isRefreshingRef.current) return;
    if (!contractInfo.address) {
      setTotalHandle(undefined);
      setMessage("❌ Contract address is not available for the current chain");
      return;
    }
    if (!ethersReadonlyProvider && !ethersSigner) {
      setMessage("❌ No blockchain provider available to read data");
      return;
    }
    if (!creatorAddress || !ethers.isAddress(creatorAddress)) {
      setMessage("❌ Please enter a valid creator address");
      return;
    }
    try {
      isRefreshingRef.current = true;
      setMessage("🔄 Fetching encrypted total from blockchain...");
      const readHandler = (ethersReadonlyProvider ?? ethersSigner)!;
      const contract = new ethers.Contract(contractInfo.address, contractInfo.abi, readHandler);
      const value = await contract.getCreatorTotal(creatorAddress);
      setTotalHandle(value as string);
      setMessage("✅ Encrypted total retrieved successfully!");
    } catch (e: any) {
      setMessage(`❌ Failed to fetch total: ${e?.message ?? e}`);
    } finally {
      isRefreshingRef.current = false;
    }
  }, [contractInfo.address, contractInfo.abi, ethersReadonlyProvider, ethersSigner, creatorAddress]);

  const decryptCreatorTotal = useCallback(async () => {
    if (isDecryptingRef.current) return;
    if (!instance) {
      setMessage("❌ FHEVM instance is not ready yet. Please wait...");
      return;
    }
    if (!ethersSigner) {
      setMessage("❌ Please connect your wallet first");
      return;
    }
    if (!contractInfo.address) {
      setMessage("❌ Contract address is not available for the current chain");
      return;
    }
    if (!totalHandle) {
      setMessage("⚠️ No encrypted data to decrypt. Please click 'Fetch Total' first");
      return;
    }
    try {
      isDecryptingRef.current = true;
      setMessage("🔑 Preparing decryption signature...");
      const sig = await FhevmDecryptionSignature.loadOrSign(
        instance,
        [contractInfo.address],
        ethersSigner,
        fhevmDecryptionSignatureStorage
      );
      if (!sig) {
        setMessage("❌ Unable to generate decryption signature");
        return;
      }
      setMessage("🔓 Decrypting your data securely...");
      const res = await instance.userDecrypt(
        [{ handle: totalHandle, contractAddress: contractInfo.address }],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );
      const clear = res[totalHandle as keyof typeof res] as bigint;
      setClearTotal(clear);
      setMessage("✅ Decryption completed successfully!");
    } catch (e: any) {
      setMessage(`❌ Decryption failed: ${e?.message ?? e}`);
    } finally {
      isDecryptingRef.current = false;
    }
  }, [instance, ethersSigner, contractInfo.address, totalHandle, fhevmDecryptionSignatureStorage]);

  return {
    message,
    creatorAddress,
    setCreatorAddress,
    tipAmount,
    setTipAmount,
    totalHandle,
    clearTotal,
    canSubmit,
    canRefresh,
    canDecrypt,
    submitTip,
    refreshCreatorTotal,
    decryptCreatorTotal,
  } as const;
}


