const connectButton = document.querySelector("#connectWallet");
const loadButton = document.querySelector("#loadContract");
const refreshButton = document.querySelector("#refreshState");
const statusEl = document.querySelector("#walletStatus");
const logEl = document.querySelector("#eventLog");
const stateEl = document.querySelector("#marketplaceState");

let provider;
let signer;
let contract;
let userAddress;

function log(message) {
  const timestamp = new Date().toLocaleTimeString();
  logEl.textContent = `[${timestamp}] ${message}\n${logEl.textContent}`;
}

function requireContract() {
  if (!contract) {
    throw new Error("Load a deployed marketplace contract first.");
  }
  return contract;
}

async function connectWallet() {
  if (!window.ethereum) {
    throw new Error("Install a browser wallet such as MetaMask or Talisman.");
  }

  provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  signer = await provider.getSigner();
  userAddress = await signer.getAddress();
  statusEl.textContent = `Connected: ${userAddress}`;
  log("Wallet connected.");
}

async function ensureMoonbase() {
  const chain = await provider.getNetwork();
  if (chain.chainId === 1287n) {
    return;
  }

  await window.ethereum.request({
    method: "wallet_addEthereumChain",
    params: [
      {
        chainId: "0x507",
        chainName: "Moonbase Alpha",
        nativeCurrency: { name: "DEV", symbol: "DEV", decimals: 18 },
        rpcUrls: ["https://rpc.api.moonbase.moonbeam.network"],
        blockExplorerUrls: ["https://moonbase.moonscan.io"]
      }
    ]
  });
}

async function loadContract() {
  if (!signer) {
    await connectWallet();
  }

  await ensureMoonbase();
  const address = document.querySelector("#contractAddress").value.trim();
  if (!ethers.isAddress(address)) {
    throw new Error("Enter a valid deployed contract address.");
  }

  contract = new ethers.Contract(address, window.ROYALTY_MARKETPLACE_ABI, signer);
  log(`Contract loaded: ${address}`);
  await refreshState();
}

async function mint(event) {
  event.preventDefault();
  const marketplace = requireContract();
  const tokenUri = document.querySelector("#tokenUri").value.trim();
  const royaltyPercent = Number(document.querySelector("#royaltyPercent").value);
  const royaltyBps = Math.round(royaltyPercent * 100);

  const tx = await marketplace.mint(tokenUri, royaltyBps);
  log(`Mint submitted: ${tx.hash}`);
  await tx.wait();
  log("Mint confirmed.");
  await refreshState();
}

async function list(event) {
  event.preventDefault();
  const marketplace = requireContract();
  const tokenId = BigInt(document.querySelector("#listTokenId").value);
  const price = ethers.parseEther(document.querySelector("#listPrice").value);

  const tx = await marketplace.list(tokenId, price);
  log(`List submitted: ${tx.hash}`);
  await tx.wait();
  log(`Token ${tokenId} listed.`);
  await refreshState();
}

async function buy(event) {
  event.preventDefault();
  const marketplace = requireContract();
  const tokenId = BigInt(document.querySelector("#buyTokenId").value);
  const listing = await marketplace.listings(tokenId);

  if (listing.price === 0n) {
    throw new Error(`Token ${tokenId} is not listed.`);
  }

  const tx = await marketplace.buy(tokenId, { value: listing.price });
  log(`Purchase submitted: ${tx.hash}`);
  await tx.wait();
  log(`Token ${tokenId} purchased.`);
  await refreshState();
}

async function refreshState() {
  const marketplace = requireContract();
  const nextTokenId = Number(await marketplace.nextTokenId());
  const cards = [];

  for (let tokenId = 1; tokenId < nextTokenId; tokenId += 1) {
    const [owner, creator, royaltyBps, listing] = await Promise.all([
      marketplace.ownerOf(tokenId),
      marketplace.creatorOf(tokenId),
      marketplace.royaltyBpsOf(tokenId),
      marketplace.listings(tokenId)
    ]);

    const listed = listing.price > 0n;
    cards.push(`
      <article class="state-card">
        <strong>Token #${tokenId}${listed ? ` - ${ethers.formatEther(listing.price)} DEV` : ""}</strong>
        <span>Owner: ${owner}</span>
        <span>Creator: ${creator}</span>
        <span>Royalty: ${Number(royaltyBps) / 100}%</span>
        <span>Status: ${listed ? `listed by ${listing.seller}` : "not listed"}</span>
      </article>
    `);
  }

  stateEl.innerHTML = cards.length > 0 ? cards.join("") : "No NFTs minted yet.";
}

async function run(action) {
  try {
    await action();
  } catch (error) {
    log(error.message ?? String(error));
  }
}

connectButton.addEventListener("click", () => run(connectWallet));
loadButton.addEventListener("click", () => run(loadContract));
refreshButton.addEventListener("click", () => run(refreshState));
document.querySelector("#mintForm").addEventListener("submit", (event) => run(() => mint(event)));
document.querySelector("#listForm").addEventListener("submit", (event) => run(() => list(event)));
document.querySelector("#buyForm").addEventListener("submit", (event) => run(() => buy(event)));
