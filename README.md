# 🐋 WalrusForm

> **Decentralized form platform built on Walrus + Sui**  
> Built for the Tatum × Walrus Hackathon 2025

## What is WalrusForm?

WalrusForm is a Web3-native form builder where every form schema
and submission is stored **permanently on Walrus decentralized storage**
and ownership is registered on the **Sui blockchain**.

No servers. No vendor lock-in. Your data lives forever.

## ✨ Features

- 🏗️ **Drag-and-drop form builder** with 10+ field types
- 📸 **File uploads** — screenshots, videos, PDFs stored on Walrus
- 🔐 **Wallet-based ownership** — Sui wallet = your identity
- 📊 **Admin dashboard** — submissions, analytics, notes, priorities
- 📤 **Export** — Excel (.xlsx) and JSON export
- 🌐 **Shareable links** — permanent URLs that work in any browser
- 📋 **10 pre-built templates** — job applications, bug reports, surveys

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| Storage | Walrus Decentralized Storage (testnet) |
| Blockchain | Sui Move smart contracts |
| RPC | Tatum Sui RPC |
| Wallet | @mysten/dapp-kit |

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Sui wallet (Suiet, Sui Wallet, or OKX)
- Testnet SUI tokens (free from faucet)

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/walrusform.git
cd walrusform
npm install
```

### Environment Variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUI_NETWORK=testnet
NEXT_PUBLIC_CONTRACT_PACKAGE_ID=0x22b8a9febf42618e6bf73305e1d0377c59bdc138bb70ac8d8af108315fe9df07
NEXT_PUBLIC_REGISTRY_OBJECT_ID=0xacfcd30ed8d725e1ad3ef95a2c40f58b3d646127b6019d6957ae072736c7e612
NEXT_PUBLIC_TATUM_API_KEY=your_tatum_api_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📦 Smart Contract

Deployed on Sui Testnet:

- **Package ID:** `0x22b8a9febf42618e6bf73305e1d0377c59bdc138bb70ac8d8af108315fe9df07`
- **Registry Object:** `0xacfcd30ed8d725e1ad3ef95a2c40f58b3d646127b6019d6957ae072736c7e612`

## 🏆 Hackathon Submission

Built for **Tatum × Walrus Hackathon 2025** (May 23 – June 6)

### How Walrus is Used
Every form schema, submission, and file upload is stored as a
permanent blob on Walrus decentralized storage. The blob IDs
are registered on the Sui blockchain for permanent ownership proof.

### How Tatum is Used  
Tatum's Sui RPC powers all blockchain interactions — form registry
queries, NFT minting, and transaction submission.

## License
MIT
