'use client';

import { Offer, User } from '@/types';
import { convertPrice } from '@/utils/currencyConverter';
import moment from 'moment';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AiFillMinusCircle } from 'react-icons/ai';
import { BsClock } from 'react-icons/bs';
import { IoIosRemoveCircleOutline } from 'react-icons/io';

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

/* ────────────────────── SKELETONS ────────────────────── */
const GridSkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <div
    className="rounded-xl w-full overflow-hidden border-2 animate-pulse"
    style={{ borderColor: `${brandStyles.primary}20` }}
  >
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

const ListSkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <div
    className="rounded-xl w-full overflow-hidden border-2 animate-pulse"
    style={{ borderColor: `${brandStyles.primary}20` }}
  >
    <div className="flex items-center p-3">
      <div className="h-[50px] w-[50px] bg-[var(--light)] rounded" />
      <div className="ml-3 flex-1 space-y-2">
        <div className="h-4 bg-[var(--light)] rounded w-3/4" />
        <div className="h-3 bg-[var(--light)] rounded w-1/4" />
      </div>
    </div>
  </div>
);

const MasonrySkeleton = ({ brandStyles }: { brandStyles: BrandStyle }) => (
  <div
    className="rounded-xl w-full overflow-hidden border-2 animate-pulse"
    style={{ borderColor: `${brandStyles.primary}20` }}
  >
    <div className="h-60 w-full bg-[var(--light)] rounded-t-xl" />
    <div className="p-3 space-y-2 bg-opacity-50">
      <div className="h-4 bg-[var(--light)] rounded w-3/4" />
      <div className="h-3 bg-[var(--light)] rounded w-1/4" />
    </div>
  </div>
);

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

/* ────────────────────── CARD COMPONENTS ────────────────────── */
type CardProps = {
  offer: Offer;
  deleteOffer: (id: string | null) => void;
  brandStyles: BrandStyle;
  vendor: User;
  displayPrice: string;               // <-- new
};

const GridCard = ({ offer, deleteOffer, brandStyles, vendor, displayPrice }: CardProps) => (
  <div
    className={`w-full overflow-hidden ${vendor.offerhover ?? 'bend'}`}
    style={{
      background: vendor.offerhover !== 'highlight' ? brandStyles.secondary : '',
      border:
        vendor.offerhover !== 'highlight' ? '0px' : `1px solid ${brandStyles.secondary}`,
      borderRadius: `${vendor.hero?.buttonStyle}px`,
    }}
  >
    <Link href={`/offer/${offer.id}`}>
      {offer.media?.[0]?.type === 'video' ? (
        <video
          src={offer.media[0].url}
          autoPlay
          loop
          muted
          className="h-40 w-full object-cover z-0"
          style={{
            borderTopLeftRadius: `${vendor.hero?.buttonStyle}px`,
            borderTopRightRadius: `${vendor.hero?.buttonStyle}px`,
          }}
        />
      ) : (
        <Image
          width={500}
          height={500}
          src={offer.media?.[0]?.url ?? '/dummy.webp'}
          alt={offer.title ?? 'Offer'}
          className="h-40 w-full object-cover z-0"
          style={{
            borderTopLeftRadius: `${vendor.hero?.buttonStyle}px`,
            borderTopRightRadius: `${vendor.hero?.buttonStyle}px`,
          }}
          priority
        />
      )}
      <div className="p-3">
        <div
          className="text-sm truncate font-semibold group mb-2"
          style={{ color: brandStyles.body_text }}
        >
          {offer.title ?? 'Untitled'}
        </div>

        {/* ---- PRICE ---- */}
        <div className="text-xs flex flex-col w-full">
          {offer.old_price && offer.old_price === `${displayPrice} ${offer.priceunit}` ? null : offer.old_price ? (
            <span className="text-[10px] flex gap-1" style={{ color: brandStyles.body_text }}>
              Was <i className="line-through">{offer.old_price}</i>
            </span>
          ) : null}
          <div className="flex w-full gap-1 font-semibold">
            Now
            <span
              className="px-1"
              style={{
                background: brandStyles.body_background,
                color: brandStyles.accent,
                borderRadius: `${vendor.hero?.buttonStyle}px`,
              }}
            >
              {displayPrice}
            </span>
            <span className="font-light" style={{ color: brandStyles.body_text }}>
              {offer.priceunit ?? ''}
            </span>
          </div>
        </div>
      </div>
    </Link>

    <div className="flex items-center justify-between gap-2 px-3 pb-2">
      <IoIosRemoveCircleOutline
        onClick={() => deleteOffer(offer.id)}
        className="text-3xl cursor-pointer"
        style={{ color: brandStyles.accent }}
      />
      <span className="flex items-center gap-1 text-[10px]" style={{ color: brandStyles.body_text }}>
        <BsClock />
        {moment(offer.updatedat).fromNow()}
      </span>
    </div>
  </div>
);

const ListCard = ({ offer, deleteOffer, brandStyles, vendor, displayPrice }: CardProps) => (
  <div
    className={`w-full overflow-hidden ${vendor.offerhover ?? 'bend'}`}
    style={{
      background: vendor.offerhover !== 'highlight' ? brandStyles.secondary : '',
      border:
        vendor.offerhover !== 'highlight' ? '0px' : `1px solid ${brandStyles.secondary}`,
      borderRadius: `${vendor.hero?.buttonStyle}px`,
    }}
  >
    <div className="flex items-center justify-between p-2">
      <Link href={`/offer/${offer.id}`} className="flex items-center">
        {offer.media?.[0]?.type === 'video' ? (
          <video
            src={offer.media[0].url}
            autoPlay
            loop
            muted
            className="h-[60px] w-[60px] object-cover rounded"
          />
        ) : (
          <Image
            width={60}
            height={60}
            src={offer.media?.[0]?.url ?? '/dummy.webp'}
            alt={offer.title ?? 'Offer'}
            className="h-[60px] w-[60px] object-cover rounded"
            priority
          />
        )}
        <div className="ml-3 flex-1">
          <div
            className="text-sm truncate font-semibold group mb-2"
            style={{ color: brandStyles.body_text }}
          >
            {offer.title ?? 'Untitled'}
          </div>

          {/* ---- PRICE ---- */}
          <div className="text-xs flex flex-col w-full">
            {offer.old_price && offer.old_price === `${displayPrice} ${offer.priceunit}` ? null : offer.old_price ? (
              <span className="text-[10px] flex gap-1" style={{ color: brandStyles.body_text }}>
                Was <i className="line-through">{offer.old_price}</i>
              </span>
            ) : null}
            <div className="flex w-full gap-1 font-semibold">
              Now
              <span
                className="px-1"
                style={{
                  background: brandStyles.body_background,
                  color: brandStyles.accent,
                  borderRadius: `${vendor.hero?.buttonStyle}px`,
                }}
              >
                {displayPrice}
              </span>
              <span className="font-light" style={{ color: brandStyles.body_text }}>
                {offer.priceunit ?? ''}
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="flex flex-col items-end">
        <IoIosRemoveCircleOutline
          onClick={() => deleteOffer(offer.id)}
          className="text-2xl cursor-pointer"
          style={{ color: brandStyles.accent }}
        />
        <div className="flex items-center gap-1 text-[10px]" style={{ color: brandStyles.body_text }}>
          <BsClock />
          {moment(offer.updatedat).fromNow()}
        </div>
      </div>
    </div>
  </div>
);

const MasonryCard = ({
  offer,
  deleteOffer,
  brandStyles,
  vendor,
  displayPrice,
}: CardProps) => {
  const [isShow, setIsShow] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setIsShow(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseEnter={() => setIsShow(true)}
      onMouseLeave={() => setIsShow(false)}
      onClick={() => setIsShow((p) => !p)}
      className={`overflow-hidden w-full relative flex items-center justify-center ${vendor.offerhover ?? 'bend'}`}
      style={{ borderRadius: `${vendor.hero?.buttonStyle}px` }}
    >
      {offer.media?.[0]?.type === 'video' ? (
        <video
          src={offer.media[0].url}
          autoPlay
          muted
          loop
          className="w-full rounded object-contain"
          style={{ borderRadius: `${vendor.hero?.buttonStyle}px` }}
        />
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

      {isShow && (
        <>
          <Link
            href={`/offer/${offer.id}`}
            className="p-3 absolute backdrop-blur-[5px]"
            style={{ background: `${brandStyles.secondary}ea`, color: brandStyles.body_text }}
          >
            <div>{displayPrice}</div>
            {offer.old_price && offer.old_price !== `${displayPrice} ${offer.priceunit}` ? (
              <i className="text-[10px] line-through">{offer.old_price}</i>
            ) : null}
          </Link>
          <AiFillMinusCircle
            onClick={() => deleteOffer(offer.id)}
            className="text-2xl cursor-pointer shadow-lg hover:scale-110 transition-all duration-300 ease-in-out absolute top-1 left-1"
            style={{ color: brandStyles.secondary, borderRadius: '50%' }}
          />
        </>
      )}
    </div>
  );
};

const TableCard = ({ offer, deleteOffer, brandStyles, vendor, displayPrice }: CardProps) => (
  <tr
    className={`border-b ${vendor.offerhover ?? 'bend'}`}
    style={{ borderColor: `${brandStyles.primary}20` }}
  >
    <td className="p-3">
      <Link href={`/offer/${offer.id}`}>
        {offer.media?.[0]?.type === 'video' ? (
          <video
            src={offer.media[0].url}
            autoPlay
            loop
            muted
            className="h-[50px] w-[50px] object-cover rounded"
          />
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
      </Link>
    </td>

    <td className="p-3">
      <Link
        href={`/offer/${offer.id}`}
        className="text-sm font-semibold group"
        style={{ color: brandStyles.body_text }}
      >
        {offer.title ?? 'Untitled'}
      </Link>
    </td>

    <td className="p-3">
      <Link href={`/offer/${offer.id}`} className="flex gap-2 flex-wrap">
        {offer.old_price && offer.old_price !== `${displayPrice} ${offer.priceunit}` ? (
          <i className="text-[10px]">{offer.old_price}</i>
        ) : null}
        <span>
          is now
          <span className="text-xs font-semibold" style={{ color: brandStyles.accent }}>
            <span
              className="rounded-3xl px-1"
              style={{ background: brandStyles.body_background }}
            >
              {displayPrice}
            </span>
            <span className="font-light" style={{ color: brandStyles.body_text }}>
              {offer.priceunit ?? ''}
            </span>
          </span>
        </span>
      </Link>
    </td>

    <td className="p-3 text-sm" style={{ color: brandStyles.body_text }}>
      {offer.category ?? 'N/A'}
    </td>

    <td className="p-3 text-sm" style={{ color: brandStyles.body_text }}>
      <div className="flex items-center justify-between gap-1">
        <span>{offer.location ?? 'N/A'}</span>
        <span className="flex items-center gap-1 text-[10px]">
          <BsClock />
          {moment(offer.updatedat).fromNow()}
          <IoIosRemoveCircleOutline
            onClick={() => deleteOffer(offer.id)}
            className="text-2xl cursor-pointer"
            style={{ color: brandStyles.accent }}
          />
        </span>
      </div>
    </td>
  </tr>
);

/* ────────────────────── MAIN LIST COMPONENT ────────────────────── */
export const OfferList = ({
  offers,
  isLoading,
  deleteOffer,
  brandStyles,
  vendor,
  user,                     // <-- NEW: needed for country-based conversion
}: {
  offers: Offer[];
  isLoading: boolean;
  deleteOffer: (offerId: string | null) => void;
  brandStyles: BrandStyle;
  vendor: User;
  user?: User;              // optional – fallback to empty string if not passed
}) => {
  /* ---- Convert every offer price once (memoised per offer) ---- */
  const [priceMap, setPriceMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const convertAll = async () => {
      const country = user?.country ?? '';
      const map: Record<string, string> = {};

      await Promise.all(
        offers.map(async (o) => {
          if (o.id && typeof o.price === 'number') {
            map[o.id] = await convertPrice(o.price, country);
          }
        })
      );

      setPriceMap(map);
    };

    if (offers.length) convertAll();
  }, [offers, user?.country]);

  const getDisplayPrice = (offerId: string) => priceMap[offerId] ?? '';

  /* ---- Render the right layout ---- */
  const renderCard = (offer: Offer) => {
    const displayPrice = getDisplayPrice(offer.id ?? '');
    const common = {
      offer,
      deleteOffer,
      brandStyles,
      vendor,
      displayPrice,
    };

    switch (vendor.offerdisplay) {
      case 'grid':
        return <GridCard key={offer.id} {...common} />;
      case 'list':
        return <ListCard key={offer.id} {...common} />;
      case 'masonry':
        return <MasonryCard key={offer.id} {...common} />;
      case 'table':
        return <TableCard key={offer.id} {...common} />;
      default:
        return <GridCard key={offer.id} {...common} />;
    }
  };

  const skeleton = (Skeleton: React.FC<{ brandStyles: BrandStyle }>) =>
    Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} brandStyles={brandStyles} />);

  return (
    <>
      {vendor.offerdisplay === 'grid' ? (
        <div className="grid max-sm:grid-cols-1 gap-5 px-5 grid-cols-4 max-lg:grid-cols-2 max-h-[700px] overflow-x-hidden py-5 overflow-y-auto">
          {isLoading
            ? skeleton(GridSkeleton)
            : offers.length
              ? offers.map(renderCard)
              : <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>}
        </div>
      ) : vendor.offerdisplay === 'list' ? (
        <div className="grid px-5 max-sm:grid-cols-1 gap-5 grid-cols-2 max-lg:grid-cols-2 max-h-[700px] overflow-x-hidden py-5 overflow-y-auto">
          {isLoading
            ? skeleton(ListSkeleton)
            : offers.length
              ? offers.map(renderCard)
              : <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>}
        </div>
      ) : vendor.offerdisplay === 'masonry' ? (
        <div className="max-h-[700px] px-5 masonry justify-center overflow-x-hidden overflow-y-auto">
          {isLoading
            ? skeleton(MasonrySkeleton)
            : offers.length
              ? offers.map(renderCard)
              : <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>}
        </div>
      ) : vendor.offerdisplay === 'table' ? (
        <div className="max-h-[700px] px-5 overflow-x-auto py-5">
          <table className="w-full border-collapse">
            <thead>
              <tr
                className="border-b"
                style={{ background: brandStyles.secondary, borderColor: `${brandStyles.primary}20` }}
              >
                <th className="p-3 text-left text-sm font-semibold" style={{ color: brandStyles.body_text }}>
                  Media
                </th>
                <th className="p-3 text-left text-sm font-semibold" style={{ color: brandStyles.body_text }}>
                  Title
                </th>
                <th className="p-3 text-left text-sm font-semibold" style={{ color: brandStyles.body_text }}>
                  Price
                </th>
                <th className="p-3 text-left text-sm font-semibold" style={{ color: brandStyles.body_text }}>
                  Category
                </th>
                <th className="p-3 text-left text-sm font-semibold" style={{ color: brandStyles.body_text }}>
                  Location
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? skeleton(TableSkeleton)
                : offers.length
                  ? offers.map(renderCard)
                  : <tr>
                      <td colSpan={5} className="text-center p-6 rounded-xl">
                        No offers found.
                      </td>
                    </tr>}
            </tbody>
          </table>
        </div>
      ) : (
        /* default = grid */
        <div className="grid max-sm:grid-cols-1 gap-5 px-5 grid-cols-4 max-lg:grid-cols-2 max-h-[700px] overflow-x-hidden py-5 overflow-y-auto">
          {isLoading
            ? skeleton(GridSkeleton)
            : offers.length
              ? offers.map(renderCard)
              : <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>}
        </div>
      )}
    </>
  );
};