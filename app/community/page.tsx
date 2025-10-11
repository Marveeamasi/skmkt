'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';
import { IoReturnUpBack } from 'react-icons/io5';
import { MdOutlineEventNote, MdOutlinePhotoCamera } from 'react-icons/md';
import { FaRegUserCircle } from 'react-icons/fa';
import { IoIosRemoveCircleOutline } from 'react-icons/io';
import moment from 'moment';
import Image from 'next/image';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { logError } from '@/utils/logError';
import { emailToName, truncateText } from '@/utils/charFormatter';
import ToastNote from '@/components/ToastNote';
import LogoutBtn from '@/components/LogoutBtn';
import ReturnableComponent from '@/components/ReturnableComponent';
import Confirm from '@/components/Confirm';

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

interface Testimonial {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  created_at: string;
}

export default function CommunityPage() {
  const router = useRouter();
  const { user } = useUser();
  const currentUserId = user?.id || '';
  const [activeTab, setActiveTab] = useState<'events' | 'stories'>('events');
  const [searchDate, setSearchDate] = useState<string>('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [newTestimonialContent, setNewTestimonialContent] = useState<string>('');
  const [newTestimonialImage, setNewTestimonialImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isConfirm, setIsConfirm] = useState<boolean>(false);
  const [testimonialToDelete, setTestimonialToDelete] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch all events
  const { data: eventsData, error: eventsError } = useSupabaseQuery<Event[]>(
    `events:all`,
    async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('open_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentUserId,
      subscription: { table: 'events', event: '*' },
    }
  );

  // Fetch all contributors
  const { data: contributorsData, error: contributorsError } = useSupabaseQuery<Contributor[]>(
    `contributors:all`,
    async () => {
      const { data, error } = await supabase
        .from('contributors')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentUserId,
      subscription: { table: 'contributors', event: '*' },
    }
  );

  // Fetch all testimonials
  const { data: testimonialsData, error: testimonialsError, mutate: mutateTestimonials } = useSupabaseQuery<Testimonial[]>(
    `testimonials:all`,
    async () => {
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: activeTab === 'stories' && !!currentUserId,
      subscription: { table: 'testimonials', event: '*' },
    }
  );

  // Filter events by search date
  const filteredEvents = eventsData?.filter((event) => {
    if (!searchDate) return true;
    const eventDate = moment(event.open_date).format('YYYY-MM-DD');
    return eventDate === searchDate;
  }) || [];

  // Scroll to bottom of events tab when contributions update
  useEffect(() => {
    if (activeTab === 'events' && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [contributorsData, activeTab]);

  // Redirect to login if user is not authenticated
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!user) {
        router.push('/login?community');
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [user, router]);

  // Handle errors
  useEffect(() => {
    if (eventsError) {
      logError(eventsError, { context: 'Error fetching events' });
      setToast({ message: 'Error fetching events.', type: 'error' });
    }
    if (contributorsError) {
      logError(contributorsError, { context: 'Error fetching contributors' });
      setToast({ message: 'Error fetching contributions.', type: 'error' });
    }
    if (testimonialsError) {
      logError(testimonialsError, { context: 'Error fetching testimonials' });
      setToast({ message: 'Error fetching testimonials.', type: 'error' });
    }
  }, [eventsError, contributorsError, testimonialsError]);

  // Trigger file input click when camera icon is clicked
  const handleCameraClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handle testimonial submission
  const handleTestimonialSubmit = async () => {
    if (!user) {
      setToast({ message: 'Please log in to submit a testimonial.', type: 'info' });
      router.push('/login?community');
      return;
    }
    if (!newTestimonialContent.trim() && !newTestimonialImage) {
      setToast({ message: 'Please provide a write-up or an image.', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl: string | null = null;
      if (newTestimonialImage) {
        const formData = new FormData();
        formData.append('file', newTestimonialImage);
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        if (!response.ok) {
          throw new Error('Failed to upload image');
        }
        const { url } = await response.json();
        imageUrl = url;
      }

      const { error: insertError } = await supabase.from('testimonials').insert([
        {
          user_id: user.id,
          content: newTestimonialContent.trim() || null,
          image_url: imageUrl,
        },
      ]);

      if (insertError) {
        if (imageUrl) {
          await fetch('/api/upload', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: imageUrl }),
          });
        }
        throw insertError;
      }

      setToast({ message: 'Testimonial submitted successfully!', type: 'success' });
      setNewTestimonialContent('');
      setNewTestimonialImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      mutateTestimonials();
    } catch (error) {
      logError(error, { context: 'Error submitting testimonial' });
      setToast({ message: 'Error submitting testimonial.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle testimonial deletion
  const deleteTestimonial = async (testimonialId: string, imageUrl: string | null) => {
    if (!user) {
      setToast({ message: 'Please log in to delete a testimonial.', type: 'info' });
      return;
    }
    if (!isConfirm) {
      setIsConfirm(true);
      setTestimonialToDelete(testimonialId);
      return;
    }

    try {
      setIsSubmitting(true);
      const { error } = await supabase.from('testimonials').delete().eq('id', testimonialId).eq('user_id', user.id);
      if (error) throw error;

      if (imageUrl) {
        await fetch('/api/upload', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: imageUrl }),
        });
      }

      setToast({ message: 'Testimonial deleted successfully.', type: 'success' });
      mutateTestimonials();
    } catch (error) {
      logError(error, { context: 'Error deleting testimonial' });
      setToast({ message: 'Error deleting testimonial.', type: 'error' });
    } finally {
      setIsSubmitting(false);
      setIsConfirm(false);
      setTestimonialToDelete(null);
    }
  };

  if (!eventsData || !contributorsData) {
    return <ReturnableComponent />;
  }

  return (
    <div className="min-h-screen bg-[var(--white)]">
      <ToastNote toast={toast} setToast={setToast} />
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this testimonial?"
        onCancel={() => {
          setIsConfirm(false);
          setTestimonialToDelete(null);
        }}
        loading={isSubmitting}
        onContinue={() => {
          if (testimonialToDelete) {
            const testimonial = testimonialsData?.find((t) => t.id === testimonialToDelete);
            deleteTestimonial(testimonialToDelete, testimonial?.image_url || null);
          }
        }}
      />
      <div className="flex items-center justify-center max-w-7xl mx-auto px-5 max-sm:px-0 py-2">
        <div className="flex items-center justify-between rounded-4xl w-full px-3 py-2 gap-5 bg-[var(--secondary)]">
          <span className="flex items-center text-[var(--black)] font-semibold">
            Skwer<Image width={30} height={30} src={'/logo.svg'} alt="logo" />
          </span>
          <span className="flex items-center gap-2 md:gap-5">
            <p className="text-sm font-light flex items-center gap-1 text-[var(--dark)]">
              {user?.email && <FaRegUserCircle className="text-lg text-[var(--primary)]" />}
              {truncateText(emailToName(user?.email ?? ''), 8)}
            </p>
            <LogoutBtn setToast={setToast} redirect="community" />
          </span>
        </div>
      </div>

      {/* Sticky Header */}
      <div className="max-w-7xl mx-auto px-5 pt-10 pb-5 sticky top-0 z-10 bg-[var(--white)] text-lg flex items-center justify-between flex-wrap gap-2">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm text-[var(--black)] hover:text-[var(--primary)] transition-colors"
          aria-label="Go back"
        >
          <IoReturnUpBack size={20} />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2 text-lg font-poppins">
          <MdOutlineEventNote className="text-[var(--primary)]" />
          <span className="text-[var(--black)]">Community</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-5 pb-5">
        <div className="flex border-b border-[var(--light)]">
          <button
            className={`px-4 py-2 text-sm font-medium ${activeTab === 'events' ? 'border-b-2 border-[var(--primary)] text-[var(--primary)]' : 'text-[var(--dark)]'}`}
            onClick={() => setActiveTab('events')}
          >
            Events
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium ${activeTab === 'stories' ? 'border-b-2 border-[var(--primary)] text-[var(--primary)]' : 'text-[var(--dark)]'}`}
            onClick={() => setActiveTab('stories')}
          >
            Stories
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-5 pb-10">
        {activeTab === 'events' ? (
          <section className="bg-[var(--white)] rounded-lg sm:border sm:border-[var(--light)] max-sm:px-0 p-6">
            {/* Search Bar */}
            <div className="mb-4">
              <input
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                className="w-full p-3 py-2 border border-[var(--light)] text-sm bg-[var(--white)] rounded-full focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                aria-label="Search events by date"
              />
            </div>
            {/* Events and Contributions */}
            <div
              ref={chatContainerRef}
              className="max-h-[600px] overflow-y-auto p-4 rounded-lg"
            >
              {filteredEvents.length > 0 ? (
                filteredEvents.map((event) => {
                  const eventContributors = contributorsData.filter((c) => c.event_id === event.id);
                  const winners = eventContributors.filter((c) => c.is_earner);
                  return (
                    <div key={event.id} className="mb-8">
                      <h2 className="text-sm text-[var(--black)] mb-4 text-center">
                        Event {moment(event.open_date).format('MMM Do YYYY')} - {moment(event.close_date).format('MMM Do YYYY')}
                      </h2>
                      {eventContributors.length > 0 ? (
                        eventContributors.map((contributor) => (
                          <div
                            key={contributor.id}
                            className={`flex ${contributor.user_id === currentUserId ? 'justify-end' : 'justify-start'} mb-4 animate-fade-in`}
                          >
                            <div
                              className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${
                                contributor.user_id === currentUserId
                                  ? 'bg-[var(--primary)] text-[var(--white)]'
                                  : 'bg-[var(--light-gray)] text-[var(--black)]'
                              }`}
                            >
                              <p className="text-[10px] font-semibold">
                                {contributor.id}
                              </p>
                              <p className="text-xs font-bold">
                                Support ratio: {contributor.contribution_amount / contributor.offer_price}
                              </p>
                              <p className="text-[10px]">
                                {moment(contributor.created_at).fromNow()}
                              </p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-[var(--dark)]">No contributions for this event.</p>
                      )}
                      {event.status === 'closed' && (
                        <div className="mt-4 p-3 bg-[var(--secondary)] rounded-lg">
                          <p className="text-sm font-semibold text-[var(--primary)]">
                            Event Closed
                          </p>
                          {winners.length > 0 ? (
                            <>
                              <p className="text-sm text-[var(--black)]">Winning Contributors:</p>
                              <ul className="list-disc pl-5 text-sm text-[var(--black)]">
                                {winners.map((winner) => (
                                  <li key={winner.id}>
                                    Contributor ID: {truncateText(winner.id, 8)} (Contributed{' '}
                                    {winner.contribution_amount} for {winner.item_name})
                                  </li>
                                ))}
                              </ul>
                            </>
                          ) : (
                            <p className="text-sm text-[var(--black)]">No winners for this event.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-center text-[var(--dark)]">No events found for the selected date.</p>
              )}
            </div>
          </section>
        ) : (
          <section className="bg-[var(--white)] rounded-lg sm:border sm:border-[var(--light)] p-6 max-sm:px-0">
            {/* Testimonial Submission Form */}
            {user && (
              <div className="mb-6 p-4 bg-[var(--secondary)] rounded-lg">
                <h2 className="text-lg font-semibold max-sm:text-center text-[var(--primary)] mb-4">
                  Share Your Story
                </h2>
                <div className="flex items-center gap-2 flex-col sm:flex-row">
                  <input
                    type="text"
                    value={newTestimonialContent}
                    onChange={(e) => setNewTestimonialContent(e.target.value)}
                    placeholder="Share your experience (optional)..."
                    className="flex-1 p-3 py-2 border border-[var(--light)] bg-[var(--white)] rounded-full focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    aria-label="Testimonial write-up"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCameraClick}
                      className="text-[var(--primary)] hover:text-[var(--black)] transition-colors"
                      aria-label="Upload image"
                    >
                      <MdOutlinePhotoCamera size={24} />
                    </button>
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={(e) => setNewTestimonialImage(e.target.files?.[0] || null)}
                      className="hidden"
                      aria-label="Upload payment screenshot"
                    />
                    <button
                      onClick={handleTestimonialSubmit}
                      disabled={isSubmitting || (!newTestimonialContent.trim() && !newTestimonialImage)}
                      className="bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-full border border-[var(--light)] disabled:cursor-not-allowed transition-all"
                      aria-label="Submit testimonial"
                    >
                      {isSubmitting ? 'Submitting...' : 'Share'}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* Testimonials List */}
            <div className="max-h-[600px] overflow-y-auto">
              {testimonialsData && testimonialsData.length > 0 ? (
                testimonialsData.map((testimonial) => (
                  <div key={testimonial.id} className="mb-4 p-4 bg-[var(--light)] rounded-lg relative">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-[var(--black)]">
                        From: {testimonial.user_id}
                      </p>
                      {testimonial.user_id === currentUserId && (
                        <IoIosRemoveCircleOutline
                          onClick={() => deleteTestimonial(testimonial.id, testimonial.image_url)}
                          className="text-[var(--dark)] text-2xl hover:text-[var(--primary)] transition-colors cursor-pointer"
                          aria-label="Delete testimonial"
                        />
                      )}
                    </div>
                    {testimonial.content && (
                      <p className="text-sm text-[var(--black)] mt-2">{testimonial.content}</p>
                    )}
                    {testimonial.image_url && (
                      <div className="mt-2">
                        <Image
                          src={testimonial.image_url}
                          alt="Testimonial screenshot"
                          width={300}
                          height={200}
                          className="rounded-lg object-contain"
                        />
                      </div>
                    )}
                    <p className="text-xs text-[var(--dark)] mt-2">
                      {moment(testimonial.created_at).fromNow()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-center text-[var(--dark)]">No testimonials yet.</p>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}