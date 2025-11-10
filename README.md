# Skwermkt README  
**A Free, Wallet-Powered Marketplace with Escrow, Group-Buy, Support-Dash & VIP Features**  
*Port Harcourt, Rivers State, Nigeria – November 10, 2025*

---

## Table of Contents
1. [Overview](#overview)
2. [Core Features](#core-features)
3. [Database Schema (Supabase)](#database-schema-supabase)
4. [Key Tables & Relationships](#key-tables--relationships)
5. [Security & Policies](#security--policies)
6. [Functions & RPCs](#functions--rpcs)
7. [Wallet & Transactions](#wallet--transactions)
8. [Escrow & Signed Contracts](#escrow--signed-contracts)
9. [Group Buy Flow](#group-buy-flow)
10. [Support (Dash) System](#support-dash-system)
11. [Premium / VIP System](#premium--vip-system)
12. [Indexes & Performance](#indexes--performance)
13. [Migration Notes](#migration-notes)
14. [Development & Deployment](#development--deployment)
15. [Contact & Support](#contact--support)

---

## Overview

**Skwermkt** is a **free-to-use, community-driven marketplace** built on **Supabase** (PostgreSQL) that empowers vendors and customers with:

- **Zero-cost brand pages**
- **Instant offer/need posting**
- **Wallet-based payments**
- **Escrow-protected transactions**
- **Group buying with bulk discounts**
- **"Support" tipping (4–29%)**
- **VIP perks & lifetime access via loyalty**

All payments are in **Naira (NGN)** with optional local currency display.  
Everything is **free**, except:
- VIP subscriptions (24h, 3d, week)
- One-time premium offer alerts
- Paystack withdrawal fees

---

## Core Features

| Feature | Description |
|-------|-----------|
| **1. Brand Page** | Free customizable page (`users` table) with banner, fonts, colors, hero, footer. Share URL → loyalists follow → get notified on new offers. |
| **2. Offers & Needs** | Post unlimited offers (`offers`) or needs (`needs`). Appear on **Market Update** page. Searchable by category, location, price. |
| **3. "I NEED"** | Customers post needs with budget & location → vendors get **instant alert** (if premium). |
| **4. Support (Dash)** | Anyone can **support** a vendor by sending 4–29% of offer price. Top 10 supporters ranked. No reward expected — pure goodwill. |
| **5. Group Buy** | Bulk discount deals. Creator sets group size & price. Escrow holds funds until all sign "bought". |
| **6. Escrow Payments** | Safe buying. Pay → escrow → vendor delivers → both sign → funds released. |
| **7. Wallet System** | Top-up via Paystack → instant credit. All payments from wallet. Withdrawals reviewed in 24h. |
| **8. VIP / Lifetime** | Pay for 24h/3d/week VIP. Or get **100 loyalists → lifetime VIP**. |
| **9. Premium Offer Alerts** | Pay once per offer → get notified when someone posts a matching "need". |

---

## Database Schema (Supabase)

### Key Tables

| Table | Purpose |
|------|-------|
| `users` | Vendor/customer profiles, brand page, loyalists, VIP status |
| `offers` | Vendor products/services |
| `needs` | Customer requests |
| `wallets` | Per-user, per-currency balance |
| `wallet_transactions` | All credits/debits |
| `supports` | Support (dash) contributions |
| `group_buys` | One active group buy per offer |
| `signed_contracts` | Escrow steps: `buy`, `offered`, `bought`, `report` |
| `notifications` | Real-time alerts |
| `comments` | Offer comments |
| `categories` | Product/service taxonomy |
| `visits_analytics` | Page visit tracking |
| `loyalists_info` | Cached loyalist metadata |
| `user_insights` | Behavioral tracking |

---

## Key Tables & Relationships

```mermaid
graph TD
    U[users] -->|1:1| W[wallets]
    U -->|1:N| O[offers]
    U -->|1:N| N[needs]
    U -->|N:N| L[loyalists_info]
    O -->|1:N| C[comments]
    O -->|1:1| GB[group_buys]
    O -->|1:N| S[supports]
    GB -->|1:N| SC[signed_contracts]
    O -->|N:N| SC
    W -->|1:N| WT[wallet_transactions]
```

---

## Security & Policies

All tables are **publicly readable** (`using (true)`), but **writes are controlled via RPCs** with `SECURITY DEFINER`.

```sql
alter policy "allow access to offers" on "public"."offers" to public using (true) with check (true);
```

**Critical operations** (payments, escrow, support) use **RPC functions** with:
- Balance checks
- Row locks (`FOR UPDATE`)
- Unique payment references
- Fraud detection via `signed_contracts`

---

## Functions & RPCs

| Function | Purpose |
|--------|--------|
| `support_offer_transaction()` | Deduct from supporter → credit vendor → log support |
| `escrow_transaction()` | Move funds to escrow + log `buy` step |
| `create_group_buy()` | Validate one active → deduct creator if not vendor |
| `join_group_buy()` | Deduct → log `buy` → increment count |
| `make_offer_premium()` | Pay to unlock offer features |
| `make_user_vip()` | Activate VIP subscription |
| `refund_wallet()` | Credit user + log refund |
| `update_wallet_and_transaction()` | Top-up wallet via Paystack |

---

## Wallet & Transactions

- **One wallet per user per currency** (`wallets.user_id`, `currency`)
- All payments **from wallet only**
- Top-up via Paystack → `update_wallet_and_transaction()`
- **Withdrawal**: Manual review within 24h to check for:
  - Open `report` in `signed_contracts`
  - Fraud flags

```sql
UPDATE wallets SET balance = balance - amount WHERE balance >= amount;
```

---

## Escrow & Signed Contracts

### Flow:
1. **Buyer**: Pays → `escrow_transaction(step='buy')`
2. **Seller**: Delivers → signs `offered`
3. **Buyer**: Receives → signs `bought`
4. **Admin**: On all `bought` → release to seller
5. **Dispute**: Either signs `report` → funds returned

```sql
contract_id = group_buy.id  -- links all members
```

---

## Group Buy Flow

```mermaid
sequenceDiagram
    participant Creator
    participant Buyer
    participant Vendor
    participant Escrow

    Creator->>create_group_buy(): Sets 20 members @ ₦10,000
    Creator->>Escrow: Pays ₦10,000 (if not vendor)
    loop 19 more
        Buyer->>join_group_buy(): Pays ₦10,000
        Escrow->>Escrow: Holds
    end
    Vendor->>Vendor: Delivers to all
    Vendor->>Escrow: Signs "offered"
    loop All 20
        Buyer->>Escrow: Signs "bought"
    end
    Escrow->>Vendor: Releases ₦200,000
```

- Only **one active group buy per offer**
- Creator pays first (unless vendor)
- Auto-complete when full

---

## Support (Dash) System

- **4% – 29%** of offer price
- Instant transfer: supporter → vendor
- Recorded in `supports`
- Top 10 ranked per vendor (or globally?)
- Feeds show recent supports

```sql
INSERT INTO supports (percentage, amount, offer_title, supporter_email, ...)
```

---

## Premium / VIP System

| Type | Duration | Cost | Benefit |
|------|---------|------|--------|
| `24h` | 24 hours | Pay wallet | VIP badge, priority |
| `3d` | 3 days | Pay wallet | + alert matching |
| `week` | 7 days | Pay wallet | + premium features |
| **Lifetime** | Forever | 100 loyalists | All VIP forever |

```sql
UPDATE users SET sub_expiry = now() + interval '7 days'
```

---

## Indexes & Performance

```sql
CREATE INDEX idx_offers_category ON offers(category);
CREATE INDEX idx_offers_location ON offers(location);
CREATE INDEX idx_offers_price ON offers(price);
CREATE INDEX idx_offers_tags ON offers USING gin(tags);

CREATE INDEX idx_supports_created_at ON supports(created_at DESC);
CREATE INDEX idx_signed_contracts_contract_id ON signed_contracts(contract_id);
```

---

## Migration Notes

```sql
-- DROPPED OLD TABLES
DROP TABLE IF EXISTS contributors, events CASCADE;

-- NEW SUPPORT SYSTEM
CREATE TABLE supports (...);
CREATE OR REPLACE FUNCTION support_offer_transaction(...);

-- GROUP BUY + ESCROW
CREATE TABLE group_buys (...);
CREATE TABLE signed_contracts (...);
```

Run in **Supabase SQL Editor** once.

---

## Development & Deployment

### Stack
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Payments**: Paystack (NGN)
- **Frontend**: React / Next.js (assumed)
- **Hosting**: Vercel / Supabase Edge Functions

### Setup
1. Clone repo
2. Run schema SQL in Supabase
3. Enable `uuid-ossp`, `pgcrypto`
4. Set up Paystack webhook → `update_wallet_and_transaction()`
5. Deploy frontend

---

## Contact & Support

- **Location**: Port Harcourt, Rivers State, Nigeria
- **Time**: November 10, 2025, 11:07 PM WAT
- **Founder**: [Your Name]
- **Email**: [your@email.com]
- **App**: [skwermkt.com](https://skwermkt.com)

---

**Skwermkt — Where Trust Meets Community**  
*Free. Fast. Fair. Built for Nigeria.*