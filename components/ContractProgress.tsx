'use client';

import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { supabase } from '@/lib/supabase';
import moment from 'moment';
import { MdPayment, MdLocalShipping, MdDone, MdReport } from 'react-icons/md';

interface ContractStep {
  step: 'buy' | 'offered' | 'bought' | 'report';
  created_at: string;
  complaint?: string | null;
}

interface ContractProgressProps {
  itemId: string;
  buyerId: string;
  sellerId: string;
}

export default function ContractProgress({ itemId, buyerId, sellerId }: ContractProgressProps) {
  const { data: steps = [] } = useSupabaseQuery<ContractStep[]>(
    `contract-progress:${itemId}:${buyerId}:${sellerId}`,
    async () => {
      const { data, error } = await supabase
        .from('signed_contracts')
        .select('step, created_at, complaint')
        .eq('item_id', itemId)
        .eq('buyer_id', buyerId)
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!itemId && !!buyerId && !!sellerId,
      subscription: {
        table: 'signed_contracts',
        event: 'INSERT',
        filter: `item_id=eq.${itemId},buyer_id=eq.${buyerId},seller_id=eq.${sellerId}`,
      },
    }
  );

  if (steps.length === 0) return null;

  const icons = {
    buy: <MdPayment className="text-[var(--primary)]" />,
    offered: <MdLocalShipping className="text-[var(--primary)]" />,
    bought: <MdDone className="text-[var(--primary)]" />,
    report: <MdReport className="text-[var(--danger)]" />,
  } as const;

  const labels = {
    buy: 'Payment Sent to Escrow',
    offered: 'Marked as Delivered',
    bought: 'Confirmed Receipt',
    report: 'Issue Reported',
  } as const;

  return (
    <div className="border-t border-[var(--light)] bg-[var(--white)] rounded-lg mt-4 pt-4">
      <h4 className="text-sm font-semibold text-[var(--primary)] mb-3">Contract Progress</h4>
      <div className="space-y-2">
        {steps.map((s, i) => (
          <div key={i} className="flex items-start gap-2 text-xs">
            <div className="mt-0.5">{icons[s.step]}</div>
            <div className="flex-1">
              <p className="font-medium">{labels[s.step]}</p>
              <p className="text-[var(--dark)]">{moment(s.created_at).fromNow()}</p>
              {s.complaint && <p className="text-[var(--danger)] mt-1 italic">&quot;{s.complaint}&quot;</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}