// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Royalty NFT Marketplace
/// @notice Minimal ERC-721-style NFT marketplace demo for Moonbeam/Moonbase Alpha.
contract RoyaltyNftMarketplace {
    string public constant name = "Polkadot Royalty NFT";
    string public constant symbol = "PRNFT";

    uint96 public constant MAX_ROYALTY_BPS = 1000;

    struct TokenData {
        address creator;
        uint96 royaltyBps;
        string uri;
    }

    struct Listing {
        address seller;
        uint256 price;
    }

    uint256 private _nextTokenId = 1;
    bool private _locked;

    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(uint256 => address) private _tokenApprovals;
    mapping(address => mapping(address => bool)) private _operatorApprovals;
    mapping(uint256 => TokenData) private _tokenData;
    mapping(uint256 => Listing) public listings;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed spender, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);
    event Minted(uint256 indexed tokenId, address indexed creator, string tokenUri, uint96 royaltyBps);
    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event ListingCancelled(uint256 indexed tokenId);
    event Purchased(
        uint256 indexed tokenId,
        address indexed buyer,
        address indexed seller,
        uint256 price,
        address royaltyReceiver,
        uint256 royaltyAmount
    );

    modifier nonReentrant() {
        require(!_locked, "reentrant call");
        _locked = true;
        _;
        _locked = false;
    }

    modifier tokenExists(uint256 tokenId) {
        require(_owners[tokenId] != address(0), "token does not exist");
        _;
    }

    function mint(string calldata tokenUri, uint96 royaltyBps) external returns (uint256 tokenId) {
        require(bytes(tokenUri).length > 0, "token URI required");
        require(royaltyBps <= MAX_ROYALTY_BPS, "royalty too high");

        tokenId = _nextTokenId++;
        _owners[tokenId] = msg.sender;
        _balances[msg.sender] += 1;
        _tokenData[tokenId] = TokenData({
            creator: msg.sender,
            royaltyBps: royaltyBps,
            uri: tokenUri
        });

        emit Transfer(address(0), msg.sender, tokenId);
        emit Minted(tokenId, msg.sender, tokenUri, royaltyBps);
    }

    function list(uint256 tokenId, uint256 price) external tokenExists(tokenId) {
        require(ownerOf(tokenId) == msg.sender, "only owner can list");
        require(price > 0, "price required");

        listings[tokenId] = Listing({seller: msg.sender, price: price});
        emit Listed(tokenId, msg.sender, price);
    }

    function cancelListing(uint256 tokenId) external tokenExists(tokenId) {
        Listing memory listing = listings[tokenId];
        require(listing.seller == msg.sender || ownerOf(tokenId) == msg.sender, "not listing seller");

        delete listings[tokenId];
        emit ListingCancelled(tokenId);
    }

    function buy(uint256 tokenId) external payable nonReentrant tokenExists(tokenId) {
        Listing memory listing = listings[tokenId];
        require(listing.price > 0, "not listed");
        require(msg.value >= listing.price, "insufficient payment");
        require(ownerOf(tokenId) == listing.seller, "stale listing");

        delete listings[tokenId];
        _transfer(listing.seller, msg.sender, tokenId);

        (address royaltyReceiver, uint256 royaltyAmount) = royaltyInfo(tokenId, listing.price);
        if (royaltyReceiver == listing.seller) {
            royaltyAmount = 0;
        }

        uint256 sellerAmount = listing.price - royaltyAmount;
        if (royaltyAmount > 0) {
            _sendValue(royaltyReceiver, royaltyAmount);
        }
        _sendValue(listing.seller, sellerAmount);

        uint256 refund = msg.value - listing.price;
        if (refund > 0) {
            _sendValue(msg.sender, refund);
        }

        emit Purchased(
            tokenId,
            msg.sender,
            listing.seller,
            listing.price,
            royaltyReceiver,
            royaltyAmount
        );
    }

    function royaltyInfo(uint256 tokenId, uint256 salePrice)
        public
        view
        tokenExists(tokenId)
        returns (address receiver, uint256 royaltyAmount)
    {
        TokenData memory data = _tokenData[tokenId];
        receiver = data.creator;
        royaltyAmount = (salePrice * data.royaltyBps) / 10_000;
    }

    function tokenURI(uint256 tokenId) external view tokenExists(tokenId) returns (string memory) {
        return _tokenData[tokenId].uri;
    }

    function creatorOf(uint256 tokenId) external view tokenExists(tokenId) returns (address) {
        return _tokenData[tokenId].creator;
    }

    function royaltyBpsOf(uint256 tokenId) external view tokenExists(tokenId) returns (uint96) {
        return _tokenData[tokenId].royaltyBps;
    }

    function nextTokenId() external view returns (uint256) {
        return _nextTokenId;
    }

    function ownerOf(uint256 tokenId) public view tokenExists(tokenId) returns (address) {
        return _owners[tokenId];
    }

    function balanceOf(address owner) external view returns (uint256) {
        require(owner != address(0), "zero address");
        return _balances[owner];
    }

    function approve(address spender, uint256 tokenId) external tokenExists(tokenId) {
        address owner = ownerOf(tokenId);
        require(msg.sender == owner || isApprovedForAll(owner, msg.sender), "not authorized");

        _tokenApprovals[tokenId] = spender;
        emit Approval(owner, spender, tokenId);
    }

    function getApproved(uint256 tokenId) public view tokenExists(tokenId) returns (address) {
        return _tokenApprovals[tokenId];
    }

    function setApprovalForAll(address operator, bool approved) external {
        require(operator != msg.sender, "self approval");
        _operatorApprovals[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function isApprovedForAll(address owner, address operator) public view returns (bool) {
        return _operatorApprovals[owner][operator];
    }

    function transferFrom(address from, address to, uint256 tokenId) public tokenExists(tokenId) {
        require(_isApprovedOrOwner(msg.sender, tokenId), "not approved");
        _transfer(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        transferFrom(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId, bytes calldata) external {
        transferFrom(from, to, tokenId);
    }

    function _isApprovedOrOwner(address spender, uint256 tokenId) private view returns (bool) {
        address owner = ownerOf(tokenId);
        return spender == owner || getApproved(tokenId) == spender || isApprovedForAll(owner, spender);
    }

    function _transfer(address from, address to, uint256 tokenId) private {
        require(to != address(0), "transfer to zero");
        require(ownerOf(tokenId) == from, "wrong owner");

        delete _tokenApprovals[tokenId];
        delete listings[tokenId];
        _balances[from] -= 1;
        _balances[to] += 1;
        _owners[tokenId] = to;

        emit Transfer(from, to, tokenId);
    }

    function _sendValue(address recipient, uint256 amount) private {
        (bool ok,) = payable(recipient).call{value: amount}("");
        require(ok, "payment failed");
    }
}
