//  PROMPT:
// (1) In the worst-case scenario, the calculateMinParticipants function returns 21 for 20% app commission and min stake of 6%
// (2) In the normal average-case scenario (everyone at the 6% min), it still returns 21. If participants stake more on average, use: ceil(1 / (0.8 * averageStakeFraction)). Examples: 25% -> 5, 20% -> 7.
// (3) For the smallest realistic item price (P = 1) with everyone staking min and minParticipants = 21, app revenue ≈ 0.26

// To be on the winning side and make the algorithm favor you:
// (1)Stake 44% of your item’s price to maximize your weight.  
// (2)Choose lower-priced items to increase affordability and weight. 
// (3)If possible, join rounds with fewer participants to reduce competition. 
// (4)Ensure your stake is valid (6–44%) to avoid rejection.
// note that if no winner , then there is a refund for everyone who participated but 3%-5% deducted based payment fees charges (still wondering on the payment solution to use cus i am a nigerian and my app supports any country to use, some might want to pay in naira or dollars or more , i just need most cost free service to use. nigerians might want to use this more too, but still for all countries, just looking at lower price rate or even frees solutions)

// Define the Participant interface with additional fields for itemid and vendorid
interface Participant {
  id: string;
  userid: string;
  stake: number;     // original stake amount (not percentage)
  itemprice: number; // price of the item
  itemid: string;
  vendorid: string;
}

// Define the StakeResult interface with additional fields for starttime and endtime
interface StakeResult {
  winners: Participant[];
  message: string;
  pool: number; // The total net pool (80% of all stakes) used for the game
  apprevenue: number; // The app's revenue, which includes the initial 20% commission plus remainder
  remainder: number; // leftover amount after paying winners (>= 0)
  starttime: string;
  endtime: string;
}

// Helper function to calculate the minimum number of participants needed
// This assumes everyone stakes the minimum fraction (6% of their own item price).
function calculateMinParticipants(itemprices: number[]): number {
  const minItemPrice = Math.min(...itemprices);
  const minStake = 0.06 * minItemPrice; // Minimum stake is 6% of cheapest item
  const netMinStake = 0.80 * minStake; // Net after 20% commission
  return Math.ceil(minItemPrice / netMinStake); // Ceiling to ensure coverage
}

// Generic weighted random index selector (weights may sum to anything)
function weightedRandomIndex(weights: number[]): number {
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return -1;
  const r = Math.random() * total;
  let cum = 0;
  for (let i = 0; i < weights.length; i++) {
    cum += weights[i];
    if (r < cum) return i;
  }
  return weights.length - 1;
}

export function runStakeAlgorithm(participants: Participant[], starttime: string): StakeResult {

  const endtimeNow = () => new Date().toISOString();

  if (participants.length === 0) {
    return { winners: [], message: 'No participants provided.', pool: 0, apprevenue: 0, remainder: 0, starttime, endtime: endtimeNow() };
  }

  for (const p of participants) {
    if (p.stake < 0.06 * p.itemprice || p.stake > 0.44 * p.itemprice) {
      return {
        winners: [],
        message: `Invalid stake for participant ${p.id}: must be 6%-44% of ${p.itemprice}.`,
        pool: 0,
        apprevenue: 0,
        remainder: 0,
        starttime,
        endtime: endtimeNow(),
      };
    }
  }

  const itemprices = participants.map(p => p.itemprice);
  const minParticipants = calculateMinParticipants(itemprices);
  if (participants.length < minParticipants) {
    return {
      winners: [],
      message: `Not enough participants to stake (need at least ${minParticipants}).`,
      pool: 0,
      apprevenue: 0,
      remainder: 0,
      starttime,
      endtime: endtimeNow(),
    };
  }

  const initialApprevenue = participants.reduce((sum, p) => sum + 0.2 * p.stake, 0);

  const netParticipants = participants.map(p => ({
    id: p.id,
    stake: 0.8 * p.stake,
    itemprice: p.itemprice,
  }));

  const originalPool = netParticipants.reduce((sum, p) => sum + p.stake, 0);
  let pool = originalPool;

  // Single participant check
  if (participants.length === 1) {
    const netP = netParticipants[0];
    const originalP = participants[0];
    if (pool >= netP.itemprice) {
      return {
        winners: [originalP],
        message: 'Single participant with sufficient stake.',
        pool: originalPool,
        apprevenue: initialApprevenue + (pool - netP.itemprice),
        remainder: pool - netP.itemprice,
        starttime,
        endtime: endtimeNow(),
      };
    } else {
      return {
        winners: [],
        message: 'Insufficient pool for the single participant\'s item.',
        pool: originalPool,
        apprevenue: initialApprevenue,
        remainder: originalPool,
        starttime,
        endtime: endtimeNow(),
      };
    }
  }

  const minItemPrice = Math.min(...itemprices);
  if (pool < minItemPrice) {
    return {
      winners: [],
      message: 'Pool insufficient to cover any item.',
      pool: originalPool,
      apprevenue: initialApprevenue,
      remainder: originalPool,
      starttime,
      endtime: endtimeNow(),
    };
  }

  // 🚨 Updated buildCandidateGroups
  function buildCandidateGroups(remaining: { id: string; stake: number; itemprice: number }[]) {
    if (remaining.length === 0) {
      return {
        cheapHighRatio: [] as typeof remaining,
        expensiveHighRatio: [] as typeof remaining,
        cheapLowRatio: [] as typeof remaining,
      };
    }

    const sortedByRatioDesc = [...remaining].sort((a, b) => (b.stake / b.itemprice) - (a.stake / a.itemprice));
    const half = Math.ceil(remaining.length / 2);
    const highRatio = sortedByRatioDesc.slice(0, half);
    const lowRatio = sortedByRatioDesc.slice(half);

    let cheapHighRatio: typeof remaining = [];
    if (highRatio.length > 0) {
      const minPriceHigh = Math.min(...highRatio.map(p => p.itemprice));
      const cheapHigh = highRatio.filter(p => p.itemprice === minPriceHigh);
      cheapHighRatio = cheapHigh.sort((a, b) => (b.stake / b.itemprice) - (a.stake / a.itemprice));
    }

    let expensiveHighRatio: typeof remaining = [];
    if (highRatio.length > 0) {
      const sortedHighByPriceAsc = [...highRatio].sort((a, b) => a.itemprice - b.itemprice);
      const expensiveThresholdIndex = Math.floor(0.75 * highRatio.length);
      const expensiveThreshold = sortedHighByPriceAsc[expensiveThresholdIndex]?.itemprice ?? sortedHighByPriceAsc[sortedHighByPriceAsc.length - 1].itemprice;
      const expensiveGroup = highRatio.filter(r => r.itemprice >= expensiveThreshold);
      expensiveHighRatio = expensiveGroup.sort((a, b) => (b.stake / b.itemprice) - (a.stake / a.itemprice));
    }

    let cheapLowRatio: typeof remaining = [];
    if (lowRatio.length > 0) {
      const minPriceLow = Math.min(...lowRatio.map(p => p.itemprice));
      const cheapLow = lowRatio.filter(p => p.itemprice === minPriceLow);
      cheapLowRatio = cheapLow.sort((a, b) => (a.stake / a.itemprice) - (b.stake / a.itemprice));
    }

    return { cheapHighRatio, expensiveHighRatio, cheapLowRatio };
  }

  let remainingParticipants = [...netParticipants];
  const winners: Participant[] = [];

  while (remainingParticipants.length > 0) {
    const nextMinPrice = Math.min(...remainingParticipants.map(p => p.itemprice));
    if (pool < nextMinPrice) break;

    const { cheapHighRatio, expensiveHighRatio, cheapLowRatio } = buildCandidateGroups(remainingParticipants);

    const categories: { name: 'cheapHighRatio' | 'cheapLowRatio' | 'expensiveHighRatio'; weight: number }[] = [];
    if (cheapHighRatio.length > 0) categories.push({ name: 'cheapHighRatio', weight: 0.8 });
    if (cheapLowRatio.length > 0) categories.push({ name: 'cheapLowRatio', weight: 0.15 });
    if (expensiveHighRatio.length > 0) categories.push({ name: 'expensiveHighRatio', weight: 0.05 });

    if (categories.length === 0) break;

    const totalCatWeight = categories.reduce((s, c) => s + c.weight, 0);
    const normalizedWeights = categories.map(c => c.weight / totalCatWeight);

    const catIndex = weightedRandomIndex(normalizedWeights);
    if (catIndex === -1) break;
    const chosenCategory = categories[catIndex].name;

    let candidate: { id: string; stake: number; itemprice: number } | null = null;

    let group: typeof remainingParticipants = [];
    if (chosenCategory === 'cheapHighRatio') {
      group = cheapHighRatio;
      const weights = group.map(p => Math.pow(p.stake / p.itemprice, 2));
      const pickIdx = weightedRandomIndex(weights);
      if (pickIdx >= 0) candidate = group[pickIdx];
    } else if (chosenCategory === 'expensiveHighRatio') {
      group = expensiveHighRatio;
      const weights = group.map(p => Math.pow(p.stake / p.itemprice, 2));
      const pickIdx = weightedRandomIndex(weights);
      if (pickIdx >= 0) candidate = group[pickIdx];
    } else if (chosenCategory === 'cheapLowRatio') {
      group = cheapLowRatio;
      const weights = group.map(p => Math.pow(p.itemprice / p.stake, 2));
      const pickIdx = weightedRandomIndex(weights);
      if (pickIdx >= 0) candidate = group[pickIdx];
    }

    if (!candidate) {
      const affordable = remainingParticipants.find(p => p.itemprice <= pool);
      if (!affordable) break;
      const tooExpensiveIdx = remainingParticipants.findIndex(p => p.itemprice > pool);
      if (tooExpensiveIdx >= 0) remainingParticipants.splice(tooExpensiveIdx, 1);
      continue;
    }

    if (candidate.itemprice > pool) {
      remainingParticipants = remainingParticipants.filter(p => p.id !== candidate!.id);
      continue;
    }

    const originalParticipant = participants.find(p => p.id === candidate!.id)!;
    winners.push(originalParticipant);
    pool -= candidate!.itemprice;
    remainingParticipants = remainingParticipants.filter(p => p.id !== candidate!.id);
  }

  if (winners.length === 0 && participants.length > 0) {
    const cheapestNet = netParticipants.reduce((min, p) => p.itemprice < min.itemprice ? p : min, netParticipants[0]);
    if (pool >= cheapestNet.itemprice) {
      const originalCheapest = participants.find(p => p.id === cheapestNet.id)!;
      winners.push(originalCheapest);
      pool -= cheapestNet.itemprice;
    }
  }

  const remainder = Math.max(0, pool);
  const totalApprevenue = initialApprevenue + remainder;
  let message = winners.length > 0 ? '' : 'No winners selected.';

  return {
    winners,
    message,
    pool: originalPool,
    apprevenue: totalApprevenue,
    remainder,
    starttime,
    endtime: endtimeNow(),
  };
}