import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/context/UserContext";
import moment from "moment";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { logError } from "@/utils/logError";
import { Toast } from "@/types";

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

interface Event {
  id: string;
  open_date: string;
  close_date: string;
  status: string;
  created_at: string;
}

interface EventsProps {
  setToast: (toast: Toast | null) => void;
}

const Events = ({ setToast }: EventsProps) => {
  const router = useRouter();
  const { user } = useUser();
  const currentUserId = user?.id || "";
  const [searchDate, setSearchDate] = useState<string>("");
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const { data: eventsData, error: eventsError } = useSupabaseQuery<Event[]>(
    `events:all`,
    async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("open_date", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentUserId,
      subscription: { table: "events", event: "*" },
    }
  );

  const { data: contributorsData, error: contributorsError } = useSupabaseQuery<
    Contributor[]
  >(
    `contributors:all`,
    async () => {
      const { data, error } = await supabase
        .from("contributors")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentUserId,
      subscription: { table: "contributors", event: "*" },
    }
  );

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [contributorsData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!user) {
        router.push("/login?community");
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [user, router]);

  useEffect(() => {
    if (eventsError) {
      logError(eventsError, { context: "Error fetching events" });
      setToast({ message: "Error fetching events.", type: "error" });
    }
    if (contributorsError) {
      logError(contributorsError, { context: "Error fetching contributors" });
      setToast({ message: "Error fetching contributions.", type: "error" });
    }
  }, [eventsError, contributorsError, setToast]);

  const filteredEvents = eventsData?.filter((event) => {
    if (!searchDate) return true;
    const eventDate = moment(event.open_date).format("YYYY-MM-DD");
    return eventDate === searchDate;
  }) || [];

  return (
    <section className="bg-[var(--white)] rounded-lg sm:border sm:border-[var(--light)] max-sm:px-0 p-6">
      <div className="mb-4">
        <input
          type="date"
          value={searchDate}
          onChange={(e) => setSearchDate(e.target.value)}
          className="w-full p-3 py-2 border border-[var(--light)] text-sm bg-[var(--white)] rounded-full focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
          aria-label="Search events by date"
        />
      </div>
      <div
        ref={chatContainerRef}
        className="max-h-[600px] overflow-y-auto p-4 rounded-lg"
      >
        {filteredEvents.length > 0 ? (
          filteredEvents.map((event) => {
            const eventContributors = contributorsData?.filter(
              (c) => c.event_id === event.id
            ) || [];
            const winners = eventContributors.filter((c) => c.is_earner);
            return (
              <div key={event.id} className="mb-8">
                <h2 className="text-sm text-[var(--black)] mb-4 text-center">
                  Event {moment(event.open_date).format("MMM Do YYYY")} -{" "}
                  {moment(event.close_date).format("MMM Do YYYY")}
                </h2>
                {eventContributors.length > 0 ? (
                  eventContributors.map((contributor) => (
                    <div
                      key={contributor.id}
                      className={`flex ${
                        contributor.user_id === currentUserId
                          ? "justify-end"
                          : "justify-start"
                      } mb-4 animate-fade-in`}
                    >
                      <div
                        className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${
                          contributor.user_id === currentUserId
                            ? "bg-[var(--primary)] text-[var(--white)]"
                            : "bg-[var(--light-gray)] text-[var(--black)]"
                        }`}
                      >
                        <p className="text-[10px] font-semibold">
                          {contributor.id}
                        </p>
                        <p className="text-xs font-bold">
                          Support ratio:{" "}
                          {contributor.contribution_amount /
                            contributor.offer_price}
                        </p>
                        <p className="text-[10px]">
                          {moment(contributor.created_at).fromNow()}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-[var(--dark)]">
                    No contributions for this event.
                  </p>
                )}
                {event.status === "closed" && (
                  <div className="mt-4 p-3 bg-[var(--secondary)] rounded-lg">
                    <p className="text-sm font-semibold text-[var(--primary)]">
                      Event Closed
                    </p>
                    {winners.length > 0 ? (
                      <>
                        <p className="text-sm text-[var(--black)]">
                          Winning Contributors:
                        </p>
                        <ul className="list-disc pl-5 text-sm text-[var(--black)]">
                          {winners.map((winner) => (
                            <li key={winner.id}>
                              Contributor ID: {winner.id.slice(0, 8)} (Contributed{" "}
                              {winner.contribution_amount} for {winner.item_name})
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p className="text-sm text-[var(--black)]">
                        No winners for this event.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <p className="text-center text-[var(--dark)]">
            No events found for the selected date.
          </p>
        )}
      </div>
    </section>
  );
};

export default Events;