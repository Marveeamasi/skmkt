import { ChangeEvent, SetStateAction, Dispatch, useState } from 'react';
import { User, SocialMedia, HeroSection, Footer, Media, BankAccount, themes, defaultTheme } from '@/types';
import { IoIosRemoveCircleOutline } from 'react-icons/io';
import Dropdown from './DropDown';
import { useMotionValue, motion } from 'framer-motion';

interface CustomizeCardProps {
  vendor: User;
  brandStyles: {
    primary: string;
    accent: string;
    secondary: string;
    topbar_text: string;
    topbar_background: string;
    body_background: string;
    body_text: string;
    hero_background: string;
    hero_text: string;
    brandname_text: string;
    button_text: string;
    title: string;
    heading: string;
    body: string;
    action: string;
  };
  fontFamilies: string[];
  socialMediaPlatforms: string[];
  handleCustomize: (field: string, value: string | Media | SocialMedia[] | HeroSection | Footer) => void;
  handleColorChange: (field: string, value: string) => void;
  addSocialMedia: () => void;
  updateSocialMedia: (index: number, field: keyof SocialMedia, value: string) => void;
  removeSocialMedia: (index: number) => void;
  addBankAccount: () => void;
  updateBankAccount: (index: number, field: keyof BankAccount, value: string | number) => void;
  removeBankAccount: (index: number) => void;
  handleBannerUpload: (file: File) => void;
  selectedThemeName: string;
  setSelectedThemeName: React.Dispatch<React.SetStateAction<string>>;
  setVendor: Dispatch<SetStateAction<User | null>>;
  isChangesMade: boolean;
  setIsChangesMade: Dispatch<SetStateAction<boolean>>;
  defaultTheme: defaultTheme;
  oldVendor: User | null;
}

const socialMediaPlaceholders: Record<string, string> = {
  Instagram: "https://instagram.com/username",
  Facebook: "https://facebook.com/username",
  LinkedIn: "https://linkedin.com/in/username",
  TikTok: "https://tiktok.com/@username",
  WhatsApp: "https://wa.me/2348043789023",
  Snapchat: "https://snapchat.com/add/username",
  YouTube: "https://youtube.com/@username",
  Twitter: "https://twitter.com/username",
};

export default function CustomizeCard({
  vendor,
  setVendor,
  brandStyles,
  fontFamilies,
  socialMediaPlatforms,
  handleCustomize,
  handleColorChange,
  addSocialMedia,
  updateSocialMedia,
  removeSocialMedia,
  addBankAccount,
  updateBankAccount,
  removeBankAccount,
  handleBannerUpload,
  selectedThemeName,
  setSelectedThemeName,
  isChangesMade,
  setIsChangesMade,
  defaultTheme,
  oldVendor,
}: CustomizeCardProps) {

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = () => setIsDragging(true);

const handleDragEnd = () => {
  setIsDragging(false);
};

  // Wrap handleThemeChange to track changes
  const handleThemeChange = (value: string) => {
    setIsChangesMade(true);
    const themeName = value;
    const selectedTheme = themeName === 'Default' ? defaultTheme : themes.find((theme) => theme.name === themeName);
    if (!selectedTheme) return;

    setSelectedThemeName(themeName);

    Object.entries(selectedTheme.colors).forEach(([key, value]) => {
      handleCustomize(`color-${key}`, value);
    });

    Object.entries(selectedTheme.fonts).forEach(([key, value]) => {
      handleCustomize(`font-${key}`, value);
    });

    handleCustomize('hero', selectedTheme.hero);
  };

  return (
   <motion.section
      drag
      dragMomentum={false}
      dragElastic={0}
      // NEW: no hard-coded constraints → we clamp manually in onDragEnd
      style={{ x, y, position: 'fixed', top: 0, left: 0, zIndex: 9999 }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className="w-full max-w-[90vw] md:max-w-[70%] cursor-move select-none"
      animate={{ scale: isDragging ? 1.02 : 1, opacity: isDragging ? 0.98 : 1 }}
      transition={{ type: 'spring', stiffness: 300 }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-[var(--white)] to-transparent cursor-grab active:cursor-grabbing flex items-center justify-center"
        onPointerDown={e => e.stopPropagation()}   // NEW
      >
        <div className="w-16 h-1 bg-[#88888840] rounded-full" />
      </div>

      <div className="pt-10">
        <div
          className="h-[600px] max-sm:h-[400px] border-2 border-[var(--dark)] transition-all w-full duration-300 ease-in-out rounded-2xl overflow-y-auto bg-[var(--white)] shadow-xl"
          style={{ transform: 'none' }}   // NEW: let motion handle translation
        >
    <section className="p-8 text-[var(--black)] w-full relative">
      {isChangesMade && (
          <button
            className='absolute top-12 text-xs left-2 px-4 py-1 border border-[var(--light)] text-[var(--black)] animate-pulse'
            onClick={(e) => {
              e.stopPropagation();               // NEW
                  setIsChangesMade(false);
                  setVendor(oldVendor);
            }}
            style={{ borderRadius: vendor.hero?.buttonStyle }}
          >
            undo all
          </button>
        )}
      <h2 className="text-3xl max-sm:text-lg font-bold mb-8 text-center text-[var(--black)]" style={{ fontFamily: brandStyles.heading }}>
        Customize Your Brand
      </h2>
      <div className='flex items-center gap-2 text-[var(--dark)] mb-10'>
        <Dropdown
          label="Select Theme"
          options={themes.map((theme) => theme.name)}
          onSelect={handleThemeChange}
          color={brandStyles.button_text}
          bg={brandStyles.primary}
        />
        {selectedThemeName}
      </div>
      <div className="flex flex-wrap items-center gap-5 max-sm:justify-center my-10">
        {Object.entries(vendor.colors ?? {}).map(([key, value]) => (
          <div key={key}>
            <label className="block text-sm font-medium mb-2 capitalize">{key?.replace(/_/g, ' ')}</label>
            <input
              type="color"
              value={value as string}
              onChange={(e) => handleColorChange(key, e.target.value)}
              className="w-full h-12"
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium mb-2">Brand Name</label>
          <input
            type="text"
            value={vendor.title ?? ''}
            onChange={(e: ChangeEvent<HTMLInputElement>) => handleCustomize('title', e.target.value)}
            className="w-full p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
            aria-label="Brand Name"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">About</label>
          <textarea
            value={vendor.about ?? ''}
            onChange={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
              handleCustomize('about', e.target.value);
            }}
            className="w-full p-3 border text-[var(--dark)] border-[#88888830] rounded-lg resize-none overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
            rows={1}
            aria-label="About"
          />
        </div>
        {Object.entries(vendor.fonts ?? {}).map(([key, value]) => (
          <div key={key} className='flex items-center gap-2 text-[var(--dark)]'>
            <Dropdown
              label={`${key.charAt(0).toUpperCase() + key.slice(1)} Font`}
              options={fontFamilies}
              onSelect={(val) => handleCustomize(`font-${key}`, val)}
              font={value}
              color={brandStyles.button_text}
              bg={brandStyles.primary}
            />
            {value}
          </div>
        ))}
        <div className="md:col-span-2 mt-10">
          <h3 className="text-xl font-semibold mb-4 text-[var(--dark)]" style={{ fontFamily: brandStyles.heading}}>
            Hero Section
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium mb-2">Hero Title</label>
              <input
                type="text"
                value={vendor.hero?.title ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  handleCustomize('hero', { ...vendor.hero, title: e.target.value } as HeroSection)
                }
                className="w-full p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Description</label>
              <textarea
                value={vendor.hero?.description ?? ''}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = `${e.target.scrollHeight}px`;
                  handleCustomize('hero', { ...vendor.hero, description: e.target.value } as HeroSection);
                }}
                className="w-full p-3 border text-[var(--dark)] border-[#88888830] rounded-lg min-h-[50px] resize-none overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Description"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Action Button</label>
              <div className='flex gap-x-5'>
                <input
                  type="text"
                  value={vendor.hero?.actionText ?? ''}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    handleCustomize('hero', { ...vendor.hero, actionText: e.target.value } as HeroSection)
                  }
                  className="w-1/2 text-[var(--dark)] p-3 border border-[#88888830] rounded-lg mb-2 focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                  aria-label="Hero Action Button Text"
                />
                <input
                  type="text"
                  value={vendor.hero?.actionLink ?? ''}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    handleCustomize('hero', { ...vendor.hero, actionLink: e.target.value } as HeroSection)
                  }
                  className="w-1/2 text-[var(--dark)] p-3 border border-[#88888830] rounded-lg mb-2 focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                  placeholder="Action Link (e.g., # or URL)"
                  aria-label="Hero Action Button Link"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Banner</label>
              <input
                type="file"
                id="banner-upload"
                accept="image/jpeg,image/png,image/jpg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBannerUpload(file);
                }}
                style={{ color: brandStyles.body_text, background: brandStyles.secondary }}
                className="w-full p-3 py-2 file:mr-3 cursor-pointer file:border file:border-[var(--black)] file:py-1 file:px-2 file:rounded-[4px] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Banner Upload"
              />
            </div>
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Hero Layout"
                options={['split', 'centered']}
                onSelect={(val) => handleCustomize('hero', { ...vendor.hero, layout: val } as HeroSection)}
                color={brandStyles.button_text}
                bg={brandStyles.primary}
              />
              {vendor.hero?.layout}
            </div>
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Hero Button Style"
                options={['0', '9', '24']}
                onSelect={(val) => handleCustomize('hero', { ...vendor.hero, buttonStyle: val } as HeroSection)}
                color={brandStyles.button_text}
                bg={brandStyles.primary}
              />
              {vendor.hero?.buttonStyle}
            </div>
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Hero Text Background Width"
                options={['full', 'fit']}
                onSelect={(val) => handleCustomize('hero', { ...vendor.hero, bannerBlendWidth: val } as HeroSection)}
              />
              {vendor.hero?.bannerBlendWidth}
            </div>
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Hero Banner Style"
                options={['normal', 'rounded', 'normal full', 'rounded full']}
                onSelect={(val) => handleCustomize('hero', { ...vendor.hero, bannerStyle: val } as HeroSection)}
                color={brandStyles.button_text}
                bg={brandStyles.primary}
              />
              {vendor.hero?.bannerStyle}
            </div>
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Hero Banner Fit"
                options={['fill', 'cover', 'scale-down', 'contain']}
                onSelect={(val) => handleCustomize('hero', { ...vendor.hero, bannerFit: val } as HeroSection)}
                color={brandStyles.button_text}
                bg={brandStyles.primary}
              />
              {vendor.hero?.bannerFit}
            </div>
          </div>
        </div>
        <div className="md:col-span-2 mt-10 mb-5">
          <h3 className="text-xl font-semibold mb-4 text-[var(--dark)]" style={{ fontFamily: brandStyles.heading }}>
            Offers Style Section
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Offer Display"
                options={['grid', 'list', 'masonry', 'table']}
                onSelect={(val) => handleCustomize('offerdisplay', val)}
                color={brandStyles.button_text}
                bg={brandStyles.primary}
              />
              {vendor.offerdisplay}
            </div>
            <div className='flex items-center gap-2 text-[var(--dark)]'>
              <Dropdown
                label="Offer Effect"
                options={['none', 'bend', 'lift', 'tilt', 'swing', 'pulse', 'highlight']}
                onSelect={(val) => handleCustomize('offerhover', val)}
                color={brandStyles.button_text}
                bg={brandStyles.primary}
              />
              {vendor.offerhover}
            </div>
          </div>
        </div>
        <div className="md:col-span-2 mt-5 mb-20">
          <h3 className="text-xl font-semibold mb-4 text-[var(--dark)]" style={{ fontFamily: brandStyles.heading }}>
            Footer Section
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                value={vendor.footer?.email ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  handleCustomize('footer', { ...vendor.footer, email: e.target.value } as Footer)
                }
                className="w-full p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Footer Email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Phone</label>
              <input
                type="tel"
                value={vendor.footer?.phone ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  handleCustomize('footer', { ...vendor.footer, phone: e.target.value } as Footer)
                }
                className="w-full p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Footer Phone"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Social Media</label>
              {(vendor.footer?.socialMedia ?? []).map((sm: SocialMedia, index: number) => (
                <div key={index} className="flex gap-4 mb-4 items-center max-sm:flex-wrap">
                  <Dropdown
                    label={sm.platform}
                    options={socialMediaPlatforms}
                    onSelect={(val) => updateSocialMedia(index, 'platform', val)}
                    color={brandStyles.button_text}
                    bg={brandStyles.primary}
                  />
                  <input
                    type="url"
                    value={sm.url}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => updateSocialMedia(index, 'url', e.target.value)}
                    className="flex-1 p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    placeholder={socialMediaPlaceholders[sm.platform] || "Enter social media URL"}
                    aria-label={`Social Media URL ${index + 1}`}
                  />
                  <button
                    onClick={() => removeSocialMedia(index)}
                    className="p-2 rounded-full hover:bg-[#88888820] transition"
                    aria-label={`Remove Social Media ${index + 1}`}
                  >
                    <IoIosRemoveCircleOutline className="text-2xl" />
                  </button>
                </div>
              ))}
              <button
                onClick={addSocialMedia}
                className="p-3 px-5 text-sm font-medium hover:opacity-80 transition mb-5 border border-[var(--black) text-[var(--black)]"
                style={{ background: 'transparent', borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                aria-label="Add Social Media Link"
              >
                + Add Social Media
              </button>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Bank Accounts</label>
              {(vendor.footer?.bankAccounts ?? []).map((account: BankAccount, index: number) => (
                <div key={index} className="flex gap-4 mb-4 items-center flex-wrap">
                  <input
                    type="text"
                    placeholder="Account Name"
                    value={account.name}
                    onChange={(e) => updateBankAccount(index, 'name', e.target.value)}
                    className="max-sm:w-full sm:flex-1 p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    style={{ borderColor: brandStyles.primary }}
                    aria-label={`Bank Account Name ${index + 1}`}
                  />
                  <input
                    type="number"
                    placeholder="Account Number"
                    value={account.number || ''}
                    onChange={(e) => updateBankAccount(index, 'number', parseInt(e.target.value) || 0)}
                    className="max-sm:w-full sm:flex-1 p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    style={{ borderColor: brandStyles.primary }}
                    aria-label={`Bank Account Number ${index + 1}`}
                  />
                  <input
                    type="text"
                    placeholder="Bank Name"
                    value={account.bank}
                    onChange={(e) => updateBankAccount(index, 'bank', e.target.value)}
                    className="max-sm:w-full sm:flex-1 p-3 border text-[var(--dark)] border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    style={{ borderColor: brandStyles.primary }}
                    aria-label={`Bank Name ${index + 1}`}
                  />
                  <button
                    onClick={() => removeBankAccount(index)}
                    className="p-2 rounded-full hover:bg-[#88888820] transition"
                    aria-label={`Remove Bank Account ${index + 1}`}
                  >
                    <IoIosRemoveCircleOutline className="text-2xl" />
                  </button>
                </div>
              ))}
              <button
                onClick={addBankAccount}
                className="p-3 px-5 text-sm font-medium hover:opacity-80 transition border border-[var(--black) text-[var(--black)]"
                style={{ background: 'transparent', borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                aria-label="Add Bank Account"
              >
                + Add Bank Account
              </button>
            </div>
          </div>
        </div>
      </div>
  </section>
        </div>
      </div>
    </motion.section>
  );
}
