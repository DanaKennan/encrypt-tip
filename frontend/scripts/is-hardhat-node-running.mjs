import http from "node:http";

function rpcCall(method, params = []) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
    const req = http.request(
      { hostname: "localhost", port: 8545, path: "/", method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            const json = JSON.parse(body);
            resolve(json.result);
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

try {
  const result = await rpcCall("web3_clientVersion", []);
  if (typeof result === "string" && result.toLowerCase().includes("hardhat")) {
    console.log("Hardhat node is running at http://localhost:8545");
    process.exit(0);
  }
  console.log("A JSON-RPC node is running, but not Hardhat");
  process.exit(0);
} catch {
  console.error("Hardhat node is not running at http://localhost:8545");
  process.exit(1);
}


