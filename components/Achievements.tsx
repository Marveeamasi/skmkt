import { supabase } from '@/lib/supabase';
import { DbSupportAchieve, SupportAchieve } from '@/types';
import Image from 'next/image';
import { useEffect, useState } from 'react';

interface AchievementsProps {
  currentUserId: string | null | undefined;
  vendorId: string;
  vendorTitle: string;
  brandStyles: {
    heading: string;
    title: string;
    body_text: string;
    primary: string;
    button_text: string;
    accent: string;
  };
}

export default function Achievements({
  currentUserId,
  vendorId,
  vendorTitle,
  brandStyles,
}: AchievementsProps) {
  const [supports, setSupports] = useState<SupportAchieve[]>([]);
  const [groupBuyCount, setGroupBuyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const isOwner = currentUserId === vendorId;

  useEffect(() => {
    async function fetchAchievements() {
      // 1. Fetch supports GIVEN by this vendor (they supported others)
      const { data: supportData } = await supabase
        .from('supports')
        .select(`
          offer_title,
          offers!offer_id (
            media,
            users!vendor_id (title)
          )
        `)
        .eq('supporter_id', vendorId);

      // 2. Count completed group buys CREATED by this vendor
      const { data: groupData } = await supabase
        .from('group_buys')
        .select('id')
        .eq('creator_id', vendorId)
        .eq('status', 'complete');

      // 3. Format supports (safe array access)
      const formattedSupports: SupportAchieve[] = (supportData as DbSupportAchieve[] | null || []).map((s) => ({
        offer_title: s.offer_title,
        offer_media: s.offers[0]?.media ?? [],
        vendor_title: s.offers[0]?.users[0]?.title ?? 'Unknown Brand',
      }));

      setSupports(formattedSupports);
      setGroupBuyCount(groupData?.length ?? 0);
      setLoading(false);
    }

    fetchAchievements();
  }, [vendorId]);

  if (loading) return null;

  const hasSupports = supports.length > 0;
  const hasGroupBuys = groupBuyCount > 0;

  if (!isOwner && !hasSupports && !hasGroupBuys) return null;

  return (
    <section className="py-12">
      <div className="mb-12">
       
        {hasSupports ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {supports.map((s) => (
              <div
                key={`${s.offer_title}-${s.vendor_title}`}
                className="flex items-center gap-4 p-4 rounded-lg bg-[var(--light)] hover:shadow-md transition-shadow"
              >
                {s.offer_media[0]?.url ? (
                  <div className="w-16 h-16 rounded overflow-hidden flex-shrink-0">
                    <Image
                      src={s.offer_media[0].url}
                      alt={s.offer_title}
                      width={64}
                      height={64}
                      className="object-cover w-full h-full"
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 bg-gray-200 border-2 border-dashed rounded" />
                )}
                <div>
                  <p className="font-medium text-sm" style={{ color: brandStyles.body_text }}>
                    {vendorTitle}&apos;s <span className="font-bold">{s.offer_title}</span>
                  </p>
                  <p className="text-xs opacity-70">at {s.vendor_title}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center py-8 italic" style={{ color: brandStyles.body_text }}>
            {isOwner
              ? "Support other people's offers and show how much support you have rendered to the community"
              : 'greatness loading'}
          </p>
        )}
      </div>

      {/* === GROUP BUYS === */}
      <div className="text-center">
        <h3
          className="text-xl font-semibold mb-4"
          style={{ fontFamily: brandStyles.title, color: brandStyles.primary }}
        >
          Successful Group Buys Conducted
        </h3>
        <div
          className="inline-block px-8 py-4 rounded-full text-3xl font-bold"
          style={{
            background: brandStyles.accent,
          }}
        >
          {groupBuyCount}
        </div>
        {isOwner && groupBuyCount === 0 && (
          <p className="mt-4 text-sm" style={{ color: brandStyles.body_text }}>
            conduct a successful group buy so users can see your achievements
          </p>
        )}
      </div>
    </section>
  );
}