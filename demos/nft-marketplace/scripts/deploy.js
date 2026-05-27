import fs from "node:fs";
import path from "node:path";
import { ethers } from "ethers";

const root = process.cwd();
const artifactPath = path.join(root, "artifacts", "RoyaltyNftMarketplace.json");

if (!fs.existsSync(artifactPath)) {
  throw new Error("Missing artifact. Run npm run compile first.");
}

const { abi, bytecode } = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
const rpcUrl = process.env.MOONBASE_RPC_URL ?? "https://rpc.api.moonbase.moonbeam.network";
const privateKey = process.env.PRIVATE_KEY;

if (!privateKey) {
  throw new Error("Set PRIVATE_KEY to a funded Moonbase Alpha account private key.");
}

const provider = new ethers.JsonRpcProvider(rpcUrl);
const wallet = new ethers.Wallet(privateKey, provider);
const factory = new ethers.ContractFactory(abi, bytecode, wallet);

console.log(`Deploying from ${wallet.address}`);
const contract = await factory.deploy();
await contract.waitForDeployment();

const address = await contract.getAddress();
console.log(`RoyaltyNftMarketplace deployed to ${address}`);
console.log(`Open app/index.html and paste this address into the contract field.`);
