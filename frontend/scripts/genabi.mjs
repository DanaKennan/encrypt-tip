import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "..", "backend");
const FRONT = process.cwd();

const ARTIFACT = path.join(ROOT, "artifacts", "contracts", "EncryptedTip.sol", "EncryptedTip.json");
const DEPLOY_LOCAL = path.join(ROOT, "deployments", "localhost", "EncryptedTip.json");
const DEPLOY_SEPOLIA = path.join(ROOT, "deployments", "sepolia", "EncryptedTip.json");

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function writeTs(file, content) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content, "utf8");
}

function createAbiTs(abi) {
  return `export default {\n  abi: ${JSON.stringify(abi, null, 2)} as any[],\n};\n`;
}

function createAddressesTs(map) {
  return `const addresses: Record<string, { address: \`0x${String.raw`\${string}`}\`; chainId: number; chainName?: string }> = ${JSON.stringify(map, null, 2)};\nexport default addresses;\n`;
}

try {
  const artifact = JSON.parse(fs.readFileSync(ARTIFACT, "utf8"));
  writeTs(path.join(FRONT, "abi", "EncryptedTipABI.ts"), createAbiTs(artifact.abi));
  const addresses = {};
  if (fs.existsSync(DEPLOY_LOCAL)) {
    const deployed = JSON.parse(fs.readFileSync(DEPLOY_LOCAL, "utf8"));
    addresses["31337"] = { address: deployed.address, chainId: 31337, chainName: "localhost" };
  }
  if (fs.existsSync(DEPLOY_SEPOLIA)) {
    const deployed = JSON.parse(fs.readFileSync(DEPLOY_SEPOLIA, "utf8"));
    addresses["11155111"] = { address: deployed.address, chainId: 11155111, chainName: "sepolia" };
  }
  writeTs(path.join(FRONT, "abi", "EncryptedTipAddresses.ts"), createAddressesTs(addresses));
  console.log("ABI and addresses generated.");
} catch (e) {
  console.error("genabi failed:", e.message ?? e);
  process.exit(1);
}


