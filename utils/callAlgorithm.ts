import { supabase } from '@/lib/supabase'; 
import { logError } from './logError';

interface Contributor {
  id: string;
  event_id: string;
  offer_id: string;
  user_id: string;
  item_name: string;
  offer_price: number;
  contribution_amount: number;
  contribution_percentage: number;
  email: string;
  payment_reference: string;
  is_earner: boolean;
  created_at: string;
}

interface Offer {
  id: string;
  is_premium: boolean;
  price: number;
}

export async function callAlgorithm(eventId: string): Promise<{ contributor_id: string; score: number }[] | null> {
  try {
    const { data: contributors, error: contribError } = await supabase
      .from('contributors')
      .select('*')
      .eq('event_id', eventId)
      .eq('is_earner', false); // Only non-earners

    if (contribError || !contributors || contributors.length === 0) {
      logError(contribError, {context:'No contributors found for event:', eventId});
      return null;
    }
    const offerIds = [...new Set(contributors.map((c: Contributor) => c.offer_id))];
    const { data: offers, error: offersError } = await supabase
      .from('offers')
      .select('id, is_premium, price')
      .in('id', offerIds);

    if (offersError) {
      logError(offersError, {context:'Error fetching offers'});
      return null;
    }

    //  Map offers for quick lookup
    const offersMap = new Map(offers?.map((o: Offer) => [o.id, o]) || []);

    //  Calculate scores for each contributor
    const scoredContributors = contributors.map((contributor: Contributor) => {
      const offer = offersMap.get(contributor.offer_id);
      const isPremiumOffer = offer?.is_premium || false;
      const percentOfOfferPrice = contributor.contribution_amount / (contributor.offer_price || 1);
      const lowPriceFactor = 1 / (contributor.offer_price || 1); // Favor lower-priced offers

      // Scoring formula: (Premium boost) * (Contribution %) * (Low price factor)
      const score = (isPremiumOffer ? 1.5 : 1) * percentOfOfferPrice * lowPriceFactor;

      return {
        ...contributor,
        score,
      };
    });

    //  Determine number of winners based on pool size
    const totalPool = scoredContributors.reduce((sum, c) => sum + c.contribution_amount, 0);
    const appFee = totalPool * 0.13;
    const remainingPool = totalPool - appFee;
    const numWinners = Math.floor(remainingPool / scoredContributors[0]?.offer_price || 1); // Use first offer price as reference
    const actualWinnersCount = Math.min(numWinners, scoredContributors.length); // Can't exceed contributors

    if (actualWinnersCount === 0) {
      logError('No winners can be selected due to insufficient pool', {context: 'call algorithm'});
      return null;
    }

  const winners = weightedRandomSelect(scoredContributors, actualWinnersCount);

return winners.map((w) => ({
  contributor_id: w.id,
  score: w.score,
}));

  } catch (error) {
    logError(error, {context:'Algorithm execution error'});
    return null;
  }
}

// Weighted random selection function (generic)
function weightedRandomSelect<T extends { score: number }>(
  items: T[],
  count: number
): T[] {
  let totalWeight = items.reduce((sum, item) => sum + item.score, 0);
  const result: T[] = [];
  const availableItems = [...items];

  for (let i = 0; i < count; i++) {
    if (availableItems.length === 0) break;

    let random = Math.random() * totalWeight;
    let selectedIndex = -1;

    for (let j = 0; j < availableItems.length; j++) {
      random -= availableItems[j].score;
      if (random <= 0) {
        selectedIndex = j;
        break;
      }
    }

    if (selectedIndex === -1) {
      selectedIndex = Math.floor(Math.random() * availableItems.length);
    }

    const selected = availableItems.splice(selectedIndex, 1)[0];
    result.push(selected);
    totalWeight -= selected.score;
  }

  return result;
}
