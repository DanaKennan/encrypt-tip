"use client";
import { EncryptTipDemo } from "../components/EncryptTipDemo";

export default function Page() {
  return (
    <main style={{ 
      display: "grid", 
      placeItems: "center", 
      minHeight: "100vh", 
      padding: "24px",
      background: "linear-gradient(135deg, #ffffff 0%, #fff8f0 100%)"
    }}>
      <div style={{ 
        width: "min(960px, 100%)", 
        display: "grid", 
        gap: "32px"
      }}>
        <header style={{
          textAlign: "center",
          padding: "20px 0"
        }}>
          <h1 style={{ 
            fontSize: "42px", 
            margin: "0 0 12px 0",
            background: "linear-gradient(135deg, #ff4444 0%, #ffaa00 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            fontWeight: "800",
            letterSpacing: "-1px"
          }}>
            Encrypted Tip
          </h1>
          <p style={{
            fontSize: "18px",
            color: "#666",
            margin: 0,
            fontWeight: "500"
          }}>
            Zama FHEVM dApp — Privacy-Preserving Tipping Platform
          </p>
          <p style={{
            fontSize: "14px",
            color: "#999",
            margin: "8px 0 0 0",
            fontWeight: "400"
          }}>
            Send tips with fully homomorphic encryption
          </p>
        </header>
        <EncryptTipDemo />
      </div>
    </main>
  );
}


