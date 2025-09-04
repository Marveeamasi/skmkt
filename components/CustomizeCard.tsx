import { ChangeEvent, useState, useEffect } from 'react';
import { User, SocialMedia, HeroSection, Footer, Media, BankAccount, Toast } from '@/types';
import { IoIosRemoveCircleOutline } from 'react-icons/io';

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
  setToast: (toast: Toast | null) => void; // Added for toast notifications
}

const socialMediaPlaceholders: Record<string, string> = {
  Instagram: "https://instagram.com/username",
  Facebook: "https://facebook.com/username",
  LinkedIn: "https://linkedin.com/in/username",
  TikTok: "https://tiktok.com/@username",
  WhatsApp: "https://wa.me/1234567890",
  Snapchat: "https://snapchat.com/add/username",
  YouTube: "https://youtube.com/@username",
  Twitter: "https://twitter.com/username",
};

const themes = [
  {
    name: 'Default',
    colors: {
      primary: '#4F7942',
          accent: '#ffae00',
          secondary: '#888888',
          topbar_background: '#ffffff',
          topbar_text: '#1a1a1a',
          body_background: '#f9f9f9',
          body_text: '#333333',
          hero_background: '#ffffff',
          hero_text: '#000000',
          brandname_text: "#4F7942",
          button_text: "#ffffff"
    },
    fonts: { title: 'dirt', heading: 'bubbles', body: 'manrope', action: 'manrope' },
    hero: {
      layout: 'split',
      title: 'Welcome to Your Brand',
      description: 'Discover our services and book your appointment today!',
      actionText: 'Book Now',
      actionLink: '#offers',
      buttonStyle: '0',
      bannerBlendWidth: 'full',
      bannerStyle: 'normal full',
      bannerFit: 'cover',
    },
  },
  {
    name: 'Modern',
    colors: {
      primary: '#1d3e87',
      accent: '#48737a',
      secondary: '#ededed',
      topbar_background: '#F9FAFB',
      topbar_text: '#111827',
      body_background: '#FFFFFF',
      body_text: '#1F2937',
      hero_background: '#F3F4F6',
      hero_text: '#111827',
      brandname_text: '#48737a',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'caveat', heading: 'montserrat', body: 'inter', action: 'poppins' },
    hero: {
      layout: 'center',
      title: 'Innovate with Us',
      description: 'Join the future of technology with our cutting-edge solutions.',
      actionText: 'Get Started',
      actionLink: '#',
      buttonStyle: '9',
      bannerBlendWidth: 'fit',
      bannerStyle: 'rounded',
      bannerFit: 'cover',
    },
  },
  {
    name: 'Minimal',
    colors: {
      primary: '#374151',
      accent: '#103889',
      secondary: '#E5E7EB',
      topbar_background: '#FFFFFF',
      topbar_text: '#4B5563',
      body_background: '#FAFAFA',
      body_text: '#374151',
      hero_background: '#F3F4F6',
      hero_text: '#111827',
      brandname_text: '#374151',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'opensans', heading: 'quicksand', body: 'inter', action: 'oxygen' },
    hero: {
      layout: 'split',
      title: 'Simplicity at Its Best',
      description: 'Experience clarity and elegance in every detail.',
      actionText: 'Explore More',
      actionLink: '#about',
      buttonStyle: '9',
      bannerBlendWidth: 'full',
      bannerStyle: 'normal',
      bannerFit: 'contain',
    },
  },
  {
    name: 'Vibrant',
    colors: {
      primary: '#F97316',
      accent: '#FACC15',
      secondary: '#515a6c',
      topbar_background: '#0F172A',
      topbar_text: '#FFFFFF',
      body_background: '#111827',
      body_text: '#F9FAFB',
      hero_background: '#1E293B',
      hero_text: '#FFFFFF',
      brandname_text: '#F97316',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'bungee', heading: 'poppins', body: 'lexend', action: 'lexend' },
    hero: {
      layout: 'split',
      title: 'Unleash Your Creativity',
      description: 'Bold designs and vibrant experiences await you!',
      actionText: 'Dive In',
      actionLink: '#portfolio',
      buttonStyle: '24',
      bannerBlendWidth: 'fit',
      bannerStyle: 'rounded full',
      bannerFit: 'cover',
    },
  },
  {
    name: 'Elegant',
    colors: {
      primary: '#9126d9',
      accent: '#c16701',
      secondary: '#f6f0ff',
      topbar_background: '#FAF7F5',
      topbar_text: '#1F2937',
      body_background: '#FFFFFF',
      body_text: '#374151',
      hero_background: '#020204',
      hero_text: '#ffffff',
      brandname_text: '#9126d9',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'pacifico', heading: 'playfair', body: 'merriweather', action: 'outfit' },
    hero: {
      layout: 'centered',
      title: 'Timeless Elegance',
      description: 'Crafted with sophistication for a lasting impression.',
      actionText: 'Discover Now',
      actionLink: '#services',
      buttonStyle: '0',
      bannerBlendWidth: 'full',
      bannerStyle: 'normal full',
      bannerFit: 'cover',
    },
  },
];

export default function CustomizeCard({
  vendor,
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
  setToast,
}: CustomizeCardProps) {
  const [originalVendor, setOriginalVendor] = useState<User | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Store the initial vendor state when the component mounts
  useEffect(() => {
    setOriginalVendor(JSON.parse(JSON.stringify(vendor))); // Deep copy to avoid mutating
  }, [vendor]);

  // Function to detect changes
  const detectChanges = () => {
    setHasChanges(true);
  };

  // Wrap handleCustomize to track changes
  const wrappedHandleCustomize = (field: string, value: string | Media | SocialMedia[] | HeroSection | Footer) => {
    handleCustomize(field, value);
    detectChanges();
  };

  // Wrap handleColorChange to track changes
  const wrappedHandleColorChange = (field: string, value: string) => {
    handleColorChange(field, value);
    detectChanges();
  };

  // Wrap handleBannerUpload to track changes
  const wrappedHandleBannerUpload = (file: File) => {
    handleBannerUpload(file);
    detectChanges();
  };

  // Wrap handleThemeChange to track changes
  const handleThemeChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const themeName = e.target.value;
    const selectedTheme = themes.find((theme) => theme.name === themeName);
    if (!selectedTheme) return;

    setSelectedThemeName(themeName);

    Object.entries(selectedTheme.colors).forEach(([key, value]) => {
      handleCustomize(`color-${key}`, value);
    });

    Object.entries(selectedTheme.fonts).forEach(([key, value]) => {
      handleCustomize(`font-${key}`, value);
    });

    handleCustomize('hero', selectedTheme.hero);
    detectChanges();
  };

  // Revert to original state
  const handleRevert = () => {
    if (originalVendor) {
      // Revert all fields
      handleCustomize('title', originalVendor.title ?? '');
      handleCustomize('about', originalVendor.about ?? '');
      handleCustomize('banner', originalVendor.banner ?? { type: 'image', url: '/dummy.webp' });
      if (originalVendor.colors) {
        Object.entries(originalVendor.colors).forEach(([key, value]) => {
          handleCustomize(`color-${key}`, value);
        });
      }
      if (originalVendor.fonts) {
        Object.entries(originalVendor.fonts).forEach(([key, value]) => {
          handleCustomize(`font-${key}`, value);
        });
      }
      handleCustomize('hero', originalVendor.hero ?? {
        layout: 'split',
        title: 'Welcome to Your Brand',
        description: 'Discover our services and book your appointment today!',
        actionText: 'Book Now',
        actionLink: '#offers',
        buttonStyle: '0',
        bannerBlendWidth: 'full',
        bannerStyle: 'normal full',
        bannerFit: 'cover',
      });
      handleCustomize('footer', originalVendor.footer ?? {
        email: vendor.email,
        phone: '+234-000-000-0000',
        socialMedia: [],
        bankAccounts: [],
      });
      setSelectedThemeName('Default'); // Reset theme to default or original
      setToast({ message: 'Back to previous setting', type: 'info' });
      setHasChanges(false);
    }
  };

  return (
    <section className="p-8 text-[var(--black)] w-full">
      {hasChanges && (
        <div className="mb-4 flex justify-end">
          <button
            onClick={handleRevert}
            className="p-2 px-4 text-sm font-medium hover:opacity-80 transition"
            style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
            aria-label="Revert to Previous Settings"
          >
            Previous
          </button>
        </div>
      )}
      <h2 className="text-3xl max-sm:text-lg font-bold mb-8 text-center text-[var(--black)]" style={{ fontFamily: brandStyles.heading }}>
        Customize Your Brand
      </h2>
      <div className="mb-10">
        <label className="block text-sm font-medium mb-2">Select Theme</label>
        <select
          value={selectedThemeName}
          onChange={handleThemeChange}
          className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
          aria-label="Select Customization Theme"
        >
          {themes.map((theme) => (
            <option key={theme.name} value={theme.name}>
              {theme.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-5 max-sm:justify-center my-10">
        {Object.entries(vendor.colors ?? {}).map(([key, value]) => (
          <div key={key}>
            <label className="block text-sm font-medium mb-2 capitalize">{key?.replace(/_/g, ' ')}</label>
            <input
              type="color"
              value={value as string}
              onChange={(e) => wrappedHandleColorChange(key, e.target.value)}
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
            onChange={(e: ChangeEvent<HTMLInputElement>) => wrappedHandleCustomize('title', e.target.value)}
            className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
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
              wrappedHandleCustomize('about', e.target.value);
            }}
            className="w-full p-3 border border-[#88888830] rounded-lg resize-none overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
            rows={1}
            aria-label="About"
          />
        </div>
        {Object.entries(vendor.fonts ?? {}).map(([key, value]) => (
          <div key={key}>
            <label className="block text-sm font-medium mb-2">{key.charAt(0).toUpperCase() + key.slice(1)} Font</label>
            <select
              value={value as string}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => wrappedHandleCustomize(`font-${key}`, e.target.value)}
              className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
              aria-label={`${key.charAt(0).toUpperCase() + key.slice(1)} Font`}
            >
              {fontFamilies.map((f) => (
                <option key={f} value={f} style={{ fontFamily: f }} className="capitalize">
                  {f.replace(/-/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="md:col-span-2">
          <h3 className="text-xl font-semibold mb-4" style={{ fontFamily: brandStyles.heading, color: brandStyles.primary }}>
            Hero Section
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium mb-2">Hero Layout</label>
              <select
                value={vendor.hero?.layout ?? 'split'}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, layout: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Layout"
              >
                <option value="split">Split (Text Left, Image Right)</option>
                <option value="centered">Centered (Text on Image)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Title</label>
              <input
                type="text"
                value={vendor.hero?.title ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, title: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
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
                  wrappedHandleCustomize('hero', { ...vendor.hero, description: e.target.value } as HeroSection);
                }}
                className="w-full p-3 border border-[#88888830] rounded-lg min-h-[50px] resize-none overflow-hidden focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Description"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Action Button</label>
              <input
                type="text"
                value={vendor.hero?.actionText ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, actionText: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg mb-2 focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Action Button Text"
              />
              <input
                type="text"
                value={vendor.hero?.actionLink ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, actionLink: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                placeholder="Action Link (e.g., # or URL)"
                aria-label="Hero Action Button Link"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Button Style</label>
              <select
                value={vendor.hero?.buttonStyle ?? '0'}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, buttonStyle: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Button Style"
              >
                <option value="0">Sharp corners</option>
                <option value="9">A little rounded</option>
                <option value="24">Rounded corners</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Text Background Width</label>
              <select
                value={vendor.hero?.bannerBlendWidth ?? 'full'}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, bannerBlendWidth: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Text Background Width"
              >
                <option value="full">Full</option>
                <option value="fit">Fit</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Banner</label>
              <input
                type="file"
                id="banner-upload"
                accept="image/jpeg,image/png,image/jpg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) wrappedHandleBannerUpload(file);
                }}
                style={{ color: brandStyles.button_text, background: brandStyles.primary }}
                className="w-full p-3 py-2 file:mr-3 cursor-pointer file:border file:border-[var(--black)] file:py-1 file:px-2 file:rounded-[4px] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Banner Upload"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Banner Style</label>
              <select
                value={vendor.hero?.bannerStyle ?? 'normal'}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, bannerStyle: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Banner Style"
              >
                <option value="normal">Normal</option>
                <option value="rounded">Rounded</option>
                <option value="normal full">Normal full</option>
                <option value="rounded full">Rounded full</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Hero Banner Fit</label>
              <select
                value={vendor.hero?.bannerFit ?? 'fill'}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  wrappedHandleCustomize('hero', { ...vendor.hero, bannerFit: e.target.value } as HeroSection)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Hero Banner Fit"
              >
                <option value="fill">Fill</option>
                <option value="cover">Cover</option>
                <option value="scale-down">Scale down</option>
                <option value="contain">Contain</option>
              </select>
            </div>
          </div>
        </div>
        <div className="md:col-span-2">
          <h3 className="text-xl font-semibold mb-4" style={{ fontFamily: brandStyles.heading, color: brandStyles.primary }}>
            Footer
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                value={vendor.footer?.email ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  wrappedHandleCustomize('footer', { ...vendor.footer, email: e.target.value } as Footer)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Footer Email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Phone</label>
              <input
                type="tel"
                value={vendor.footer?.phone ?? ''}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  wrappedHandleCustomize('footer', { ...vendor.footer, phone: e.target.value } as Footer)
                }
                className="w-full p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                aria-label="Footer Phone"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Social Media</label>
              {(vendor.footer?.socialMedia ?? []).map((sm: SocialMedia, index: number) => (
                <div key={index} className="flex gap-4 mb-4 items-center">
                  <select
                    value={sm.platform}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => updateSocialMedia(index, 'platform', e.target.value)}
                    className="w-1/3 p-3 border border-[#88888830] rounded-lg bg-[var(--white)] focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    aria-label={`Social Media Platform ${index + 1}`}
                  >
                    {socialMediaPlatforms.map((platform) => (
                      <option key={platform} value={platform}>{platform}</option>
                    ))}
                  </select>
                  <input
                    type="url"
                    value={sm.url}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => updateSocialMedia(index, 'url', e.target.value)}
                    className="w-2/3 p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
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
                className="p-3 px-5 text-sm font-medium hover:opacity-80 transition mb-10"
                style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                aria-label="Add Social Media Link"
              >
                + Add Social Media
              </button>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Bank Accounts</label>
              {(vendor.footer?.bankAccounts ?? []).map((account: BankAccount, index: number) => (
                <div key={index} className="flex gap-4 mb-4 items-center">
                  <input
                    type="text"
                    placeholder="Account Name"
                    value={account.name}
                    onChange={(e) => updateBankAccount(index, 'name', e.target.value)}
                    className="flex-1 p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    style={{ borderColor: brandStyles.primary }}
                    aria-label={`Bank Account Name ${index + 1}`}
                  />
                  <input
                    type="number"
                    placeholder="Account Number"
                    value={account.number || ''}
                    onChange={(e) => updateBankAccount(index, 'number', parseInt(e.target.value) || 0)}
                    className="flex-1 p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
                    style={{ borderColor: brandStyles.primary }}
                    aria-label={`Bank Account Number ${index + 1}`}
                  />
                  <input
                    type="text"
                    placeholder="Bank Name"
                    value={account.bank}
                    onChange={(e) => updateBankAccount(index, 'bank', e.target.value)}
                    className="flex-1 p-3 border border-[#88888830] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--black)]"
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
                className="p-3 px-5 text-sm font-medium hover:opacity-80 transition mb-10"
                style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                aria-label="Add Bank Account"
              >
                + Add Bank Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}