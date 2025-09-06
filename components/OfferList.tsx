import { getCurrencySymbol, Offer, User } from "@/types";
import { formatNumber } from "@/utils/charFormatter";
import moment from "moment";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BsClock } from "react-icons/bs";
import { IoIosRemoveCircleOutline } from "react-icons/io";

interface BrandStyle {
  body: string;
  title: string;
  heading: string;
  action: string;
  accent: string;
  primary: string;
  secondary: string;
  topbar_background: string;
  topbar_text: string;
  body_background: string;
  body_text: string;
  hero_background: string;
  hero_text: string;
  button_text: string;
  brandname_text: string;
}

const GridSkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <div className="rounded-xl w-full overflow-hidden border-2 animate-pulse" style={{ borderColor: `${brandStyles.primary}20` }}>
    <div className="h-40 w-full bg-[var(--light)] rounded-t-xl" />
    <div className="p-3 space-y-2">
      <div className="h-4 bg-[var(--light)] rounded w-3/4" />
      <div className="flex items-center gap-1">
        <div className="h-3 bg-[var(--light)] rounded w-1/4" />
      </div>
    </div>
    <div className="flex items-center justify-between gap-2 px-3 pb-3">
      <div className="h-6 w-20 bg-[var(--light)] rounded" />
      <div className="h-3 bg-[var(--light)] rounded w-1/6" />
    </div>
  </div>
);

const GridCard = ({ offer, deleteOffer, brandStyles, vendor }: { offer: Offer; deleteOffer: (offerId: string | null) => void; brandStyles: BrandStyle; vendor: User }) => {

  return (
  <div className={`w-full overflow-hidden ${vendor.offerhover?? 'bend'}`}
   style={{ background: brandStyles.secondary, borderRadius: `${vendor.hero?.buttonStyle}px` }}
  >
    {offer.media?.[0]?.type === 'video' ? (
      <video src={offer.media[0].url} autoPlay loop className="h-40 w-full object-cover z-0" style={{ borderTopLeftRadius: `${vendor.hero?.buttonStyle}px`, borderTopRightRadius: `${vendor.hero?.buttonStyle}px` }} />
    ) : (
      <Image
        width={500}
        height={500}
        src={offer.media?.[0]?.url ?? '/dummy.webp'}
        alt={offer.title ?? 'Offer'}
        className="h-40 w-full object-cover z-0"
        style={{ borderTopLeftRadius: `${vendor.hero?.buttonStyle}px`, borderTopRightRadius: `${vendor.hero?.buttonStyle}px` }}
        priority
      />
    )}
    <div className="p-3">
      <Link href={`/offer/${offer.id}`} className="text-sm truncate font-bold group" style={{ color: brandStyles.body_text }}>
        {offer.title ?? 'Untitled'}
      </Link>
      <div className="flex items-center gap-1 flex-wrap">
        <p className="text-xs font-bold flex items-center gap-1" style={{ color: brandStyles.accent }}>
          <span className="rounded-3xl px-1" style={{ background: brandStyles.body_background }}>
            {getCurrencySymbol(offer.currency ?? 'NGN')} {formatNumber(offer.price ?? 0)}
          </span>
          <span className="font-light" style={{ color: brandStyles.body_text }}>{offer.priceunit ?? ''}</span>
        </p>
      </div>
    </div>
    <div className="flex items-center justify-between gap-2 px-3 pb-3">
      <span className="flex items-center gap-2">
        <IoIosRemoveCircleOutline onClick={() => deleteOffer(offer.id)} className="text-3xl cursor-pointer" style={{ color: brandStyles.accent }} />
      </span>
      <span className="flex items-center gap-1 text-[10px]" style={{ color: brandStyles.body_text }}>
        <BsClock />
        {moment(offer.updatedat).fromNow()}
      </span>
    </div>
  </div>
);
}

const ListSkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <div className="rounded-xl w-full overflow-hidden border-2 animate-pulse" style={{ borderColor: `${brandStyles.primary}20` }}>
    <div className="flex items-center p-3">
      <div className="h-[50px] w-[50px] bg-[var(--light)] rounded" />
      <div className="ml-3 flex-1 space-y-2">
        <div className="h-4 bg-[var(--light)] rounded w-3/4" />
        <div className="h-3 bg-[var(--light)] rounded w-1/4" />
      </div>
    </div>
  </div>
);

const ListCard = ({ offer, deleteOffer, brandStyles, vendor }: { offer: Offer; deleteOffer: (offerId: string | null) => void; brandStyles: BrandStyle; vendor: User }) => (
  <div className={`w-full overflow-hidden ${vendor.offerhover?? 'bend'}`} style={{ background: brandStyles.secondary, borderRadius: `${vendor.hero?.buttonStyle}px` }}>
    <div className="flex items-center p-3">
      {offer.media?.[0]?.type === 'video' ? (
        <video src={offer.media[0].url} autoPlay loop className="h-[50px] w-[50px] object-cover rounded" />
      ) : (
        <Image
          width={50}
          height={50}
          src={offer.media?.[0]?.url ?? '/dummy.webp'}
          alt={offer.title ?? 'Offer'}
          className="h-[50px] w-[50px] object-cover rounded"
          priority
        />
      )}
      <div className="ml-3 flex-1">
        <Link href={`/offer/${offer.id}`} className="text-sm truncate font-bold group" style={{ color: brandStyles.body_text }}>
          {offer.title ?? 'Untitled'}
        </Link>
        <div className="flex items-center gap-1 flex-wrap">
          <p className="text-xs font-bold flex items-center gap-1" style={{ color: brandStyles.accent }}>
            <span className="rounded-3xl px-1" style={{ background: brandStyles.body_background }}>
              {getCurrencySymbol(offer.currency ?? 'NGN')} {formatNumber(offer.price ?? 0)}
            </span>
            <span className="font-light" style={{ color: brandStyles.body_text }}>{offer.priceunit ?? ''}</span>
          </p>
        </div>
        <div className="flex items-center gap-1 text-[10px]" style={{ color: brandStyles.body_text }}>
          <BsClock />
          {moment(offer.updatedat).fromNow()}
        </div>
      </div>
      <IoIosRemoveCircleOutline onClick={() => deleteOffer(offer.id)} className="text-2xl cursor-pointer" style={{ color: brandStyles.accent }} />
    </div>
  </div>
);

const MasonrySkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <div className="rounded-xl w-full overflow-hidden border-2 animate-pulse" style={{ borderColor: `${brandStyles.primary}20` }}>
    <div className="h-60 w-full bg-[var(--light)] rounded-t-xl" />
    <div className="p-3 space-y-2 bg-black bg-opacity-50">
      <div className="h-4 bg-[var(--light)] rounded w-3/4" />
      <div className="h-3 bg-[var(--light)] rounded w-1/4" />
    </div>
  </div>
);

const MasonryCard = ({ offer, deleteOffer, brandStyles, vendor }: { offer: Offer; deleteOffer: (offerId: string | null) => void; brandStyles: BrandStyle; vendor: User }) =>
{
  const [isShow, setIsShow]= useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

    // close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setIsShow(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  return (
  <div 
  ref={cardRef}
      onMouseEnter={() => setIsShow(true)} // desktop hover
      onMouseLeave={() => setIsShow(false)} // desktop hover
      onClick={() => setIsShow((prev) => !prev)} // mobile toggle
   className={`overflow-hidden w-full relative flex items-center justify-center ${vendor.offerhover?? 'bend'}`} style={{ borderRadius: `${vendor.hero?.buttonStyle}px` }}>
    {offer.media?.[0]?.type === 'video' ? (
      <video src={offer.media[0].url} autoPlay loop className="w-full rounded object-contain" style={{ borderRadius: `${vendor.hero?.buttonStyle}px` }} />
    ) : (
      <Image
        width={500}
        height={500}
        src={offer.media?.[0]?.url ?? '/dummy.webp'}
        alt={offer.title ?? 'Offer'}
        className="w-full rounded object-contain"
        style={{ borderRadius: `${vendor.hero?.buttonStyle}px` }}
        priority
      />
    )}
    {isShow && <div className="absolute top-0 left-0 p-2 pt-0 bg-[#00000038] backdrop-blur-xs bg-opacity-50" style={{ borderRadius: `${vendor.hero?.buttonStyle}px`}}>
      <Link href={`/offer/${offer.id}`} className="text-sm truncate font-bold group" style={{ color: brandStyles.button_text }}>
        {offer.title ?? 'Untitled'}
      </Link>
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <p className="text-xs font-bold flex items-center gap-1" style={{ color: brandStyles.accent }}>
          <span className="rounded-3xl px-1" style={{ background: brandStyles.body_background }}>
            {getCurrencySymbol(offer.currency ?? 'NGN')} {formatNumber(offer.price ?? 0)}
          </span>
        </p>
        <IoIosRemoveCircleOutline onClick={() => deleteOffer(offer.id)} className="text-2xl cursor-pointer" style={{ color: brandStyles.accent }} />
      </div>
    </div>}
  </div>
);
}

const TableSkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <tr className="border-b animate-pulse" style={{ borderColor: `${brandStyles.primary}20` }}>
    <td className="p-3">
      <div className="h-[50px] w-[50px] bg-[var(--light)] rounded" />
    </td>
    <td className="p-3">
      <div className="h-4 bg-[var(--light)] rounded w-3/4" />
    </td>
    <td className="p-3">
      <div className="h-4 bg-[var(--light)] rounded w-1/4" />
    </td>
    <td className="p-3">
      <div className="h-4 bg-[var(--light)] rounded w-1/2" />
    </td>
    <td className="p-3">
      <div className="h-4 bg-[var(--light)] rounded w-1/2" />
    </td>
  </tr>
);

const TableCard = ({ offer, deleteOffer, brandStyles, vendor }: { offer: Offer; deleteOffer: (offerId: string | null) => void; brandStyles: BrandStyle; vendor: User }) => (
  <tr className={`border-b ${vendor.offerhover?? 'bend'}`} style={{ borderColor: `${brandStyles.primary}20` }}>
    <td className="p-3">
      {offer.media?.[0]?.type === 'video' ? (
        <video src={offer.media[0].url} autoPlay loop className="h-[50px] w-[50px] object-cover rounded" />
      ) : (
        <Image
          width={50}
          height={50}
          src={offer.media?.[0]?.url ?? '/dummy.webp'}
          alt={offer.title ?? 'Offer'}
          className="h-[50px] w-[50px] object-cover rounded"
          priority
        />
      )}
    </td>
    <td className="p-3">
      <Link href={`/offer/${offer.id}`} className="text-sm font-bold group" style={{ color: brandStyles.body_text }}>
        {offer.title ?? 'Untitled'}
      </Link>
    </td>
    <td className="p-3">
      <p className="text-xs font-bold" style={{ color: brandStyles.accent }}>
        <span className="rounded-3xl px-1" style={{ background: brandStyles.body_background }}>
          {getCurrencySymbol(offer.currency ?? 'NGN')} {formatNumber(offer.price ?? 0)}
        </span>
        <span className="font-light" style={{ color: brandStyles.body_text }}>{offer.priceunit ?? ''}</span>
      </p>
    </td>
    <td className="p-3 text-sm" style={{ color: brandStyles.body_text }}>{offer.category ?? 'N/A'}</td>
    <td className="p-3 text-sm" style={{ color: brandStyles.body_text }}>
      <div className="flex items-center justify-between gap-1">
        <span>{offer.location ?? 'N/A'}</span>
        <span className="flex items-center gap-1 text-[10px]">
          <BsClock />
          {moment(offer.updatedat).fromNow()}
          <IoIosRemoveCircleOutline onClick={() => deleteOffer(offer.id)} className="text-2xl cursor-pointer" style={{ color: brandStyles.accent }} />
        </span>
      </div>
    </td>
  </tr>
);

export const OfferList = ({
  offers,
  isLoading,
  deleteOffer,
  brandStyles,
  vendor,
}: {
  offers: Offer[];
  isLoading: boolean;
  deleteOffer: (offerId: string | null) => void;
  brandStyles: BrandStyle;
  vendor: User;
}) => {
  
  return (
    <>
      {vendor.offerdisplay === 'grid' ? (
        <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-4 max-lg:grid-cols-2 max-h-[700px] overflow-x-hidden py-5 overflow-y-auto">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <GridSkeleton key={i} brandStyles={brandStyles} />)
          ) : offers.length > 0 ? (
            <>
              {offers.map((offer) => (
                <div key={offer.id}>
                  <GridCard offer={offer} deleteOffer={deleteOffer} brandStyles={brandStyles} vendor={vendor} />
                </div>
              ))}
            </>
          ) : (
            <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>
          )}
        </div>
      ) : vendor.offerdisplay === 'list' ? (
        <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-2 max-lg:grid-cols-2 max-h-[700px] overflow-x-hidden py-5 overflow-y-auto">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <ListSkeleton key={i} brandStyles={brandStyles} />)
          ) : offers.length > 0 ? (
            <>
              {offers.map((offer) => (
                <div key={offer.id}>
                  <ListCard offer={offer} deleteOffer={deleteOffer} brandStyles={brandStyles} vendor={vendor} />
                </div>
              ))}
            </>
          ) : (
            <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>
          )}
        </div>
      ) : vendor.offerdisplay === 'masonry' ? (
        <div className="max-h-[700px] masonry justify-center overflow-x-hidden overflow-y-auto">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <MasonrySkeleton key={i} brandStyles={brandStyles} />)
          ) : offers.length > 0 ? (
            <>
              {offers.map((offer) => (
                <div key={offer.id} className="max-w-lg">
                  <MasonryCard offer={offer} deleteOffer={deleteOffer} brandStyles={brandStyles} vendor={vendor} />
                </div>
              ))}
            </>
          ) : (
            <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>
          )}
        </div>
      ) : vendor.offerdisplay === 'table' ? (
        <div className="max-h-[700px] overflow-x-auto py-5">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b" style={{ background: brandStyles.secondary, borderColor: `${brandStyles.primary}20` }}>
                <th className="p-3 text-left text-sm font-bold" style={{ color: brandStyles.body_text }}>Media</th>
                <th className="p-3 text-left text-sm font-bold" style={{ color: brandStyles.body_text }}>Title</th>
                <th className="p-3 text-left text-sm font-bold" style={{ color: brandStyles.body_text }}>Price</th>
                <th className="p-3 text-left text-sm font-bold" style={{ color: brandStyles.body_text }}>Category</th>
                <th className="p-3 text-left text-sm font-bold" style={{ color: brandStyles.body_text }}>Location</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => <TableSkeleton key={i} brandStyles={brandStyles} />)
              ) : offers.length > 0 ? (
                <>
                  {offers.map((offer) => (
                    <TableCard
                      key={offer.id}
                      offer={offer}
                      deleteOffer={deleteOffer}
                      brandStyles={brandStyles}
                      vendor={vendor}
                    />
                  ))}
                </>
              ) : (
                <tr>
                  <td colSpan={5} className="text-center p-6 rounded-xl">
                    No offers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-4 max-lg:grid-cols-2 max-h-[700px] overflow-x-hidden py-5 overflow-y-auto">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <GridSkeleton key={i} brandStyles={brandStyles} />)
          ) : offers.length > 0 ? (
            <>
              {offers.map((offer) => (
                <div key={offer.id}>
                  <GridCard offer={offer} deleteOffer={deleteOffer} brandStyles={brandStyles} vendor={vendor} />
                </div>
              ))}
            </>
          ) : (
            <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>
          )}
        </div>
      )}
    </>
  );
};
