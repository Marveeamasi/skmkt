'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { IoReturnUpBack } from 'react-icons/io5';
import { MdCasino } from 'react-icons/md';
import { supabase } from '@/lib/supabase';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { useUser } from '@/context/UserContext';
import { Offer, Category } from '@/types/index';
import moment from 'moment';
import { toast } from 'react-toastify';
import debounce from 'lodash/debounce';
import { runStakeAlgorithm } from '@/utils/stakeAlgorithm';

interface Stake {
  id: string;
  userid: string;
  offerid: string;
  eventid: string;
  stake_amount: number;
  item_price: number;
  createdat: string;
}

interface StakeEvent {
  id: string;
  start_time: string;
  end_time: string;
  status: 'pending' | 'running' | 'completed';
  winners: string[];
  pool: number;
  app_revenue: number;
  remainder: number;
  createdat: string;
}

export default function StakeRushPage() {
  const router = useRouter();
  const { user } = useUser();
  const currentUserId = user?.id || '';
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTags, setSearchTags] = useState('');
  const [searchPriceMin, setSearchPriceMin] = useState('');
  const [searchPriceMax, setSearchPriceMax] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [searchCategory, setSearchCategory] = useState<Category | ''>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [historyDate, setHistoryDate] = useState('');
  const itemsPerPage = 10;

  // Fetch offers with fuzzy search
  const { data: offersData } = useSupabaseQuery<Offer[]>(
    `offers:search:${searchQuery}:${searchTags}:${searchPriceMin}:${searchPriceMax}:${searchLocation}:${searchCategory}:${currentPage}`,
    async () => {
      let query = supabase
        .from('offers')
        .select('*')
        .order('createdat', { ascending: false })
        .range((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage - 1);

      if (searchQuery) {
        query = query.textSearch('title', searchQuery, { type: 'websearch' });
      }
      if (searchTags) {
        query = query.contains('tags', searchTags.split(',').map(t => t.trim()));
      }
      if (searchPriceMin) {
        query = query.gte('price', parseFloat(searchPriceMin));
      }
      if (searchPriceMax) {
        query = query.lte('price', parseFloat(searchPriceMax));
      }
      if (searchLocation) {
        query = query.ilike('location', `%${searchLocation}%`);
      }
      if (searchCategory) {
        query = query.eq('category', searchCategory);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentUserId,
      subscription: { table: 'offers', event: '*' },
    }
  );

  // Fetch total offer count for pagination
  const { data: offerCount } = useSupabaseQuery<number>(
    `offers:count:${searchQuery}:${searchTags}:${searchPriceMin}:${searchPriceMax}:${searchLocation}:${searchCategory}`,
    async () => {
      let query = supabase.from('offers').select('id', { count: 'exact' });
      if (searchQuery) query = query.textSearch('title', searchQuery, { type: 'websearch' });
      if (searchTags) query = query.contains('tags', searchTags.split(',').map(t => t.trim()));
      if (searchPriceMin) query = query.gte('price', parseFloat(searchPriceMin));
      if (searchPriceMax) query = query.lte('price', parseFloat(searchPriceMax));
      if (searchLocation) query = query.ilike('location', `%${searchLocation}%`);
      if (searchCategory) query = query.eq('category', searchCategory);

      const { count, error } = await query;
      if (error) throw error;
      return count || 0;
    },
    { enabled: !!currentUserId }
  );

  // Fetch current event
  const { data: currentEvent, mutate: mutateEvent } = useSupabaseQuery<StakeEvent>(
    `stake_event:current`,
    async () => {
      const now = moment().toISOString();
      const { data, error } = await supabase
        .from('stake_events')
        .select('*')
        .eq('status', 'running')
        .lte('start_time', now)
        .gte('end_time', now)
        .single();
      if (error && error.code !== 'PGRST116') throw error; // Ignore "no rows" error
      return data || null;
    },
    {
      enabled: !!currentUserId,
      subscription: { table: 'stake_events', event: '*', filter: 'status=eq.running' },
    }
  );

  // Fetch stakes for current event
  const { data: stakesData, mutate: mutateStakes } = useSupabaseQuery<Stake[]>(
    currentEvent ? `stakes:event:${currentEvent.id}` : '',
    async () => {
      if (!currentEvent) return [];
      const { data, error } = await supabase
        .from('stakes')
        .select('*')
        .eq('eventid', currentEvent.id)
        .order('createdat', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentEvent,
      subscription: { table: 'stakes', event: '*', filter: currentEvent ? `eventid=eq.${currentEvent.id}` : undefined },
    }
  );

  // Fetch historical events
  const { data: historyData } = useSupabaseQuery<StakeEvent[]>(
    `stake_events:history:${historyDate}`,
    async () => {
      let query = supabase
        .from('stake_events')
        .select('*')
        .eq('status', 'completed')
        .order('start_time', { ascending: false });
      if (historyDate) {
        const start = moment(historyDate).startOf('day').toISOString();
        const end = moment(historyDate).endOf('day').toISOString();
        query = query.gte('start_time', start).lte('start_time', end);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    { enabled: !!currentUserId }
  );

  // Run staking algorithm
  const runEvent = async (eventId: string) => {
    if (!stakesData) return;
    const participants = stakesData.map(stake => ({
      id: stake.userid,
      stake: stake.stake_amount,
      itemPrice: stake.item_price,
    }));
    const result = runStakeAlgorithm(participants);
    try {
      const { error } = await supabase
        .from('stake_events')
        .update({
          status: 'completed',
          winners: result.winners.map(w => w.id),
          pool: result.pool,
          app_revenue: result.appRevenue,
          remainder: result.remainder,
        })
        .eq('id', eventId);
      if (error) throw error;
      mutateEvent();
      mutateStakes();
      toast.success('Event completed successfully!');
    } catch (error) {
      console.error('Error running event:', error);
      toast.error('Failed to run event.');
    }
  };

  // Place a stake
  const placeStake = async () => {
    if (!selectedOffer || !stakeAmount || !currentEvent) return;
    const stakeValue = parseFloat(stakeAmount);
    const minStake = 0.08 * selectedOffer.price!;
    const maxStake = 0.44 * selectedOffer.price!;
    if (stakeValue < minStake || stakeValue > maxStake) {
      toast.error(`Stake must be between ${minStake.toFixed(2)} and ${maxStake.toFixed(2)}.`);
      return;
    }
    try {
      const { error } = await supabase.from('stakes').insert([
        {
          userid: currentUserId,
          offerid: selectedOffer.id,
          eventid: currentEvent.id,
          stake_amount: stakeValue,
          item_price: selectedOffer.price,
        },
      ]);
      if (error) throw error;
      setStakeAmount('');
      setSelectedOffer(null);
      mutateStakes();
      toast.success('Stake placed successfully!');
    } catch (error) {
      console.error('Error placing stake:', error);
      toast.error('Failed to place stake.');
    }
  };

  // Debounced search
  const debouncedSearch = debounce((value: string) => setSearchQuery(value), 300);

  // Pagination
  const totalPages = offerCount ? Math.ceil(offerCount / itemsPerPage) : 1;
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Loading and error states
  if (!offersData || !offerCount) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--body_background)]">
        <div className="text-lg text-[var(--body_text)] animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--body_background)] font-roboto">
      {/* Sticky Header */}
      <header className="sticky top-0 z-10 bg-[var(--topbar_background)] py-3 px-5 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-sm text-[var(--topbar_text)] hover:text-[var(--primary)] transition-colors"
            aria-label="Go back"
          >
            <IoReturnUpBack size={20} />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2 text-lg font-poppins">
            <MdCasino className="text-[var(--primary)]" />
            <span className="text-[var(--topbar_text)]">StakeRush</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto py-6 px-5">
        {/* Search Bar */}
        <section className="bg-[var(--hero_background)] rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">Find Offers to Stake</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Search by title..."
              onChange={(e) => debouncedSearch(e.target.value)}
              className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              aria-label="Search offers"
            />
            <input
              type="text"
              placeholder="Tags (comma-separated)..."
              onChange={(e) => setSearchTags(e.target.value)}
              className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              aria-label="Search by tags"
            />
            <input
              type="number"
              placeholder="Min price..."
              onChange={(e) => setSearchPriceMin(e.target.value)}
              className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              aria-label="Minimum price"
            />
            <input
              type="number"
              placeholder="Max price..."
              onChange={(e) => setSearchPriceMax(e.target.value)}
              className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              aria-label="Maximum price"
            />
            <input
              type="text"
              placeholder="Location..."
              onChange={(e) => setSearchLocation(e.target.value)}
              className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              aria-label="Search by location"
            />
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value as Category)}
              className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              aria-label="Search by category"
            >
              <option value="">All Categories</option>
              {Object.values(Category).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </section>

        {/* Offers Table */}
        <section className="bg-[var(--hero_background)] rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">Available Offers</h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[var(--light-gray)]">
                <th className="p-3 text-left text-[var(--body_text)]">Title</th>
                <th className="p-3 text-left text-[var(--body_text)]">Category</th>
                <th className="p-3 text-left text-[var(--body_text)]">Price</th>
                <th className="p-3 text-left text-[var(--body_text)]">Location</th>
                <th className="p-3 text-left text-[var(--body_text)]">Action</th>
              </tr>
            </thead>
            <tbody>
              {offersData.map((offer) => (
                <tr key={offer.id} className="border-b border-[var(--secondary)]">
                  <td className="p-3 text-[var(--body_text)]">{offer.title}</td>
                  <td className="p-3 text-[var(--body_text)]">{offer.category}</td>
                  <td className="p-3 text-[var(--body_text)]">{offer.currency} {offer.price}</td>
                  <td className="p-3 text-[var(--body_text)]">{offer.location}</td>
                  <td className="p-3">
                    <button
                      onClick={() => setSelectedOffer(offer)}
                      className="bg-[var(--primary)] text-[var(--button_text)] px-4 py-2 rounded-full hover:bg-[var(--accent)] transition-colors"
                      aria-label={`Stake on ${offer.title}`}
                    >
                      Stake
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Pagination */}
          <div className="flex justify-center gap-2 mt-4">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-[var(--primary)] text-[var(--button_text)] rounded-full hover:bg-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous page"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-[var(--body_text)]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-[var(--primary)] text-[var(--button_text)] rounded-full hover:bg-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Next page"
            >
              Next
            </button>
          </div>
        </section>

        {/* Staking Modal */}
        {selectedOffer && (
          <div className="fixed inset-0 bg-[var(--hero_background)] bg-opacity-95 z prision-20 p-6 overflow-y-auto">
            <div className="max-w-md mx-auto bg-[var(--light)] rounded-lg p-6">
              <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">
                Stake on {selectedOffer.title}
              </h2>
              <p className="text-sm text-[var(--body_text)] mb-2">
                Price: {selectedOffer.currency} {selectedOffer.price}
              </p>
              <p className="text-sm text-[var(--body_text)] mb-4">
                Stake Range: {selectedOffer.currency} {(0.08 * selectedOffer.price!).toFixed(2)} - {(0.44 * selectedOffer.price!).toFixed(2)}
              </p>
              <input
                type="number"
                value={stakeAmount}
                onChange={(e) => setStakeAmount(e.target.value)}
                placeholder="Enter stake amount..."
                className="w-full p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)] mb-4"
                aria-label="Stake amount"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setSelectedOffer(null)}
                  className="px-4 py-2 bg-[var(--secondary)] text-[var(--button_text)] rounded-full hover:bg-[var(--accent)] transition-colors"
                  aria-label="Cancel"
                >
                  Cancel
                </button>
                <button
                  onClick={placeStake}
                  disabled={!stakeAmount || !currentEvent}
                  className="px-4 py-2 bg-[var(--primary)] text-[var(--button_text)] rounded-full hover:bg-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  aria-label="Place stake"
                >
                  Place Stake
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Current Event */}
        {currentEvent && (
          <section className="bg-[var(--hero_background)] rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">Current Event</h2>
            <p className="text-sm text-[var(--body_text)]">Start: {moment(currentEvent.start_time).format('MMMM Do YYYY, h:mm a')}</p>
            <p className="text-sm text-[var(--body_text)]">End: {moment(currentEvent.end_time).format('MMMM Do YYYY, h:mm a')}</p>
            <p className="text-sm text-[var(--body_text)]">Participants: {stakesData?.length || 0}</p>
            <p className="text-sm text-[var(--body_text)]">Total Staked: {(stakesData?.reduce((sum, s) => sum + s.stake_amount, 0) || 0).toFixed(2)}</p>
            {moment().isAfter(moment(currentEvent.end_time).subtract(2, 'hours')) && currentEvent.winners.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-[var(--primary)] mt-2">Winners:</p>
                <ul className="list-disc pl-5 text-[var(--body_text)]">
                  {currentEvent.winners.map((winnerId) => (
                    <li key={winnerId} className="text-sm">{winnerId}</li>
                  ))}
                </ul>
              </div>
            )}
            {currentUserId === 'admin_user_id' && moment().isAfter(moment(currentEvent.end_time)) && (
              <button
                onClick={() => runEvent(currentEvent.id)}
                className="mt-4 px-4 py-2 bg-[var(--primary)] text-[var(--button_text)] rounded-full hover:bg-[var(--accent)] transition-colors"
                aria-label="Run event"
              >
                Run Event
              </button>
            )}
          </section>
        )}

        {/* Event History */}
        <section className="bg-[var(--hero_background)] rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">Event History</h2>
          <input
            type="date"
            value={historyDate}
            onChange={(e) => setHistoryDate(e.target.value)}
            className="p-3 border border-[var(--secondary)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)] mb-4"
            aria-label="Search by date"
          />
          {historyData?.map((event) => (
            <div key={event.id} className="bg-[var(--light)] p-4 rounded-lg mb-4">
              <p className="text-sm text-[var(--body_text)]">Start: {moment(event.start_time).format('MMMM Do YYYY, h:mm a')}</p>
              <p className="text-sm text-[var(--body_text)]">End: {moment(event.end_time).format('MMMM Do YYYY, h:mm a')}</p>
              <p className="text-sm text-[var(--body_text)]">Pool: {event.pool.toFixed(2)}</p>
              <p className="text-sm text-[var(--body_text)]">Winners: {event.winners.length}</p>
              <button
                onClick={async () => {
                  const { data, error } = await supabase
                    .from('stakes')
                    .select('*')
                    .eq('eventid', event.id);
                  if (error) {
                    toast.error('Failed to fetch stakes.');
                    return;
                  }
                  toast.info(
                    <div>
                      <p>Participants: {data.length}</p>
                      <ul className="list-disc pl-5">
                        {data.map((stake: Stake) => (
                          <li key={stake.id}>
                            User {stake.userid}: {stake.stake_amount.toFixed(2)}
                          </li>
                        ))}
                      </ul>
                    </div>,
                    { autoClose: false }
                  );
                }}
                className="mt-2 px-4 py-2 bg-[var(--primary)] text-[var(--button_text)] rounded-full hover:bg-[var(--accent)] transition-colors"
                aria-label="View participants"
              >
                View Participants
              </button>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}