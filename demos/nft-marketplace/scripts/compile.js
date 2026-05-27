import fs from "node:fs";
import path from "node:path";
import solc from "solc";

const root = process.cwd();
const contractPath = path.join(root, "contracts", "RoyaltyNftMarketplace.sol");
const source = fs.readFileSync(contractPath, "utf8");

const input = {
  language: "Solidity",
  sources: {
    "RoyaltyNftMarketplace.sol": {
      content: source
    }
  },
  settings: {
    optimizer: {
      enabled: true,
      runs: 200
    },
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode.object"]
      }
    }
  }
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

if (output.errors) {
  for (const error of output.errors) {
    const stream = error.severity === "error" ? console.error : console.warn;
    stream(error.formattedMessage.trim());
  }
}

const errors = output.errors?.filter((error) => error.severity === "error") ?? [];
if (errors.length > 0) {
  process.exit(1);
}

const contract = output.contracts["RoyaltyNftMarketplace.sol"].RoyaltyNftMarketplace;
const artifactDir = path.join(root, "artifacts");
fs.mkdirSync(artifactDir, { recursive: true });

const artifact = {
  contractName: "RoyaltyNftMarketplace",
  abi: contract.abi,
  bytecode: `0x${contract.evm.bytecode.object}`
};

fs.writeFileSync(
  path.join(artifactDir, "RoyaltyNftMarketplace.json"),
  `${JSON.stringify(artifact, null, 2)}\n`
);

const appAbi = `window.ROYALTY_MARKETPLACE_ABI = ${JSON.stringify(contract.abi, null, 2)};\n`;
fs.writeFileSync(path.join(root, "app", "abi.js"), appAbi);

console.log("Compiled RoyaltyNftMarketplace");
console.log(`ABI written to ${path.join("app", "abi.js")}`);
