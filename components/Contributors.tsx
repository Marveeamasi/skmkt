import { supabase } from '@/lib/supabase';
import { Contributor, DbSupportContribute } from '@/types';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { emailToName } from '../utils/charFormatter';

interface ContributorsProps {
  vendorId: string;
  currentUserId: string | null | undefined;
  brandStyles: {
    primary: string;
    accent: string;
    body_background: string;
    body_text: string;
    body: string;
    topbar_background: string;
    topbar_text: string;
    heading: string;
  };
}

export default function Contributors({
  vendorId,
  currentUserId,
  brandStyles,
}: ContributorsProps) {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchContributors() {
      const { data, error } = await supabase
        .from('supports')
        .select(`
          supporter_title,
          supporter_email,
          offer_title,
          users!supporter_id (banner),
          offers!offer_id (media)
        `)
        .eq('vendor_id', vendorId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching contributors:', error);
        setLoading(false);
        return;
      }

      const formatted: Contributor[] = (data as DbSupportContribute[]).map((s) => ({
        supporter_title: s.supporter_title,
        supporter_email: s.supporter_email,
        supporter_banner: s.users[0]?.banner ?? null,
        offer_title: s.offer_title,
        offer_media: s.offers[0]?.media ?? [],
      }));

      setContributors(formatted);
      setLoading(false);
    }

    fetchContributors();
  }, [vendorId]);

  const isOwner = currentUserId === vendorId;


  if (loading) return null;

  if (contributors.length === 0) {
    if (!isOwner) return null;
    return (
      <section className="py-16 text-center">
        <p
          className="text-lg"
          style={{ fontFamily: brandStyles.body, color: brandStyles.body_text }}
        >
          No supporters yet. Share your offers to grow your community!
        </p>
      </section>
    );
  }

  return (
    <section className="py-16">
      <h2
        className="text-3xl font-bold text-center mb-12"
        style={{ fontFamily: brandStyles.primary, color: brandStyles.primary }}
      >
        Trusted Supporters
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
        {contributors.map((c) => (
          <div
            key={`${c.supporter_email}-${c.offer_title}`}
            className="flex flex-col items-center text-center group cursor-pointer"
          >
            {/* Avatar */}
            <div className="relative w-24 h-24 mb-3 rounded-full overflow-hidden ring-4 ring-[var(--light)] group-hover:ring-[var(--primary)] transition-all">
              {c.supporter_banner?.url && (
                <Image
                  src={c.supporter_banner.url}
                  alt={c.supporter_title || c.supporter_email}
                  fill
                  className="object-cover"
                />
              )}
            </div>

            <p
              className="font-semibold text-sm"
              style={{ fontFamily: brandStyles.body, color: brandStyles.primary }}
            >
              {c.supporter_title || emailToName(c.supporter_email)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}