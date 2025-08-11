# RecoverNestedAssociatedTokenInput Address Relationships

This document explains the relationships between the various addresses used in the `RecoverNestedAssociatedTokenInput` for the Solana Associated Token Program's recover nested associated token instruction.

## Overview

The recover nested associated token instruction is used to recover tokens that have been accidentally sent to a nested Associated Token Account (ATA). This happens when tokens are sent to an ATA that itself has an ATA created for it.

## Address Definitions

Based on the provided example addresses:

- **Wallet Address**: `yoNTnbkCS7Xx23eDigqS5DhhuoNfmtGBx8ZPMRvMiub` (on-curve Solana account)
- **Token Mint**: `GyzJqvgPYuPnzKew7UZR517wgRR8U16PxHWWgef4fbgs`
- **Owner ATA**: `J6duDTMFGLehTenoP4Xmbc3FumgjpDdcbmnrVnR49NWe` (ATA for wallet + mint)
- **Nested ATA**: `CE1thWDG5FEL4FckTrty6gh8huxFA5PX4EFAD8mFFsDX` (ATA for the Owner ATA + mint)

## Parameter Relationships

### Input Parameters

| Parameter | Address | Description |
|-----------|---------|-------------|
| `walletAddress` | `yoNTnbkCS7...iub` | The original wallet that should own the tokens |
| `ownerTokenMintAddress` | `GyzJqv...fbgs` | The mint address of the token |
| `ownerAssociatedAccountAddress` | `J6duDT...NWe` | The legitimate ATA (wallet + mint) |
| `nestedTokenMintAddress` | `GyzJqv...fbgs` | Same mint (tokens got nested with same mint) |
| `nestedAssociatedAccountAddress` | `CE1thW...sDX` | The problematic nested ATA (ATA + mint) |
| `destinationAssociatedAccountAddress` | `J6duDT...NWe` | Where to recover tokens to (same as owner ATA) |

## Address Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Token Recovery Flow                      │
└─────────────────────────────────────────────────────────────────┘

Wallet Address (EOA)
yoNTnbkCS7Xx23eDigqS5DhhuoNfmtGBx8ZPMRvMiub
│
│ (derives)
│
▼
Owner Associated Token Account (ATA)
J6duDTMFGLehTenoP4Xmbc3FumgjpDdcbmnrVnR49NWe
│
│ (accidentally used as owner to derive another ATA)
│
▼
Nested Associated Token Account (ATA of ATA)
CE1thWDG5FEL4FckTrty6gh8huxFA5PX4EFAD8mFFsDX
│
│ (contains tokens that need to be recovered)
│
▼
Recovery Destination (back to legitimate ATA)
J6duDTMFGLehTenoP4Xmbc3FumgjpDdcbmnrVnR49NWe

Token Mint: GyzJqvgPYuPnzKew7UZR517wgRR8U16PxHWWgef4fbgs
(Used for both ATAs)
```

## Detailed Relationships

### 1. Primary Relationship Chain

```
Wallet → ATA → Nested ATA
```

- **Wallet** (`yoNTnbkCS7...`) owns the **Owner ATA** (`J6duDT...`)
- **Owner ATA** (`J6duDT...`) was mistakenly used to derive the **Nested ATA** (`CE1thW...`)
- Both ATAs are for the same **Token Mint** (`GyzJqv...`)

### 2. Derivation Formulas

```
Owner ATA = derive_associated_token_address(
    wallet_address: yoNTnbkCS7Xx23eDigqS5DhhuoNfmtGBx8ZPMRvMiub,
    mint_address: GyzJqvgPYuPnzKew7UZR517wgRR8U16PxHWWgef4fbgs
)
// Result: J6duDTMFGLehTenoP4Xmbc3FumgjpDdcbmnrVnR49NWe

Nested ATA = derive_associated_token_address(
    wallet_address: J6duDTMFGLehTenoP4Xmbc3FumgjpDdcbmnrVnR49NWe,  // Using ATA as wallet!
    mint_address: GyzJqvgPYuPnzKew7UZR517wgRR8U16PxHWWgef4fbgs
)
// Result: CE1thWDG5FEL4FckTrty6gh8huxFA5PX4EFAD8mFFsDX
```

### 3. Recovery Process

The instruction performs the following:

1. **Validates** that the nested ATA is owned by the owner ATA
2. **Validates** that the owner ATA is owned by the wallet
3. **Transfers** all tokens from the nested ATA to the destination ATA
4. **Closes** the nested ATA account
5. **Returns** the rent to the wallet

## Account Ownership Structure

```
Program Ownership:
├── Nested ATA (CE1thW...sDX)
│   ├── Owner: Owner ATA (J6duDT...NWe)
│   ├── Mint: GyzJqv...fbgs
│   └── Contains: Accidentally sent tokens
│
└── Owner ATA (J6duDT...NWe)
    ├── Owner: Wallet (yoNTnbkCS7...iub)
    ├── Mint: GyzJqv...fbgs
    └── Contains: Should contain all tokens after recovery
```

## Key Insights

1. **Same Mint**: Both the owner ATA and nested ATA use the same token mint
2. **Nested Ownership**: The nested ATA is owned by another ATA, not directly by a wallet
3. **Recovery Destination**: Tokens are recovered back to the legitimate ATA
4. **Rent Recovery**: The closed nested ATA's rent is returned to the original wallet
5. **Authority**: The wallet must sign the transaction as it's the ultimate authority

## Use Case

This instruction is typically needed when:
- Someone accidentally sends tokens to an ATA address instead of a wallet address
- The receiving "wallet" (actually an ATA) then has tokens sent to its derived ATA
- The tokens become "stuck" in this nested structure and need to be recovered

The recovery process safely moves these tokens back to the intended location while cleaning up the unnecessary nested account. 