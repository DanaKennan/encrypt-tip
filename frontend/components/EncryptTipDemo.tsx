"use client";
import React, { useState } from "react";
import { ethers } from "ethers";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useFhevm } from "../fhevm/useFhevm";
import { useEncryptTip } from "../hooks/useEncryptTip";

type TabType = "status" | "send" | "query";

export const EncryptTipDemo: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>("status");
  
  
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = useMetaMaskEthersSigner();

  const { instance: fhevmInstance, status: fhevmStatus, error: fhevmError } = useFhevm({
    provider,
    chainId,
    initialMockChains: { 31337: "http://localhost:8545" },
    enabled: true,
  });

  const tip = useEncryptTip({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  if (!isConnected) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "24px",
        padding: "60px 40px",
        background: "white",
        borderRadius: "24px",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)"
      }}>
        <div style={{
          fontSize: "48px",
          marginBottom: "8px"
        }}>
          🔐
        </div>
        <h2 style={{
          fontSize: "24px",
          fontWeight: "700",
          color: "#2d2d2d",
          margin: 0
        }}>
          Connect Your Wallet
        </h2>
        <p style={{
          fontSize: "16px",
          color: "#666",
          margin: 0,
          textAlign: "center",
          maxWidth: "400px",
          lineHeight: "1.5"
        }}>
          Please connect your MetaMask wallet to start sending encrypted tips securely
        </p>
        <button 
          onClick={connect} 
          disabled={isConnected} 
          style={{ 
            padding: "16px 40px",
            fontSize: "18px",
            background: "linear-gradient(135deg, #ff4444 0%, #ffaa00 100%)",
            color: "white",
            fontWeight: "700"
          }}
        >
          Connect MetaMask
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: "24px" }}>
      {/* Tab Navigation */}
      <div style={{
        background: "white",
        borderRadius: "20px",
        padding: "8px",
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "8px"
      }}>
        <TabButton
          active={activeTab === "status"}
          onClick={() => setActiveTab("status")}
          icon="📊"
          label="System Status"
        />
        <TabButton
          active={activeTab === "send"}
          onClick={() => setActiveTab("send")}
          icon="💸"
          label="Send Tip"
        />
        <TabButton
          active={activeTab === "query"}
          onClick={() => setActiveTab("query")}
          icon="🔍"
          label="Query Total"
        />
      </div>

      {/* Tab Content */}
      <div style={{
        background: "white",
        borderRadius: "20px",
        padding: "32px",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.08)",
        minHeight: "400px"
      }}>
        {activeTab === "status" && (
          <StatusTab
            fhevmStatus={fhevmStatus}
            fhevmError={fhevmError}
            account={accounts[0]}
            chainId={chainId}
          />
        )}
        
        {activeTab === "send" && (
          <SendTipTab
            creatorAddress={tip.creatorAddress}
            setCreatorAddress={tip.setCreatorAddress}
            tipAmount={tip.tipAmount}
            setTipAmount={tip.setTipAmount}
            submitTip={tip.submitTip}
            canSubmit={tip.canSubmit}
            message={tip.message}
          />
        )}
        
        {activeTab === "query" && (
          <QueryTotalTab
            accountAddress={accounts[0]}
            refreshCreatorTotal={() => {
              tip.setCreatorAddress(accounts[0]);
              setTimeout(() => tip.refreshCreatorTotal(), 100);
            }}
            decryptCreatorTotal={tip.decryptCreatorTotal}
            canRefresh={Boolean(accounts[0] && ethers.isAddress(accounts[0]))}
            canDecrypt={tip.canDecrypt}
            totalHandle={tip.totalHandle}
            clearTotal={tip.clearTotal}
            message={tip.message}
          />
        )}
      </div>
    </div>
  );
};

// Tab Button Component
const TabButton: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: string;
  label: string;
}> = ({ active, onClick, icon, label }) => {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "16px 24px",
        background: active 
          ? "linear-gradient(135deg, #ff4444 0%, #ffaa00 100%)" 
          : "transparent",
        color: active ? "white" : "#666",
        fontSize: "16px",
        fontWeight: active ? "700" : "600",
        borderRadius: "14px",
        transition: "all 0.3s ease",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px"
      }}
    >
      <span style={{ fontSize: "20px" }}>{icon}</span>
      {label}
    </button>
  );
};

// Status Tab Component
const StatusTab: React.FC<{
  fhevmStatus: string;
  fhevmError: Error | undefined;
  account: string;
  chainId: number | undefined;
}> = ({ fhevmStatus, fhevmError, account, chainId }) => {
  return (
    <div style={{ display: "grid", gap: "24px" }}>
      <h2 style={{
        fontSize: "26px",
        fontWeight: "700",
        color: "#2d2d2d",
        margin: 0,
        display: "flex",
        alignItems: "center",
        gap: "12px"
      }}>
        <span style={{ fontSize: "32px" }}>📊</span>
        System Status
      </h2>
      <div style={{ fontSize: "14px", color: "#666", margin: 0 }}>
        Monitor the FHEVM runtime, your connected wallet and the active chain.
      </div>
      
      <div style={{ display: "grid", gap: "16px" }}>
        <InfoRow 
          icon="🔧"
          label="FHEVM Status"
          value={fhevmStatus}
          isStatus
          hasError={!!fhevmError}
          errorMessage={fhevmError?.message}
        />
        <InfoRow 
          icon="👤"
          label="Your Account"
          value={account}
        />
        <InfoRow 
          icon="⛓️"
          label="Chain ID"
          value={chainId?.toString() ?? "-"}
        />
      </div>
    </div>
  );
};

// Send Tip Tab Component
const SendTipTab: React.FC<{
  creatorAddress: string;
  setCreatorAddress: (addr: string) => void;
  tipAmount: string;
  setTipAmount: (amount: string) => void;
  submitTip: () => void;
  canSubmit: boolean;
  message: string;
}> = ({ creatorAddress, setCreatorAddress, tipAmount, setTipAmount, submitTip, canSubmit, message }) => {
  return (
    <div style={{ display: "grid", gap: "24px" }}>
      <h2 style={{
        fontSize: "26px",
        fontWeight: "700",
        color: "#2d2d2d",
        margin: 0,
        display: "flex",
        alignItems: "center",
        gap: "12px"
      }}>
        <span style={{ fontSize: "32px" }}>💸</span>
        Send Encrypted Tip
      </h2>
      <div style={{ fontSize: "14px", color: "#666", margin: 0 }}>
        Send a private tip. Your tip amount is encrypted locally before being submitted on-chain.
      </div>
      
      <div style={{ display: "grid", gap: "20px" }}>
        <div>
          <label style={{ 
            fontWeight: "600",
            fontSize: "15px",
            color: "#2d2d2d",
            display: "block",
            marginBottom: "8px"
          }}>
            Recipient Address
          </label>
          <input
            placeholder="Enter recipient's wallet address (0x...)"
            value={creatorAddress}
            onChange={(e) => setCreatorAddress(e.target.value)}
            style={{ width: "100%" }}
          />
        </div>
        
        <div>
          <label style={{ 
            fontWeight: "600",
            fontSize: "15px",
            color: "#2d2d2d",
            display: "block",
            marginBottom: "8px"
          }}>
            Tip Amount (ETH)
          </label>
          <input
            type="number"
            min={0}
            step="any"
            placeholder="0.00"
            value={tipAmount}
            onChange={(e) => setTipAmount(e.target.value)}
            style={{ width: "100%" }}
          />
        </div>
        
        <button 
          onClick={submitTip} 
          disabled={!canSubmit} 
          style={{ 
            padding: "18px 24px",
            background: "linear-gradient(135deg, #ff4444 0%, #ff6666 100%)",
            color: "white",
            fontSize: "16px",
            marginTop: "8px"
          }}
        >
          💸 Submit Tip
        </button>

        {message && <MessageBox message={message} />}
      </div>
    </div>
  );
};

// Query Total Tab Component
const QueryTotalTab: React.FC<{
  accountAddress: string | undefined;
  refreshCreatorTotal: () => void;
  decryptCreatorTotal: () => void;
  canRefresh: boolean;
  canDecrypt: boolean;
  totalHandle: string | undefined;
  clearTotal: bigint | undefined;
  message: string;
}> = ({ accountAddress, refreshCreatorTotal, decryptCreatorTotal, canRefresh, canDecrypt, totalHandle, clearTotal, message }) => {
  return (
    <div style={{ display: "grid", gap: "24px" }}>
      <h2 style={{
        fontSize: "26px",
        fontWeight: "700",
        color: "#2d2d2d",
        margin: 0,
        display: "flex",
        alignItems: "center",
        gap: "12px"
      }}>
        <span style={{ fontSize: "32px" }}>🔍</span>
        Query Total Tips
      </h2>
      <div style={{ fontSize: "14px", color: "#666", margin: 0 }}>
        Fetch and decrypt the total amount of tips associated with your connected address.
      </div>
      
      <div style={{ display: "grid", gap: "20px" }}>
        <InfoRow 
          icon="👤"
          label="Your Wallet Address"
          value={accountAddress ?? "-"}
          isCode
        />
        
        <div style={{ 
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
          marginTop: "8px"
        }}>
          <button 
            onClick={refreshCreatorTotal} 
            disabled={!canRefresh} 
            style={{ 
              padding: "16px 20px",
              background: "linear-gradient(135deg, #ffaa00 0%, #ffcc44 100%)",
              color: "white",
              fontSize: "15px"
            }}
          >
            🔄 Fetch Total
          </button>
          <button 
            onClick={decryptCreatorTotal} 
            disabled={!canDecrypt} 
            style={{ 
              padding: "16px 20px",
              background: "linear-gradient(135deg, #ff6b35 0%, #ff9966 100%)",
              color: "white",
              fontSize: "15px"
            }}
          >
            🔓 Decrypt Total
          </button>
        </div>

        <div style={{ display: "grid", gap: "16px", marginTop: "16px" }}>
          <InfoRow 
            icon="🔐"
            label="Encrypted Total Handle"
            value={totalHandle ?? "No data yet"}
            isCode
          />
          <InfoRow 
            icon="💵"
            label="Decrypted Total (ETH)"
            value={clearTotal !== undefined ? ethers.formatEther(clearTotal) : "Not decrypted yet"}
            isHighlight
          />
        </div>

        {message && <MessageBox message={message} />}
      </div>
    </div>
  );
};

// Info Row Component
const InfoRow: React.FC<{
  icon: string;
  label: string;
  value: string;
  isStatus?: boolean;
  isCode?: boolean;
  isHighlight?: boolean;
  hasError?: boolean;
  errorMessage?: string;
}> = ({ icon, label, value, isStatus, isCode, isHighlight, hasError, errorMessage }) => {
  return (
    <div style={{
      padding: "16px",
      background: "#fafafa",
      borderRadius: "12px",
      display: "grid",
      gap: "8px"
    }}>
      <div style={{
        fontSize: "14px",
        fontWeight: "600",
        color: "#666",
        display: "flex",
        alignItems: "center",
        gap: "8px"
      }}>
        <span>{icon}</span>
        {label}
      </div>
      <div style={{
        fontSize: isHighlight ? "20px" : "15px",
        color: isHighlight ? "#ff4444" : "#2d2d2d",
        fontWeight: isHighlight ? "700" : isStatus ? "600" : "500",
        wordBreak: "break-all"
      }}>
        {isCode && value !== "No data yet" ? (
          <code style={{ fontSize: "13px" }}>{value}</code>
        ) : (
          value
        )}
        {hasError && errorMessage && (
          <div style={{
            marginTop: "8px",
            fontSize: "13px",
            color: "#ff4444",
            fontWeight: "500"
          }}>
            ⚠️ {errorMessage}
          </div>
        )}
      </div>
    </div>
  );
};

// Message Box Component
const MessageBox: React.FC<{ message: string }> = ({ message }) => {
  const isSuccess = message.toLowerCase().includes("success") || message.toLowerCase().includes("complete");
  const isError = message.toLowerCase().includes("error") || message.toLowerCase().includes("fail");
  
  return (
    <div style={{
      padding: "16px",
      background: isSuccess 
        ? "#e8f8f5" 
        : isError
        ? "#ffe8e8"
        : "#fff9e6",
      borderRadius: "12px",
      borderLeft: `4px solid ${
        isSuccess
        ? "#00d68f"
        : isError
        ? "#ff4444"
        : "#ffaa00"
      }`,
      marginTop: "8px"
    }}>
      <div style={{
        fontSize: "14px",
        fontWeight: "600",
        color: "#666",
        marginBottom: "4px"
      }}>
        💬 Message
      </div>
      <div style={{
        fontSize: "15px",
        color: "#2d2d2d",
        fontWeight: "500"
      }}>
        {message}
      </div>
    </div>
  );
};


