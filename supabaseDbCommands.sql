-- this file if for incase of migration and for u to see all thats in in the supabase

--all tables
CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  group_name text NOT NULL,
  services ARRAY DEFAULT '{}'::text[],
  products ARRAY DEFAULT '{}'::text[],
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);
CREATE TABLE public.comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  offerid uuid NOT NULL,
  userid uuid NOT NULL,
  comment text NOT NULL,
  createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT comments_pkey PRIMARY KEY (id),
  CONSTRAINT comments_offerid_fkey FOREIGN KEY (offerid) REFERENCES public.offers(id),
  CONSTRAINT comments_userid_fkey FOREIGN KEY (userid) REFERENCES public.users(id)
);
-- Create wallets table
CREATE TABLE public.wallets (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  balance numeric NOT NULL DEFAULT 0,
  currency text NOT NULL,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT wallets_pkey PRIMARY KEY (id),
  CONSTRAINT wallets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE
);

-- Create wallet_transactions table
CREATE TABLE public.wallet_transactions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  wallet_id uuid NOT NULL,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  transaction_type text NOT NULL, -- e.g., 'credit', 'debit'
  payment_reference text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending', -- e.g., 'pending', 'completed', 'failed'
  description text,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT wallet_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT wallet_transactions_wallet_id_fkey FOREIGN KEY (wallet_id) REFERENCES public.wallets(id) ON DELETE CASCADE,
  CONSTRAINT wallet_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE
);
CREATE TABLE public.contributors (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  event_id uuid NOT NULL,
  offer_id uuid NOT NULL,
  user_id uuid NOT NULL,
  item_name text NOT NULL,
  offer_price numeric NOT NULL,
  contribution_amount numeric NOT NULL,
  contribution_percentage numeric NOT NULL,
  email text NOT NULL,
  payment_reference text NOT NULL UNIQUE,
  is_earner boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT contributors_pkey PRIMARY KEY (id),
  CONSTRAINT contributors_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id),
  CONSTRAINT contributors_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.offers(id),
  CONSTRAINT contributors_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.events (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  open_date timestamp with time zone NOT NULL DEFAULT now(),
  close_date timestamp with time zone NOT NULL,
  status text NOT NULL DEFAULT 'open'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT events_pkey PRIMARY KEY (id)
);
CREATE TABLE public.logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  message text NOT NULL,
  context jsonb,
  stack text,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT logs_pkey PRIMARY KEY (id)
);
CREATE TABLE public.messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  senderid uuid NOT NULL,
  receiverid uuid NOT NULL,
  content text NOT NULL,
  createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  type text,
  itemid uuid NOT NULL,
  CONSTRAINT messages_pkey PRIMARY KEY (id),
  CONSTRAINT messages_senderid_fkey FOREIGN KEY (senderid) REFERENCES public.users(id),
  CONSTRAINT messages_receiverid_fkey FOREIGN KEY (receiverid) REFERENCES public.users(id)
);
CREATE TABLE public.needs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  customerid uuid NOT NULL,
  title text NOT NULL,
  description text,
  category text,
  price double precision,
  priceunit text,
  currency text,
  location text,
  createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  tags ARRAY,
  is_service boolean,
  CONSTRAINT needs_pkey PRIMARY KEY (id),
  CONSTRAINT needs_customerid_fkey FOREIGN KEY (customerid) REFERENCES public.users(id)
);
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  userid uuid NOT NULL,
  type text NOT NULL,
  itemid uuid,
  message text NOT NULL,
  isread boolean DEFAULT false,
  createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  senderid uuid,
  itemtype text,
  payment_reference text,
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_userid_fkey FOREIGN KEY (userid) REFERENCES public.users(id)
);
CREATE TABLE public.offers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  vendorid uuid NOT NULL,
  title text NOT NULL,
  description text,
  category text,
  price double precision,
  priceunit text,
  currency text,
  location text,
  media ARRAY,
  approvals ARRAY DEFAULT '{}'::uuid[],
  commentlength integer DEFAULT 0,
  createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  tags ARRAY,
  disapprovals ARRAY DEFAULT '{}'::uuid[],
  is_premium boolean DEFAULT false,
  premium_payment_ref text,
  old_price text,
  premium_features ARRAY DEFAULT '{}'::text[],
  is_service boolean,
  CONSTRAINT offers_pkey PRIMARY KEY (id),
  CONSTRAINT offers_vendorid_fkey FOREIGN KEY (vendorid) REFERENCES public.users(id)
);
CREATE TABLE public.testimonials (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  content text,
  image_url text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT testimonials_pkey PRIMARY KEY (id),
  CONSTRAINT testimonials_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.users (
  id uuid NOT NULL,
  email text NOT NULL UNIQUE,
  title text,
  banner jsonb,
  fonts jsonb,
  colors jsonb,
  about text,
  loyalists ARRAY DEFAULT '{}'::uuid[],
  offers ARRAY DEFAULT '{}'::uuid[],
  ispremium boolean DEFAULT false,
  country text,
  createdat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updatedat timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  hero jsonb,
  footer jsonb,
  otp text,
  interactions jsonb DEFAULT '{"recentTags": [], "recentPrice": null, "recentCategory": null, "recentCurrency": null, "recentLocation": null}'::jsonb,
  offerdisplay text,
  offerhover text,
  sub text,
  subbed boolean DEFAULT false,
  visits integer DEFAULT 0,
  sub_type text,
  sub_expiry timestamp with time zone,
  payment_status text DEFAULT 'pending'::text,
  payment_ref text,
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- Table to store visit analytics
CREATE TABLE visits_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  visitor_ip TEXT NOT NULL,
  country TEXT,
  city TEXT,
  region TEXT,
  latitude FLOAT,
  longitude FLOAT,
  visitor_email TEXT,
  visitor_title TEXT,
  visit_timestamp TIMESTAMPTZ DEFAULT NOW(),
  is_unique BOOLEAN DEFAULT TRUE
);

-- Table to store loyalists information
CREATE TABLE loyalists_info (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  loyalist_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  loyalist_title TEXT,
  loyalist_email TEXT,
  loyalist_banner JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_insights (
  user_id uuid PRIMARY KEY,
  recent_category text,
  recent_tags text[],
  recent_location text
);

--all functions
add_chat_to_need: BEGIN
  UPDATE public.needs
  SET chats = array_append(chats, chat_id)
  WHERE id = need_id;
END;

add_chat_to_offer: BEGIN
  UPDATE public.offers
  SET chats = array_append(chats, chat_id)
  WHERE id = offer_id;
END;

decrement_comment_length: BEGIN
  UPDATE public.offers
  SET commentlength = commentlength - 1
  WHERE id = offer_id;
END;

increment_comment_length: BEGIN
  UPDATE offers
  SET commentlength = commentlength + 1
  WHERE id = offer_id;
END;

update_updated_at_column: BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;

--all triggers
update_categories_updated_at: table:categories, function:update_updated_at_column, Events: before update, orientation:row

--all indexes
CREATE UNIQUE INDEX categories_pkey ON public.categories USING btree (id)
CREATE UNIQUE INDEX comments_pkey ON public.comments USING btree (id)
CREATE UNIQUE INDEX contributors_payment_reference_key ON public.contributors USING btree (payment_reference)
CREATE UNIQUE INDEX contributors_pkey ON public.contributors USING btree (id)
CREATE UNIQUE INDEX events_pkey ON public.events USING btree (id)
CREATE INDEX idx_comments_offerid ON public.comments USING btree (offerid)
CREATE INDEX idx_comments_userid ON public.comments USING btree (userid)
CREATE INDEX idx_messages_createdat ON public.messages USING btree (createdat)
CREATE INDEX idx_messages_receiverid ON public.messages USING btree (receiverid)
CREATE INDEX idx_messages_senderid ON public.messages USING btree (senderid)
CREATE INDEX idx_needs_category ON public.needs USING btree (category)
CREATE INDEX idx_needs_customerid ON public.needs USING btree (customerid)
CREATE INDEX idx_needs_location ON public.needs USING btree (location)
CREATE INDEX idx_needs_price ON public.needs USING btree (price)
CREATE INDEX idx_needs_tags ON public.needs USING gin (tags)
CREATE INDEX idx_notifications_createdat ON public.notifications USING btree (createdat)
CREATE INDEX idx_notifications_userid ON public.notifications USING btree (userid)
CREATE INDEX idx_offers_category ON public.offers USING btree (category)
CREATE INDEX idx_offers_location ON public.offers USING btree (location)
CREATE INDEX idx_offers_price ON public.offers USING btree (price)
CREATE INDEX idx_offers_tags ON public.offers USING gin (tags)
CREATE INDEX idx_offers_vendorid ON public.offers USING btree (vendorid)
CREATE INDEX idx_users_email ON public.users USING btree (email)
CREATE UNIQUE INDEX logs_pkey ON public.logs USING btree (id)
CREATE UNIQUE INDEX messages_pkey ON public.messages USING btree (id)
CREATE UNIQUE INDEX notifications_pkey ON public.notifications USING btree (id)
CREATE UNIQUE INDEX needs_pkey ON public.needs USING btree (id)
CREATE UNIQUE INDEX offers_pkey ON public.offers USING btree (id)
CREATE UNIQUE INDEX testimonials_pkey ON public.testimonials USING btree (id)
CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email)
CREATE UNIQUE INDEX users_pkey ON public.users USING btree (id) 

--all policies
Allow public uploads 1ps738_0: (bucket_id = 'media'::text)
Allow public uploads 1ps738_1: (bucket_id = 'media'::text)
Allow public uploads 1ps738_2: (bucket_id = 'media'::text)
Allow public uploads 1ps738_3: (bucket_id = 'media'::text)
alter policy "allow cat access" on "public"."categories" to public using (true) with check (true);
alter policy "allow access to comments" on "public"."comments" to public using (true) with check (true);
alter policy "allow contributions" on "public"."contributors" to public using (true) with check (true);
alter policy "allow events permission" on "public"."events" to public using (true) with check (true);
alter policy "allow_access" on "public"."logs" to public using (true) with check (true);
alter policy "allow access to message" on "public"."messages" to public using (true) with check (true);
alter policy "allow access to needs" on "public"."needs" to public using (true) with check (true);
alter policy "allow access to offers" on "public"."offers" to public using (true) with check (true);
alter policy "allow access" on "public"."testimonials" to public using (true) with check (true);
alter policy "allow access to users db" on "public"."users" to public using (true) with check (true);

CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON public.wallets USING btree (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS wallet_transactions_payment_reference_key ON public.wallet_transactions USING btree (payment_reference);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet_id ON public.wallet_transactions USING btree (wallet_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user_id ON public.wallet_transactions USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_created_at ON public.wallet_transactions USING btree (created_at);

CREATE OR REPLACE FUNCTION update_wallet_and_transaction(
  p_user_id uuid,
  p_wallet_id uuid,
  p_amount numeric,
  p_currency text,
  p_payment_reference text,
  p_description text
) RETURNS void AS $$
BEGIN
  -- Update wallet balance
  UPDATE public.wallets
  SET balance = balance + p_amount,
      updated_at = CURRENT_TIMESTAMP
  WHERE id = p_wallet_id AND user_id = p_user_id AND currency = p_currency;

  -- Insert transaction
  INSERT INTO public.wallet_transactions (
    wallet_id,
    user_id,
    amount,
    transaction_type,
    payment_reference,
    status,
    description,
    created_at
  ) VALUES (
    p_wallet_id,
    p_user_id,
    p_amount,
    'credit',
    p_payment_reference,
    'completed',
    p_description,
    CURRENT_TIMESTAMP
  );
END;
$$ LANGUAGE plpgsql;


-- DROP OLD TABLES
DROP TABLE IF EXISTS public.contributors CASCADE;
DROP TABLE IF EXISTS public.events CASCADE;

-- CREATE NEW SUPPORTS TABLE
CREATE TABLE public.supports (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  offer_id uuid NOT NULL,
  supporter_id uuid NOT NULL,
  vendor_id uuid NOT NULL,
  amount numeric NOT NULL,
  percentage numeric NOT NULL, -- 4 to 29
  offer_title text NOT NULL,
  offer_price numeric NOT NULL,
  supporter_title text,
  supporter_email text NOT NULL,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT supports_pkey PRIMARY KEY (id),
  CONSTRAINT supports_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.offers(id) ON DELETE CASCADE,
  CONSTRAINT supports_supporter_id_fkey FOREIGN KEY (supporter_id) REFERENCES public.users(id) ON DELETE CASCADE,
  CONSTRAINT supports_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.users(id) ON DELETE CASCADE,
  CONSTRAINT valid_percentage CHECK (percentage >= 4 AND percentage <= 29)
);

-- INDEXES FOR PERFORMANCE
CREATE INDEX idx_supports_created_at ON public.supports USING btree (created_at DESC);
CREATE INDEX idx_supports_supporter_id ON public.supports USING btree (supporter_id);
CREATE INDEX idx_supports_vendor_id ON public.supports USING btree (vendor_id);
CREATE INDEX idx_supports_offer_id ON public.supports USING btree (offer_id);


CREATE OR REPLACE FUNCTION public.support_offer_transaction(
  p_supporter_id uuid,
  p_vendor_id uuid,
  p_offer_id uuid,
  p_amount numeric,
  p_percentage numeric,
  p_offer_title text,
  p_offer_price numeric,
  p_supporter_title text,
  p_supporter_email text
) RETURNS void AS $$
DECLARE
  supporter_wallet_id uuid;
  vendor_wallet_id uuid;
BEGIN
  -- Get wallets
  SELECT id INTO supporter_wallet_id FROM wallets WHERE user_id = p_supporter_id;
  SELECT id INTO vendor_wallet_id FROM wallets WHERE user_id = p_vendor_id;

  -- Deduct from supporter
  UPDATE wallets
  SET balance = balance - p_amount, updated_at = NOW()
  WHERE id = supporter_wallet_id AND balance >= p_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Credit vendor
  UPDATE wallets
  SET balance = balance + p_amount, updated_at = NOW()
  WHERE id = vendor_wallet_id;

  -- Record support
  INSERT INTO supports (
    offer_id, supporter_id, vendor_id, amount, percentage,
    offer_title, offer_price, supporter_title, supporter_email
  ) VALUES (
    p_offer_id, p_supporter_id, p_vendor_id, p_amount, p_percentage,
    p_offer_title, p_offer_price, p_supporter_title, p_supporter_email
  );

  -- Insert transactions
  INSERT INTO wallet_transactions (wallet_id, user_id, amount, transaction_type, status, description, payment_reference)
  VALUES
    (supporter_wallet_id, p_supporter_id, p_amount, 'debit', 'completed', 'Support sent', 'support_' || gen_random_uuid()),
    (vendor_wallet_id, p_vendor_id, p_amount, 'credit', 'completed', 'Support received', 'support_' || gen_random_uuid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Table
CREATE TABLE public.signed_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL,               -- same for the whole deal
  item_id uuid NOT NULL,                   -- offer or need id
  item_type text NOT NULL CHECK (item_type IN ('offer','need')),
  buyer_id uuid NOT NULL REFERENCES public.users(id),
  seller_id uuid NOT NULL REFERENCES public.users(id),
  step text NOT NULL CHECK (step IN ('buy','offered','bought','report')),
  amount numeric NOT NULL,
  currency text NOT NULL,
  complaint text,
  created_at timestamptz DEFAULT now()
);

-- Indexes
CREATE INDEX idx_signed_contracts_contract_id ON public.signed_contracts(contract_id);
CREATE INDEX idx_signed_contracts_item_id    ON public.signed_contracts(item_id);

-- RPC (security definer)
CREATE OR REPLACE FUNCTION public.escrow_transaction(
  p_contract_id uuid,
  p_item_id uuid,
  p_item_type text,
  p_buyer_id uuid,
  p_seller_id uuid,
  p_amount numeric,
  p_currency text,
  p_step text
) RETURNS void AS $$
DECLARE
  buyer_wallet uuid;
  escrow_balance numeric;
BEGIN
  SELECT id INTO buyer_wallet FROM wallets WHERE user_id = p_buyer_id;
  IF NOT FOUND THEN RAISE 'buyer wallet missing'; END IF;

  -- deduct from buyer
  UPDATE wallets SET balance = balance - p_amount WHERE id = buyer_wallet AND balance >= p_amount;
  IF NOT FOUND THEN RAISE 'insufficient balance'; END IF;

  -- insert step
  INSERT INTO signed_contracts (contract_id, item_id, item_type, buyer_id, seller_id, step, amount, currency)
  VALUES (p_contract_id, p_item_id, p_item_type, p_buyer_id, p_seller_id, p_step, p_amount, p_currency);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Table for group buys (one active per offer at a time)
CREATE TABLE public.group_buys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL UNIQUE REFERENCES public.offers(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES public.users(id),
  num_members integer NOT NULL CHECK (num_members >= 2), -- Min 2 for group
  price_per_member numeric NOT NULL CHECK (price_per_member > 0),
  currency text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'complete', 'cancelled')),
  members_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_group_buys_offer_id ON public.group_buys(offer_id);
CREATE INDEX idx_group_buys_status ON public.group_buys(status);
CREATE INDEX idx_group_buys_creator_id ON public.group_buys(creator_id);

-- RPC to create group buy (deducts from creator if not owner, validates one active)
CREATE OR REPLACE FUNCTION public.create_group_buy(
  p_offer_id uuid,
  p_num_members integer,
  p_price_per_member numeric,
  p_currency text,
  p_creator_id uuid
) RETURNS uuid AS $$
DECLARE
  offer_vendor_id uuid;
  creator_wallet uuid;
  v_id uuid;
BEGIN
  -- Validate one active group buy
  IF EXISTS (SELECT 1 FROM group_buys WHERE offer_id = p_offer_id AND status = 'open') THEN
    RAISE EXCEPTION 'Active group buy already exists for this offer';
  END IF;

  -- Get offer vendor
  SELECT vendorid INTO offer_vendor_id FROM offers WHERE id = p_offer_id;
  IF NOT FOUND THEN RAISE 'Offer not found'; END IF;

  -- Insert group buy
  INSERT INTO group_buys (offer_id, creator_id, num_members, price_per_member, currency)
  VALUES (p_offer_id, p_creator_id, p_num_members, p_price_per_member, p_currency)
  RETURNING id INTO v_id;

  -- If creator is not vendor, deduct as first member
  IF p_creator_id != offer_vendor_id THEN
    SELECT id INTO creator_wallet FROM wallets WHERE user_id = p_creator_id;
    IF NOT FOUND THEN RAISE 'Creator wallet missing'; END IF;

    UPDATE wallets SET balance = balance - p_price_per_member WHERE id = creator_wallet AND balance >= p_price_per_member;
    IF NOT FOUND THEN RAISE 'Insufficient balance for creator'; END IF;

    UPDATE group_buys SET members_count = 1 WHERE id = v_id;
  END IF;

  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.join_group_buy(
  p_group_id uuid,
  p_user_id uuid,
  p_amount numeric,
  p_currency text
) RETURNS void AS $$
DECLARE
  group_data record;
  user_wallet uuid;
BEGIN
  SELECT * INTO group_data FROM group_buys WHERE id = p_group_id AND status = 'open';
  IF NOT FOUND THEN RAISE 'Group buy not found or closed'; END IF;

  IF group_data.members_count >= group_data.num_members THEN
    RAISE 'Group buy is full';
  END IF;

  IF EXISTS (
    SELECT 1 FROM signed_contracts
    WHERE contract_id = p_group_id
      AND buyer_id = p_user_id
      AND step = 'buy'
  ) THEN
    RAISE 'Already joined';
  END IF;

  SELECT id INTO user_wallet FROM wallets WHERE user_id = p_user_id;
  IF NOT FOUND THEN RAISE 'Wallet missing'; END IF;

  UPDATE wallets SET balance = balance - p_amount
  WHERE id = user_wallet AND balance >= p_amount;
  IF NOT FOUND THEN RAISE 'Insufficient balance'; END IF;

  -- Use group_buy.id as contract_id → links all members
  INSERT INTO signed_contracts (
    contract_id, item_id, item_type, buyer_id, seller_id,
    step, amount, currency
  ) VALUES (
    p_group_id, group_data.offer_id, 'offer', p_user_id,
    (SELECT vendorid FROM offers WHERE id = group_data.offer_id),
    'buy', p_amount, p_currency
  );

  UPDATE group_buys
  SET members_count = members_count + 1, updated_at = now()
  WHERE id = p_group_id;

  IF (SELECT members_count FROM group_buys WHERE id = p_group_id) >= group_data.num_members THEN
    UPDATE group_buys SET status = 'complete' WHERE id = p_group_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Refund wallet
CREATE OR REPLACE FUNCTION public.refund_wallet(
  p_user_id uuid,
  p_amount numeric,
  p_currency text,
  p_description text
) RETURNS void AS $$
DECLARE
  wallet_id uuid;
BEGIN
  SELECT id INTO wallet_id FROM wallets WHERE user_id = p_user_id;
  IF NOT FOUND THEN RAISE 'Wallet not found'; END IF;

  UPDATE wallets SET balance = balance + p_amount WHERE id = wallet_id;

  INSERT INTO wallet_transactions (wallet_id, user_id, amount, transaction_type, status, description, payment_reference)
  VALUES (wallet_id, p_user_id, p_amount, 'credit', 'completed', p_description, 'refund_' || gen_random_uuid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Decrement group members
CREATE OR REPLACE FUNCTION public.decrement_group_members(p_group_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE group_buys
  SET members_count = GREATEST(members_count - 1, 0),
      updated_at = now()
  WHERE id = p_group_id;

  -- Reopen if not full
  UPDATE group_buys
  SET status = 'open'
  WHERE id = p_group_id AND members_count < num_members AND status = 'complete';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

create index idx_signed_contracts_buyer_id on signed_contracts(buyer_id);

ALTER TABLE public.signed_contracts
ADD CONSTRAINT signed_contracts_contract_id_fkey
FOREIGN KEY (contract_id) REFERENCES public.group_buys(id) ON DELETE CASCADE;

-- One-time run in Supabase SQL editor
CREATE OR REPLACE FUNCTION public.make_offer_premium(
  p_offer_id uuid,
  p_user_id  uuid,
  p_feature  text,
  p_amount   numeric,
  p_currency text
) RETURNS void AS $$
DECLARE
  v_wallet_id uuid;
  v_ref       text;
  v_features  text[];
BEGIN
  -- 1. Get wallet
  SELECT id INTO v_wallet_id
  FROM wallets
  WHERE user_id = p_user_id AND currency = p_currency;

  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found'; END IF;

  -- 2. Deduct
  UPDATE wallets
  SET balance = balance - p_amount,
      updated_at = now()
  WHERE id = v_wallet_id AND balance >= p_amount;

  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient balance'; END IF;

  -- 3. Build unique payment reference
  v_ref := 'premium_' || gen_random_uuid();

  -- 4. Update offer
  SELECT premium_features INTO v_features
  FROM offers
  WHERE id = p_offer_id AND vendorid = p_user_id
  FOR UPDATE;                               -- lock row

  IF NOT FOUND THEN RAISE EXCEPTION 'Offer not found or not owned'; END IF;

  -- avoid duplicates
  IF NOT (v_features @> ARRAY[p_feature]) THEN
    v_features := v_features || p_feature;
  END IF;

  UPDATE offers
  SET is_premium = true,
      premium_features = v_features,
      premium_payment_ref = v_ref
  WHERE id = p_offer_id;

  -- 5. Log transaction
  INSERT INTO wallet_transactions (
    wallet_id, user_id, amount, transaction_type,
    payment_reference, status, description, created_at
  ) VALUES (
    v_wallet_id, p_user_id, p_amount, 'debit',
    v_ref, 'completed',
    'Premium feature: '||p_feature,
    now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Run once in Supabase SQL editor
CREATE OR REPLACE FUNCTION public.make_user_vip(
  p_user_id    uuid,
  p_sub_type   text,        -- '24h' | '3d' | 'week'
  p_amount     numeric,
  p_currency   text
) RETURNS void AS $$
DECLARE
  v_wallet_id uuid;
  v_ref       text;
  v_expiry    timestamptz;
BEGIN
  ----------------------------------------------------------------
  -- 1. Validate subscription type & calculate expiry
  ----------------------------------------------------------------
  IF p_sub_type NOT IN ('24h','3d','week') THEN
    RAISE EXCEPTION 'Invalid subscription type';
  END IF;

  v_expiry := CASE p_sub_type
    WHEN '24h'  THEN now() + interval '24 hours'
    WHEN '3d'   THEN now() + interval '3 days'
    WHEN 'week' THEN now() + interval '7 days'
  END;

  ----------------------------------------------------------------
  -- 2. Get wallet (must exist & match currency)
  ----------------------------------------------------------------
  SELECT id INTO v_wallet_id
  FROM wallets
  WHERE user_id = p_user_id AND currency = p_currency;

  IF NOT FOUND THEN RAISE EXCEPTION 'Wallet not found for currency %', p_currency; END IF;

  ----------------------------------------------------------------
  -- 3. Deduct from wallet (check balance)
  ----------------------------------------------------------------
  UPDATE wallets
  SET balance = balance - p_amount,
      updated_at = now()
  WHERE id = v_wallet_id AND balance >= p_amount;

  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient balance'; END IF;

  ----------------------------------------------------------------
  -- 4. Generate unique payment reference
  ----------------------------------------------------------------
  v_ref := 'vip_' || gen_random_uuid();

  ----------------------------------------------------------------
  -- 5. Update user (only if not already active with same or better)
  ----------------------------------------------------------------
  UPDATE public.users
  SET
    ispremium = true,
    subbed = true,
    sub_type = p_sub_type,
    sub_expiry = v_expiry,
    payment_status = 'paid',
    payment_ref = v_ref,
    updatedat = now()
  WHERE id = p_user_id
    AND (
      sub_expiry IS NULL OR
      sub_expiry < now() OR
      sub_type != p_sub_type  -- allow upgrade/downgrade
    );

  IF NOT FOUND THEN
    -- User already has active VIP → refund
    PERFORM refund_wallet(p_user_id, p_amount, p_currency, 'VIP already active');
    RAISE EXCEPTION 'You already have an active VIP subscription';
  END IF;

  ----------------------------------------------------------------
  -- 6. Log transaction
  ----------------------------------------------------------------
  INSERT INTO wallet_transactions (
    wallet_id, user_id, amount, transaction_type,
    payment_reference, status, description, created_at
  ) VALUES (
    v_wallet_id, p_user_id, p_amount, 'debit',
    v_ref, 'completed',
    'VIP subscription: '||p_sub_type,
    now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;