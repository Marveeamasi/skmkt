import { Offer, Category, User, currencyCodes } from '@/types/index';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaPlus } from 'react-icons/fa';
import { IoIosRemoveCircleOutline } from 'react-icons/io';
import Dropdown from './DropDown';
import { getSuggestions, findClosestCategory, loadSuggestions } from '@/utils/getSuggestions';
import { useDebounce } from '@/utils/useDebounce';
import { logError } from '@/utils/logError';

interface OffersEditCardProps {
  newOffer: Partial<Offer> | null;
  setNewOffer: React.Dispatch<React.SetStateAction<Partial<Offer> | null>>;
  brandStyles: {
    heading: string;
    accent: string;
    primary: string;
    button_text?: string;
  };
  vendor: User | null;
  mediaPreviews: { [key: number]: string };
  handleFileUpload: (index: number, file: File) => void;
  removeMedia: (index: number) => void;
  addMedia: () => void;
  saveNewOffer: () => void;
  isProcessingVideo?: { index: number, value: boolean };
  cancelCreateOffer: () => void;
  loading: boolean;
}

export default function OffersEditCard({
  newOffer,
  setNewOffer,
  brandStyles,
  vendor,
  mediaPreviews,
  handleFileUpload,
  removeMedia,
  addMedia,
  saveNewOffer,
  isProcessingVideo,
  cancelCreateOffer,
  loading,
}: OffersEditCardProps) {
  const [category, setCategory] = useState<Category | null>(null);
  const [currency, setCurrency] = useState<string | null>(null);
  const [previousSuggestion, setPreviousSuggestion] = useState<{ title: string; description: string } | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState('');
  const [showTypePopup, setShowTypePopup] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isMounted = true;

    const updateOffer = async () => {
      if (typeof window === 'undefined' || !isMounted) return;
      if (category !== null) {
        setNewOffer((prev) => ({ ...prev, category }));
        try {
          const suggestion = await getSuggestions(
            'offer',
            category,
            null,
            newOffer?.title,
            newOffer?.description ?? '',
            previousSuggestion
          );
          if (suggestion && isMounted) {
            setNewOffer((prev) => ({
              ...prev,
              title: suggestion.title,
              description: suggestion.description,
            }));
            setPreviousSuggestion(suggestion);
          }
        } catch (error) {
          logError(error, { context: 'Failed to load category suggestions' });
        }
      }
      if (currency !== null && isMounted) {
        setNewOffer((prev) => ({ ...prev, currency }));
      }
    };

    updateOffer();
    return () => {
      isMounted = false;
    };
  }, [category, currency, setNewOffer, newOffer?.title, newOffer?.description, previousSuggestion]);

  // MODIFIED: Updated fetchTags to use fuzzy matching
  useEffect(() => {
    const fetchTags = async () => {
      if (!category) {
        setAvailableTags([]);
        return;
      }

      try {
        const suggestionsData = await loadSuggestions('offer');
        if (!suggestionsData) {
          logError('Failed to load offer_suggestions.json', { context: 'fetchTags' });
          setAvailableTags([]);
          return;
        }

        // Use findClosestCategory to match the input category
        const availableCategories = Object.keys(suggestionsData);
        const matchedCategory = findClosestCategory(category, availableCategories);
        if (matchedCategory && suggestionsData[matchedCategory]?.tags) {
          setAvailableTags(Object.keys(suggestionsData[matchedCategory].tags));
          // Update the category state to the matched category
          if (matchedCategory !== category) {
            setCategory(matchedCategory as Category);
            setNewOffer((prev) => ({ ...prev, category: matchedCategory }));
          }
        } else {
          setAvailableTags([]);
        }
      } catch (error) {
        logError(error, { context: 'Failed to fetch tags' });
        setAvailableTags([]);
      }
    };

    fetchTags();
  }, [category, setNewOffer]);

  const handleTagsChange = useDebounce(
    useCallback(
      async (tagsInput: string) => {
        const tags = tagsInput
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag);

        try {
          const suggestion = await getSuggestions(
            'offer',
            newOffer?.category || null,
            tags,
            newOffer?.title,
            newOffer?.description ?? '',
            previousSuggestion
          );

          setNewOffer((prev) => {
            if (!prev) return prev;
            const updated = { ...prev, tags };

            if (
              suggestion &&
              (!prev.title ||
                prev.title === 'New Offer' ||
                prev.title === previousSuggestion?.title)
            ) {
              updated.title = suggestion.title;
              updated.description = suggestion.description;
            }

            return updated;
          });

          if (suggestion) setPreviousSuggestion(suggestion);
        } catch (error) {
          logError(error, { context: 'Failed to load tag suggestions' });
          setNewOffer((prev) => (prev ? { ...prev, tags } : prev));
        }
      },
      [newOffer?.category, newOffer?.title, newOffer?.description, previousSuggestion, setNewOffer]
    ),
    300
  );

  const handleCategorySelect = (category: string, is_service?: boolean) => {
    setCategory(category as Category);
    setNewOffer((prev) => ({ ...prev, category, is_service: is_service ?? null }));
    setShowTypePopup(false);
  };

  const debouncedGetSuggestions = useDebounce(async (value: string) => {
    setCategory(value as Category);
  }, 1000);

  const handleCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    debouncedGetSuggestions(value);
    setNewOffer((prev) => ({ ...prev, category: value, is_service: null }));
    setShowTypePopup(!!value);
  };

  const handleTypeSelect = (is_service: boolean) => {
    setNewOffer((prev) => ({ ...prev, is_service }));
    setShowTypePopup(false);
  };

  return (
    <div className="bg-[var(--white)] text-[var(--black)] p-8 rounded-xl border border-[#88888830] max-w-4xl mx-auto mb-8">
      <h2 className="text-3xl font-bold mb-5 text-center" style={{ fontFamily: brandStyles.heading }}>Create New Offer</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
        <div>
          <label className="block text-sm font-medium mb-2">Title</label>
          <input
            type="text"
            value={newOffer?.title ?? ''}
            onChange={(e) => setNewOffer((prev) => (prev ? { ...prev, title: e.target.value } : prev))}
            className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--dark)]"
          />
        </div>
        <div className='flex gap-2 items-center relative'>
          <Dropdown
            label="Category"
            onSelect={handleCategorySelect}
            isSearchable
            placeholder="Search or select category..."
          />
          <input
            type="text"
            value={newOffer?.category ?? ''}
            className="flex-[1] h-full outline-none"
            onChange={handleCategoryInputChange}
            onFocus={() => setShowTypePopup(!!newOffer?.category)}
            placeholder="Enter or select a category"
            ref={inputRef}
          />
          {showTypePopup && (
            <div className="absolute z-20 bottom-full bg-[var(--white)] border border-[var(--light)] text-[var(--dark)] rounded-xl shadow-xl p-2">
              <p className="text-xs mb-2 text-[var(--black)]">This is a?</p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleTypeSelect(true)}
                  className={`text-xs underline ${newOffer?.is_service === true ? 'text-[var(--accent)] font-bold' : ''}`}
                >
                  Service
                </button>
                <button
                  onClick={() => handleTypeSelect(false)}
                  className={`text-xs underline ${newOffer?.is_service === false ? 'text-[var(--accent)] font-bold' : ''}`}
                >
                  Product
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Description</label>
          <textarea
            value={newOffer?.description ?? ''}
            onChange={(e) => setNewOffer((prev) => (prev ? { ...prev, description: e.target.value } : prev))}
            className="w-full p-3 border border-[#88888830] rounded-lg min-h-[100px] focus:outline-none focus:ring-2 focus:ring-[var(--dark)]"
          />
        </div>
        <div className='flex gap-2 items-center '>
          <Dropdown
            label="Currency"
            options={currencyCodes}
            onSelect={(val) => setCurrency(val as string)}
          />
          <input
            type="text"
            value={newOffer?.currency ?? ''}
            readOnly
            placeholder="Enter a currency"
            className="flex-[1] h-full outline-none"
            onChange={(e) => setNewOffer((prev) => (prev ? { ...prev, currency: e.target.value as string } : prev))}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Price</label>
          <div className="flex gap-4">
            <input
              type="number"
              value={newOffer?.price?.toString() ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                setNewOffer((prev) =>
                  prev ? { ...prev, price: val === '' ? undefined : Number(val) } : prev
                );
              }}
              className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--dark)]"
            />
            <input
              type="text"
              value={newOffer?.priceunit ?? ''}
              onChange={(e) => setNewOffer((prev) => (prev ? { ...prev, priceunit: e.target.value } : prev))}
              className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--dark)]"
              placeholder="per unit ~ per hour"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Location</label>
          <input
            type="text"
            value={newOffer?.location ?? ''}
            onChange={(e) => setNewOffer((prev) => (prev ? { ...prev, location: e.target.value } : prev))}
            className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--dark)]"
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-sm font-medium mb-2">Tags (comma-separated)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => {
              const val = e.target.value;
              setTagsInput(val);
              handleTagsChange(val);
            }}
            placeholder={
              availableTags.length > 0
                ? `Try tags like: ${availableTags.slice(0, 3).join(', ')}...`
                : 'Enter tags, comma-separated'
            }
            className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--dark)]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Media (3+)</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {(newOffer?.media ?? []).map((media, index) => (
              <div key={index} className="flex items-center p-4 gap-4 justify-between bg-[#88888810] rounded-lg">
                <div className="flex-1">
                  {mediaPreviews[index] ? (
                    media.type === 'video' ? (
                      <>
                        {
                          isProcessingVideo && isProcessingVideo.index === index && isProcessingVideo.value === true ?
                            <div className="w-full h-48 relative flex justify-center items-center">
                              <Image src={'/loader.svg'} alt={'a moment..'} width={100} height={100} className='absolute z-2' />
                              <Image src={'/blur.webp'} alt={`blur`} width={500} height={500} className="rounded-lg w-full object-cover h-full blur-xl" priority />
                            </div>
                            :
                            <video src={mediaPreviews[index]} controls className="rounded-lg w-full object-cover h-48" />
                        }
                      </>
                    ) : (
                      <Image src={mediaPreviews[index]} alt={`Preview ${index}`} width={500} height={500} className="rounded-lg w-full object-cover h-48" priority />
                    )
                  ) : (
                    media.url && media.url !== '/dummy.webp' ? (
                      media.type === 'video' ? (
                        <video src={media.url} controls className="rounded-lg w-full object-cover h-48" />
                      ) : (
                        <Image src={media.url} alt={`Media ${index}`} width={500} height={500} className="rounded-lg w-full object-cover h-48" priority />
                      )
                    ) : (
                      <>
                        {
                          isProcessingVideo && isProcessingVideo.index === index && isProcessingVideo.value === true ?
                            <div className="w-full h-48 relative flex justify-center items-center">
                              <Image src={'/loader.svg'} alt={'a moment..'} width={100} height={100} className='absolute z-2' />
                              <Image src={'/blur.webp'} alt={`blur`} width={500} height={500} className="rounded-lg w-full object-cover h-full blur-xl" priority />
                            </div>
                            :
                            <div className="w-full h-48 bg-[#88888820] rounded-lg flex items-center justify-center">Upload Media</div>
                        }
                      </>
                    )
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor={`upload-new-${index}`}
                    className="p-2 px-4 text-sm font-medium hover:opacity-80 transition text-center cursor-pointer bg-[var(--light)]"
                    style={{ borderRadius: `${vendor?.hero?.buttonStyle ?? '0'}px` }}
                  >
                    Upload
                  </label>
                  <input
                    type="file"
                    id={`upload-new-${index}`}
                    accept="image/jpeg,image/png,image/jpg,image/webp,video/mp4,video/webm,video/ogg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(index, file);
                    }}
                    className="hidden"
                  />
                  <button
                    onClick={() => removeMedia(index)}
                    className="p-2 rounded-full hover:bg-[#88888820] transition"
                  >
                    <IoIosRemoveCircleOutline className="text-2xl" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={addMedia}
            className="mt-4 p-3 border border-[var(--dark)] text-[var(--black)] px-5 text-sm font-medium hover:opacity-80 transition flex items-center gap-2"
            style={{ borderRadius: `${vendor?.hero?.buttonStyle ?? '0'}px` }}
          >
            <FaPlus /> Media
          </button>
        </div>
      </div>
      <div className="flex items-center gap-4 mt-5">
        <button
          onClick={saveNewOffer}
          className="p-3 px-5 text-sm font-medium hover:opacity-80 transition"
          style={{ background: brandStyles.accent, color: '#000000', borderRadius: `${vendor?.hero?.buttonStyle ?? '0'}px` }}
        >
          {loading ? 'Saving offer..' : 'Save Offer'}
        </button>
        <button
          onClick={cancelCreateOffer}
          className="p-3 px-5 text-sm font-medium hover:opacity-80 transition bg-[#88888820]"
          style={{ borderRadius: `${vendor?.hero?.buttonStyle ?? '0'}px` }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}