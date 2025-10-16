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
  loyalist_banner JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS) for visits_analytics
ALTER TABLE visits_analytics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow vendor to view their own analytics" ON visits_analytics
  FOR SELECT
  USING (vendor_id = auth.uid());
CREATE POLICY "Allow vendor to insert analytics" ON visits_analytics
  FOR INSERT
  WITH CHECK (vendor_id = auth.uid());

-- Enable Row Level Security (RLS) for loyalists_info
ALTER TABLE loyalists_info ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow vendor to view their own loyalists" ON loyalists_info
  FOR SELECT
  USING (vendor_id = auth.uid());
CREATE POLICY "Allow vendor to manage loyalists" ON loyalists_info
  FOR ALL
  WITH CHECK (vendor_id = auth.uid());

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


--all edge functions
https://mzdhnlkrzxqegwslvbqh.supabase.co/functions/v1/paystack-webhook: 
-- import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
-- import { createHmac } from 'https://deno.land/std@0.224.0/crypto/mod.ts';
-- import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
-- const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
-- const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
-- const paystackSecret = Deno.env.get('PAYSTACK_SECRET_KEY') ?? '';
-- const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
-- serve(async (req)=>{
--   try {
--     if (req.method !== 'POST') {
--       return new Response(JSON.stringify({
--         error: 'Method not allowed'
--       }), {
--         status: 405,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     const body = await req.text();
--     const signature = req.headers.get('x-paystack-signature');
--     if (!paystackSecret) {
--       console.error('PAYSTACK_SECRET_KEY is not set');
--       return new Response(JSON.stringify({
--         error: 'Server configuration error'
--       }), {
--         status: 500,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     // Verify signature
--     const hash = createHmac('sha512', paystackSecret).update(body).digest('hex');
--     if (hash !== signature) {
--       return new Response(JSON.stringify({
--         error: 'Invalid signature'
--       }), {
--         status: 401,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     const event = JSON.parse(body);
--     if (event.event !== 'charge.success') {
--       return new Response(JSON.stringify({
--         status: 'ignored'
--       }), {
--         status: 200,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     const { reference, metadata, amount } = event.data;
--     const { user_id: userId, offer_id: offerId, sub_type: subType, premium_feature: premiumFeature, contribution_percentage: contributionPercentage, contribution_amount: contributionAmount } = metadata;
--     // Patronization payment logic
--     if (offerId && contributionPercentage && contributionAmount) {
--       // Idempotency check for contributor
--       const { data: existingContributor } = await supabase.from('contributors').select('payment_reference').eq('payment_reference', reference).single();
--       if (existingContributor) {
--         console.log('Webhook: Patronization transaction already processed');
--         return new Response(JSON.stringify({
--           status: 'already_processed'
--         }), {
--           status: 200,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Verify payment amount
--       const expectedAmount = contributionAmount * 100; // Convert to kobo/cents
--       if (amount !== expectedAmount) {
--         console.error('Payment amount mismatch', {
--           expectedAmount,
--           actualAmount: amount
--         });
--         return new Response(JSON.stringify({
--           error: 'Payment amount mismatch'
--         }), {
--           status: 400,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Fetch offer details
--       const { data: offer, error: offerError } = await supabase.from('offers').select('title, price').eq('id', offerId).single();
--       if (offerError || !offer) {
--         console.error('Offer not found', {
--           offerId,
--           error: offerError
--         });
--         return new Response(JSON.stringify({
--           error: 'Offer not found'
--         }), {
--           status: 404,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Fetch user email
--       const { data: user, error: userError } = await supabase.from('users').select('email').eq('id', userId).single();
--       if (userError || !user) {
--         console.error('User not found', {
--           userId,
--           error: userError
--         });
--         return new Response(JSON.stringify({
--           error: 'User not found'
--         }), {
--           status: 404,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Find or create an open event
--       let { data: openEvent, error: eventError } = await supabase.from('events').select('id').eq('status', 'open').single();
--       if (eventError || !openEvent) {
--         const openDate = new Date();
--         const closeDate = new Date(openDate.getTime() + 2 * 24 * 60 * 60 * 1000); // 2 days later
--         const { data: newEvent, error: newEventError } = await supabase.from('events').insert([
--           {
--             open_date: openDate.toISOString(),
--             close_date: closeDate.toISOString(),
--             status: 'open'
--           }
--         ]).select('id').single();
--         if (newEventError || !newEvent) {
--           console.error('Failed to create event', {
--             error: newEventError
--           });
--           return new Response(JSON.stringify({
--             error: 'Failed to create event'
--           }), {
--             status: 500,
--             headers: {
--               'Content-Type': 'application/json'
--             }
--           });
--         }
--         openEvent = newEvent;
--       }
--       // Add contributor
--       const { error: contributorError } = await supabase.from('contributors').insert([
--         {
--           event_id: openEvent.id,
--           offer_id: offerId,
--           user_id: userId,
--           item_name: offer.title,
--           offer_price: offer.price,
--           contribution_amount: contributionAmount,
--           contribution_percentage: contributionPercentage,
--           email: user.email,
--           payment_reference: reference
--         }
--       ]);
--       if (contributorError) {
--         console.error('Failed to add contributor', {
--           error: contributorError
--         });
--         return new Response(JSON.stringify({
--           error: 'Failed to record patronage'
--         }), {
--           status: 500,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Idempotency check for notification
--       const { data: existingNotification } = await supabase.from('notifications').select('id').eq('payment_reference', reference).single();
--       if (existingNotification) {
--         console.log('Webhook: Welcome notification already created');
--       } else {
--         // Create welcome notification
--         const notification = {
--           userid: userId,
--           type: 'welcome',
--           message: `Thank you for your contribution to "${offer.title}"! We're thrilled to have you participate in this event. Check out the live event to see other contributors or sit tight to see if you're one of the lucky earners. What a great day!`,
--           isread: false,
--           createdat: new Date().toISOString(),
--           payment_reference: reference
--         };
--         const { error: notificationError } = await supabase.from('notifications').insert([
--           notification
--         ]);
--         if (notificationError) {
--           console.error('Failed to create welcome notification', {
--             error: notificationError
--           });
--         // Log error but don't fail the request
--         }
--       }
--       return new Response(JSON.stringify({
--         status: 'success'
--       }), {
--         status: 200,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     // Existing VIP subscription logic
--     if (userId && subType) {
--       // Idempotency check
--       const { data: existingUser } = await supabase.from('users').select('payment_ref').eq('id', userId).single();
--       if (existingUser && existingUser.payment_ref === reference) {
--         console.log('Webhook: VIP transaction already processed');
--         return new Response(JSON.stringify({
--           status: 'already_processed'
--         }), {
--           status: 200,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Expiry calculation
--       let expiry;
--       if (subType === '24h') expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
--       else if (subType === '3d') expiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
--       else if (subType === 'week') expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
--       else {
--         return new Response(JSON.stringify({
--           error: 'Invalid subscription type'
--         }), {
--           status: 400,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Update user
--       const { error: userError } = await supabase.from('users').update({
--         ispremium: true,
--         subbed: true,
--         sub_type: subType,
--         sub_expiry: expiry,
--         payment_status: 'paid',
--         payment_ref: reference
--       }).eq('id', userId);
--       if (userError) {
--         console.error('Supabase user update error:', userError);
--         return new Response(JSON.stringify({
--           error: 'Database update failed'
--         }), {
--           status: 500,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       return new Response(JSON.stringify({
--         status: 'success'
--       }), {
--         status: 200,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     // Existing Offer premium feature logic
--     if (offerId && premiumFeature) {
--       // Idempotency check
--       const { data: existingOffer } = await supabase.from('offers').select('premium_payment_ref').eq('id', offerId).eq('vendorid', userId).single();
--       if (existingOffer && existingOffer.premium_payment_ref === reference) {
--         console.log('Webhook: Offer transaction already processed');
--         return new Response(JSON.stringify({
--           status: 'already_processed'
--         }), {
--           status: 200,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Fetch current offer
--       const { data: currentOffer, error: fetchError } = await supabase.from('offers').select('premium_features').eq('id', offerId).eq('vendorid', userId).single();
--       if (fetchError || !currentOffer) {
--         console.error('Failed to fetch offer:', fetchError);
--         return new Response(JSON.stringify({
--           error: 'Offer not found'
--         }), {
--           status: 404,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       // Construct new features
--       const premiumFeaturesArray = Array.isArray(currentOffer.premium_features) ? [
--         ...currentOffer.premium_features
--       ] : [];
--       if (premiumFeature === 'alert on relevant needs' && !premiumFeaturesArray.includes(premiumFeature)) {
--         premiumFeaturesArray.push(premiumFeature);
--       }
--       // Update offer
--       const { error: offerError } = await supabase.from('offers').update({
--         is_premium: true,
--         premium_features: premiumFeaturesArray,
--         premium_payment_ref: reference
--       }).eq('id', offerId).eq('vendorid', userId);
--       if (offerError) {
--         console.error('Supabase offer update error:', offerError);
--         return new Response(JSON.stringify({
--           error: 'Database update failed'
--         }), {
--           status: 500,
--           headers: {
--             'Content-Type': 'application/json'
--           }
--         });
--       }
--       return new Response(JSON.stringify({
--         status: 'success'
--       }), {
--         status: 200,
--         headers: {
--           'Content-Type': 'application/json'
--         }
--       });
--     }
--     console.log('Webhook: Unknown event metadata', metadata);
--     return new Response(JSON.stringify({
--       status: 'ignored'
--     }), {
--       status: 200,
--       headers: {
--         'Content-Type': 'application/json'
--       }
--     });
--   } catch (error) {
--     console.error('Webhook error:', error);
--     return new Response(JSON.stringify({
--       error: 'Server error'
--     }), {
--       status: 500,
--       headers: {
--         'Content-Type': 'application/json'
--       }
--     });
--   }
-- });
