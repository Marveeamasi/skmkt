REATE TABLE public.categories (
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
CREATE TABLE public.group_buys (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL UNIQUE,
  creator_id uuid NOT NULL,
  num_members integer NOT NULL CHECK (num_members >= 2),
  price_per_member numeric NOT NULL CHECK (price_per_member > 0::numeric),
  currency text NOT NULL,
  status text NOT NULL DEFAULT 'open'::text CHECK (status = ANY (ARRAY['open'::text, 'complete'::text, 'cancelled'::text])),
  members_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT group_buys_pkey PRIMARY KEY (id),
  CONSTRAINT group_buys_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.offers(id),
  CONSTRAINT group_buys_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.users(id)
);
CREATE TABLE public.logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  message text NOT NULL,
  context jsonb,
  stack text,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT logs_pkey PRIMARY KEY (id)
);
CREATE TABLE public.loyalists_info (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  vendor_id uuid NOT NULL,
  loyalist_id uuid NOT NULL,
  loyalist_title text,
  loyalist_banner jsonb,
  updated_at timestamp with time zone DEFAULT now(),
  loyalist_email text,
  CONSTRAINT loyalists_info_pkey PRIMARY KEY (id),
  CONSTRAINT loyalists_info_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.users(id),
  CONSTRAINT loyalists_info_loyalist_id_fkey FOREIGN KEY (loyalist_id) REFERENCES public.users(id)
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
CREATE TABLE public.signed_contracts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL,
  item_id uuid NOT NULL,
  item_type text NOT NULL CHECK (item_type = ANY (ARRAY['offer'::text, 'need'::text])),
  buyer_id uuid NOT NULL,
  seller_id uuid NOT NULL,
  step text NOT NULL CHECK (step = ANY (ARRAY['buy'::text, 'offered'::text, 'bought'::text, 'report'::text])),
  amount numeric NOT NULL,
  currency text NOT NULL,
  complaint text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT signed_contracts_pkey PRIMARY KEY (id),
  CONSTRAINT signed_contracts_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES public.users(id),
  CONSTRAINT signed_contracts_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.users(id),
  CONSTRAINT signed_contracts_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES public.group_buys(id)
);
CREATE TABLE public.supports (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  offer_id uuid NOT NULL,
  supporter_id uuid NOT NULL,
  vendor_id uuid NOT NULL,
  amount numeric NOT NULL,
  percentage numeric NOT NULL CHECK (percentage >= 4::numeric AND percentage <= 29::numeric),
  offer_title text NOT NULL,
  offer_price numeric NOT NULL,
  supporter_title text,
  supporter_email text NOT NULL,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT supports_pkey PRIMARY KEY (id),
  CONSTRAINT supports_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.offers(id),
  CONSTRAINT supports_supporter_id_fkey FOREIGN KEY (supporter_id) REFERENCES public.users(id),
  CONSTRAINT supports_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.users(id)
);
CREATE TABLE public.user_insights (
  user_id uuid NOT NULL,
  recent_category text,
  recent_tags ARRAY,
  recent_location text,
  recent_price double precision,
  CONSTRAINT user_insights_pkey PRIMARY KEY (user_id),
  CONSTRAINT user_insights_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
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
CREATE TABLE public.visits_analytics (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  vendor_id uuid NOT NULL,
  visitor_ip text NOT NULL,
  country text,
  city text,
  region text,
  latitude double precision,
  longitude double precision,
  visitor_email text,
  visitor_title text,
  visit_timestamp timestamp with time zone DEFAULT now(),
  is_unique boolean DEFAULT true,
  CONSTRAINT visits_analytics_pkey PRIMARY KEY (id),
  CONSTRAINT visits_analytics_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.users(id)
);
CREATE TABLE public.wallet_transactions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  wallet_id uuid NOT NULL,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  transaction_type text NOT NULL,
  payment_reference text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending'::text,
  description text,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT wallet_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT wallet_transactions_wallet_id_fkey FOREIGN KEY (wallet_id) REFERENCES public.wallets(id),
  CONSTRAINT wallet_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
CREATE TABLE public.wallets (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  balance numeric NOT NULL DEFAULT 0,
  currency text NOT NULL,
  created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT wallets_pkey PRIMARY KEY (id),
  CONSTRAINT wallets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);