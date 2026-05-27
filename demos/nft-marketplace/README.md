# Polkadot NFT Marketplace with Royalties Demo

This demo targets Moonbase Alpha, the Moonbeam testnet in the Polkadot ecosystem. It uses a compact Solidity contract because Moonbeam is an EVM-compatible Polkadot parachain.

The demo lets a user:

- mint an NFT with a metadata URI and creator royalty percentage;
- list the NFT for sale in DEV;
- buy a listed NFT;
- automatically route secondary-sale royalties to the original creator.

## Project Layout

```text
demos/nft-marketplace/
  app/                         Static browser UI
  contracts/RoyaltyNftMarketplace.sol
  scripts/compile.js           solc compiler script
  scripts/deploy.js            Moonbase Alpha deployment script
  scripts/serve.js             local static server
```

## Prerequisites

- Node.js 20 or newer
- A browser wallet such as MetaMask or Talisman
- A funded Moonbase Alpha account with DEV test tokens

Moonbase Alpha settings:

```text
Network name: Moonbase Alpha
RPC URL: https://rpc.api.moonbase.moonbeam.network
Chain ID: 1287
Currency symbol: DEV
Explorer: https://moonbase.moonscan.io
```

## Setup

```bash
cd demos/nft-marketplace
npm install
npm run compile
```

The compile step writes:

- `artifacts/RoyaltyNftMarketplace.json`
- `app/abi.js`

## Deployment

Set `PRIVATE_KEY` to a funded Moonbase Alpha private key, then deploy:

```bash
export PRIVATE_KEY="0x..."
npm run deploy:moonbase
```

Optional custom RPC:

```bash
export MOONBASE_RPC_URL="https://rpc.api.moonbase.moonbeam.network"
```

Copy the deployed contract address printed by the script.

## Run the Web Interface

```bash
npm run serve
```

Open `http://localhost:5173`, connect your wallet, paste the deployed contract address, and click `Load contract`.

## Usage Guide

1. Connect a wallet on Moonbase Alpha.
2. Mint an NFT with a metadata URI and royalty percentage.
3. List the minted token for a sale price in DEV.
4. Switch to a second wallet and buy the listed token.
5. Sell the same token again from the second wallet.
6. The contract sends the configured royalty to the original creator on the secondary sale.

The `Marketplace state` panel shows owner, creator, royalty, and listing status for each minted token.

## Royalty Behavior

The creator is stored at mint time. `royaltyInfo(tokenId, salePrice)` returns the original creator and the royalty amount. When the creator sells their own NFT, no royalty is subtracted. When another owner resells the NFT, the royalty is paid to the original creator and the remainder goes to the seller.

## Video Checklist

Use this checklist for the required bounty video:

1. Show the contract deployment output and deployed address.
2. Open the web UI and connect wallet A.
3. Mint an NFT with a 5% royalty.
4. List it for sale.
5. Switch to wallet B and buy it.
6. List it again from wallet B.
7. Switch back to wallet A or wallet C and buy the resale.
8. Show the event log and wallet balance changes proving the royalty route.

## Bounty Reference

This demo is for EasyA-Tech/polkadot-handbook issue #1:

```text
[$75 BOUNTY] Polkadot NFT Marketplace with Royalties Demo
```
