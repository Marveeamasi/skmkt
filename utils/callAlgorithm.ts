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
    // Fetch contributors
    const { data: contributors, error: contribError } = await supabase
      .from('contributors')
      .select('*')
      .eq('event_id', eventId)
      .eq('is_earner', false);

    if (contribError || !contributors || contributors.length === 0) {
      logError(contribError, { context: 'No contributors found for event:', eventId });
      return null;
    }

    // Fetch offers
    const offerIds = [...new Set(contributors.map((c: Contributor) => c.offer_id))];
    const { data: offers, error: offersError } = await supabase
      .from('offers')
      .select('id, is_premium, price')
      .in('id', offerIds);

    if (offersError) {
      logError(offersError, { context: 'Error fetching offers' });
      return null;
    }

    // Map offers for quick lookup
    const offersMap = new Map(offers?.map((o: Offer) => [o.id, o]) || []);

    // Calculate scores and support ratios
    const scoredContributors = contributors.map((contributor: Contributor) => {
      const offer = offersMap.get(contributor.offer_id);
      const isPremiumOffer = offer?.is_premium || false;
      const percentOfOfferPrice = contributor.contribution_amount / (contributor.offer_price || 1);
      const lowPriceFactor = 1 / (contributor.offer_price || 1);
      const score = (isPremiumOffer ? 1.5 : 1) * percentOfOfferPrice * lowPriceFactor;

      return {
        ...contributor,
        score,
        supportRatio: percentOfOfferPrice,
        isPremium: isPremiumOffer,
      };
    });

    // Calculate net pool
    const totalPool = scoredContributors.reduce((sum, c) => sum + c.contribution_amount, 0);
    const appFee = totalPool * 0.13;
    const netPool = totalPool - appFee;

    // Step 1: Divide by offer price (95% lowest, 5% random)
    const sortedByPrice = [...scoredContributors].sort((a, b) => a.offer_price - b.offer_price);
    const priceCutoff = Math.floor(sortedByPrice.length * 0.95);
    const lowestPriceContributors = sortedByPrice.slice(0, priceCutoff);
    const randomPriceContributors = weightedRandomSelect(sortedByPrice.slice(priceCutoff), Math.ceil(sortedByPrice.length * 0.05));

    // Step 2: From lowest price, divide by support ratio (95% highest, 5% random)
    const sortedBySupportRatio = [...lowestPriceContributors].sort((a, b) => b.supportRatio - a.supportRatio);
    const supportRatioCutoff = Math.floor(sortedBySupportRatio.length * 0.95);
    const highSupportRatioContributors = sortedBySupportRatio.slice(0, supportRatioCutoff);
    const randomSupportRatioContributors = weightedRandomSelect(
      sortedBySupportRatio.slice(supportRatioCutoff),
      Math.ceil(sortedBySupportRatio.length * 0.05)
    );

    // Step 3: From high support ratio, divide by premium status (95% premium, 5% random)
    const premiumContributors = highSupportRatioContributors.filter(c => c.isPremium);
    const nonPremiumContributors = highSupportRatioContributors.filter(c => !c.isPremium);
    const premiumCutoff = Math.floor(premiumContributors.length * 0.95);
    const finalPremiumContributors = premiumContributors.slice(0, premiumCutoff);
    const randomPremiumContributors = weightedRandomSelect(
      [...premiumContributors.slice(premiumCutoff), ...nonPremiumContributors],
      Math.ceil(highSupportRatioContributors.length * 0.05)
    );

    // Combine candidate pool: 95% premium + all 5% random groups
    const candidatePool = [
      ...finalPremiumContributors,
      ...randomPriceContributors,
      ...randomSupportRatioContributors,
      ...randomPremiumContributors,
    ];

    // Step 4: Select winners from candidate pool whose offer prices can be covered
    let remainingPool = netPool;
    const winners: typeof scoredContributors = [];
    const sortedCandidates = [...candidatePool].sort((a, b) => b.score - a.score); // Favor high scores

    for (const candidate of sortedCandidates) {
      if (remainingPool >= candidate.offer_price) {
        winners.push(candidate);
        remainingPool -= candidate.offer_price;
      }
    }

    // Step 5: Fallback if no winners can be selected
    if (winners.length === 0 && remainingPool > 0) {
      const affordableContributors = scoredContributors
        .filter(c => c.offer_price <= remainingPool)
        .sort((a, b) => a.offer_price - b.offer_price); // Prioritize lowest offer prices
      if (affordableContributors.length > 0) {
        const numWinners = Math.min(
          Math.floor(remainingPool / affordableContributors[0].offer_price),
          affordableContributors.length
        );
        winners.push(...weightedRandomSelect(affordableContributors, numWinners));
      }
    }

    if (winners.length === 0) {
      logError('No winners can be selected due to insufficient pool', { context: 'call algorithm' });
      return null;
    }

    return winners.map(w => ({
      contributor_id: w.id,
      score: w.score,
    }));

  } catch (error) {
    logError(error, { context: 'Algorithm execution error' });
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