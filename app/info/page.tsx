'use client';

import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { CurrentUser, useUser } from '@/context/UserContext';
import { User } from '@/types';
import { FaCrown, FaHandHoldingHeart } from 'react-icons/fa';
import { NotificationIcon } from '@/components/NotificationIcon';
import { MdGroup, MdOutlineLoyalty } from 'react-icons/md';
import { LiaHandshakeSolid } from 'react-icons/lia';

  const heroTexts = [
  'Build your own FREE business webpage in seconds, no tech skills needed!',
  'Post UNLIMITED offers, reach loyal customers instantly, and grow your brand for FREE.',
  'Write exactly what you NEED, set your price, and get vendors chasing YOU, not the other way around.',
  'Join Group Buys to get 20-70% off bulk deals. Support others with a tap and be recognized as a top contributor!',
];

const HeroSection = ({ user }: { user: User | CurrentUser | null }) => {
  const controls = useAnimation();
  const [currentTextIndex, setCurrentTextIndex] = useState(0);

  useEffect(() => {
    controls.start({ opacity: 1, y: 0, transition: { duration: 1, ease: 'easeOut' } });

    let timeout: NodeJS.Timeout;

    const cycleText = () => {
      timeout = setTimeout(() => {
        setCurrentTextIndex((prev) => (prev + 1) % heroTexts.length);
        cycleText();
      }, 8000);
    };

    cycleText();

    return () => clearTimeout(timeout);
  }, [controls]);

  return (
    <section className="relative bggrad text-[var(--black)] py-20 max-sm:py-10 rounded-b-3xl">
      <div className="max-w-7xl mx-auto px-5 flex flex-col items-center text-center">
        <motion.h1
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="text-7xl max-lg:text-5xl max-sm:text-4xl font-extrabold mb-6 leading-tight text-[var(--primary)]"
        >
          Your Business. Your Voice. <br />
          <span className="text-[var(--black)]">Your Community.</span>
        </motion.h1>
        <AnimatePresence mode="wait">
         <motion.p
            key={currentTextIndex}
            initial={{ opacity: 0, scale: 0.7, y: 20 }}
            animate={{ 
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { type: "spring", stiffness: 300, damping: 20 }
            }}
            exit={{ opacity: 0, scale: 0.7, y: -20, transition: { duration: 0.3 } }}
            className="text-xl max-lg:text-lg max-sm:text-base font-medium max-w-4xl mb-10 text-[var(--black)] leading-relaxed"
          >
            {heroTexts[currentTextIndex]}
          </motion.p>
        </AnimatePresence>
<motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={controls}
          className="flex gap-5 max-sm:flex-col max-sm:w-full"
        >
          <Link
            href={user?.title ?? '/new'}
            className="px-8 py-4 max-sm:w-full rounded-full bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] font-bold transition-all text-base shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            Start FREE Webpage Now
          </Link>
          <Link
            href="/#market"
            className="px-8 py-4 max-sm:w-full rounded-full border-2 border-[var(--primary)] text-[var(--black)] hover:bg-[var(--primary)] hover:text-[var(--white)] font-bold transition-all text-base"
          >
            Explore Market
          </Link>
        </motion.div>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 1 } }}
          className="mt-8 text-sm font-light text-[var(--dark)]"
        >
          Trusted by <b>5,000+</b> vendors, mamas, mechanics, and dreamers in Nigeria
        </motion.p>
      </div>
    </section>
  );
};

const WhatYouCanDoSection = () => {
  const controls = useAnimation();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({ opacity: 1, x: 0, transition: { duration: 0.8, ease: 'easeOut' } });
        }
      },
      { threshold: 0.2 }
    );

    const section = document.getElementById('what-you-can-do');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

  const features = [
    {
      title: 'Your FREE Webpage (Brandpage)',
      description:
        'No website? No problem. Get your own page at skwermkt.com/your-brand-name in 30 seconds. Add your photo, about, bank details, socials. Pick a design: Minimal, Vibrant, Modern, Elegant. Change colors, fonts, hover effects (Lift, Pulse, Tilt). Share your link, customers follow you and get notified when you post new offers. Track visits. Grow loyalists. All FREE.',
      video: { dark: '/landscape-brandpage.mp4', light: '/landscape-brandpage.mp4' },
      thumbnail: { dark: '/thumbnails/ls-bp.webp', light: '/thumbnails/ls-bp.webp' }
    },
    {
      title: 'Post UNLIMITED Offers',
      description:
        'Sell anything: food, repairs, fashion, cars, services. Upload 3+ photos or videos. Set price, location, category. Post, your loyalists get instant alerts. Want more reach? Pay once per offer to alert non-followers whose "I Need" matches yours. Chat privately. Use escrow for safe payment. Bypass escrow if you trust. Every sale signed for reliability.',
      video: { dark: '/landscape-offer-dark.mp4', light: '/landscape-offer-lite.mp4' },
      thumbnail: { dark: '/thumbnails/ls-o.webp', light: '/thumbnails/ls-o.webp' }
    },
    {
      title: 'Write "I NEED" — Get Offers Fast',
      description:
        'Tired of searching? Write exactly what you want: "I need a phone under ₦50k in Port Harcourt". Set your budget, location, category. Vendors see it, if they match, they get notified. You get messages instantly. Chat. Agree. Pay via escrow (safe) or direct. Sign contract. Report fraud. Get refunds. All in one place.',
      video: { dark: '/landscape-need-dark.mp4', light: '/landscape-need-lite.mp4' },
      thumbnail: { dark: '/thumbnails/ls-n-d.webp', light: '/thumbnails/ls-n-l.webp' }
    },
  ];

  return (
    <section id="what-you-can-do" className="max-sm:py-10">
      <div className="max-w-7xl mx-auto px-5 py-20 bg-gradient-to-b from-[var(--secondary)] to-[var(--white)] rounded-t-[60px] max-sm:rounded-[60px]">
        <h2 className="text-4xl max-sm:text-2xl font-bold text-center mb-6 text-[var(--black)]">
          3 Simple Steps to Success
        </h2>
        <p className="text-center max-w-3xl mx-auto mb-16 font-light text-[var(--dark)]">
          Whether you’re a mama with a local shop, a mechanic, a car seller, or just someone with a need, Skwermkt works for <b>YOU</b>.
        </p>
        {features.map((feature, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: index % 2 === 0 ? -100 : 100 }}
            animate={controls}
            className={`flex max-sm:flex-col gap-12 mb-20 ${index % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}
          >
           <div className="w-1/2 max-sm:w-full">
              {/* Light video */}
              <Link href={feature.video.light}>
              <video
                poster={feature.thumbnail.light}
                src={feature.video.light}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-auto max-sm:h-48 object-cover rounded-xl shadow-lg dark:hidden"
              />
              </Link>
              {/* Dark video */}
              <Link href={feature.video.dark}>
              <video
                poster={feature.thumbnail.dark}
                src={feature.video.dark}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-auto max-sm:h-48 object-cover rounded-xl shadow-lg hidden dark:block"
              />
              </Link>
            </div>
            <div className="w-1/2 max-sm:w-full">
             <h3 className="text-2xl max-sm:text-xl font-bold mb-4 text-[var(--black)]">
                {index + 1}. {feature.title}
              </h3>
             <p className="font-light text-[var(--dark)] leading-relaxed">
                {feature.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

const IrresistibleFeaturesSection = () => {
  const controls = useAnimation();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
         controls.start({ opacity: 1, scale: 1, transition: { duration: 0.8 } });
        }
      },
      { threshold: 0.2 }
    );

    const section = document.getElementById('features');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

  const features = [
    {
      icon: <MdGroup className="text-4xl text-[var(--primary)]" />,
      title: 'Group Buy = BIG Savings',
      description: 'Need 20 phones? Create a group buy: ₦14,000 → ₦10,000 each. Vendor sells 20 at once. You save 30%. Anyone can start. Escrow holds money until ALL receive. Safe. Fair. Win-win.',
    },
    {
      icon: <FaHandHoldingHeart className="text-4xl text-[var(--accent)]" />,
      title: 'Support & Be Seen',
      description: 'Love an offer? Tap "Support" — send 4% to 29% of price. Vendor gets cash instantly. You appear in their Top 10 Supporters list. No reward expected — just goodwill. But top supporters get recognition. Maybe even real gifts during events!',
    },
    {
      icon: <MdOutlineLoyalty className="text-4xl text-[var(--danger)]" />,
      title: '100 Loyalists = VIP Forever',
      description: 'Get 100 followers → unlock VIP for life: featured listings, match alerts, priority support. All FREE. Your community is your currency.',
    },
    {
      icon: <LiaHandshakeSolid className="text-4xl text-[var(--black)]" />,
      title: 'Escrow = Zero Risk',
      description: 'Pay → money held → vendor delivers → you sign "bought" → vendor gets paid. Fraud? Report → money back. Every deal signed. Trust built in.',
    },
  ];

  return (
    <section id="irresistible" className="py-20 max-sm:py-10 bg-gradient-to-b from-[var(--secondary)] to-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5">
       <h2 className="text-5xl max-sm:text-3xl font-bold text-center mb-16 text-[var(--black)]">
          Why You’ll Never Leave Skwermkt
        </h2>
        <div className="grid lg:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={controls}
              className="p-6 bg-[var(--white)] rounded-2xl shadow-lg text-center hover:shadow-2xl transition-shadow"
            >
              <div className="mb-4 flex justify-center">{feature.icon}</div>
              <h3 className="text-lg font-bold mb-2 text-[var(--black)]">{feature.title}</h3>
              <p className="text-sm font-light text-[var(--dark)]">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const CommunitySection = () => {
  const controls = useAnimation();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({ opacity: 1, y: 0, transition: { duration: 1, ease: 'easeOut' } });
        }
      },
      { threshold: 0.2 }
    );

    const section = document.getElementById('community');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

  return (
    <section id="community" className="py-20 bg-[url('/community.webp')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-[var(--white)]/80"></div>
      <div className="relative max-w-7xl mx-auto px-5 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="text-4xl max-sm:text-2xl font-bold mb-6 text-[var(--primary)]"
        >
          A Marketplace That Feels Like Home
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="font-light max-w-3xl mx-auto mb-8 text-[var(--black)] text-lg"
        >
          Skwermkt is for <b>everyone</b>: the mama selling akara, the mechanic fixing cars, the student needing a laptop, the car dealer closing big deals. 
          Post offers. Write needs. Join group buys. Support others. Build trust. Grow together. 
          <b> No hidden fees. No gambling. Just real people helping real people.</b>
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 50 }} animate={controls}>
          <Link
            href="/"
            className="px-8 py-4 rounded-full bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] font-bold text-base"
          >
            Join the Community
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

const SuccessStoriesSection = () => {
  const controls = useAnimation();
  const [currentPage, setCurrentPage] = useState(0);
  const [cardsPerPage, setCardsPerPage] = useState(3);

  const stories = [
    {
      name: 'Mama Ayo’s Kitchen',
      quote: 'I sell small chops with no shop, just my phone. Skwermkt gave me a website in 5 minutes, and now I get orders daily from loyalists!',
      category: 'Personal Chef',
      visit: true,
    },
    {
      name: 'Chidi’s Tech Fix',
      quote: 'I posted my phone repair service and got 3 needs matched the same day. The private chat made closing deals so easy!',
      category: 'Phone Repairs',
      visit: true,
    },
    {
      name: 'Ada’s Fashion Hub',
      quote: 'My tailoring business went from local to online with a free website. I hit 1,000 loyalists and became VIP for free!',
      category: 'Tailoring',
      visit: true,
    },
    {
      name: 'vegiran',
      quote: 'I requested a phone, for a very low price. immediately there was someone to buy from',
      category: 'Customer',
    },
    {
      name: 'joseph',
      quote: 'I went to a new environment and i had no idea where i can get a hair cut near by, thanks to skmkt i found a good shop i can be going to',
      category: 'Customer',
    },
    {
      name: 'Rotie’s laundry',
      quote: 'My tailoring business went from local to online with a free website. I hit 100 loyalists and became VIP for free!',
      category: 'Cleaning service',
      visit: true,
    },
    {
      name: 'Mama Chidi’s Bakery',
      quote: 'I bake delightful cakes, just with my phone Skwermkt gave me a website in 2 minutes, and now I get orders daily from loyalists!',
      category: 'Personal Chef',
      visit: true,
    },
    {
      name: 'All day mechanic',
      quote: 'I posted my car repair service and got 3 needs matched the same day. The private chat made closing deals so easy!',
      category: 'Car Repairs',
      visit: true,
    },
    {
      name: 'Wash Mobile',
      quote: 'My car washing business went from local to online with a free website. I hit 100 loyalists (followers) and became VIP for free!',
      category: 'Car washing',
      visit: true,
    },
  ];

  const updateCardsPerPage = useCallback(() => {
    if (window.matchMedia('(max-width: 640px)').matches) {
      setCardsPerPage(1);
    } else if (window.matchMedia('(max-width: 1024px)').matches) {
      setCardsPerPage(2);
    } else {
      setCardsPerPage(3);
    }
  }, []);

  useEffect(() => {
    updateCardsPerPage();
    window.addEventListener('resize', updateCardsPerPage);
    return () => window.removeEventListener('resize', updateCardsPerPage);
  }, [updateCardsPerPage]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPage((prevPage) => {
        const maxPage = Math.ceil(stories.length / cardsPerPage) - 1;
        return prevPage >= maxPage ? 0 : prevPage + 1;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [cardsPerPage, stories.length]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({ opacity: 1, scale: 1, transition: { duration: 1, ease: 'easeOut' } });
        } else {
          controls.start({ opacity: 0, scale: 0.8 });
        }
      },
      { threshold: 0.2 }
    );

    const section = document.getElementById('success-stories');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

  const startIndex = currentPage * cardsPerPage;
  const displayedStories = stories.slice(startIndex, startIndex + cardsPerPage);

  return (
    <section id="success-stories" className="py-20 max-sm:py-10 bg-[var(--white)] min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-5 text-[var(--black)]">
          Real People, Real Wins
        </h2>
        <hr className="w-15 mb-20 mx-auto border-2 text-[var(--accent)] rounded-full" />
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`grid ${
              cardsPerPage === 3
                ? 'grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1'
                : cardsPerPage === 2
                ? 'grid-cols-2 max-sm:grid-cols-1'
                : 'grid-cols-1'
            } gap-8`}
          >
            {displayedStories.map((story, index) => (
              <motion.div
                key={`${story.name}-${startIndex}-${index}`}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="flex justify-center items-center"
              >
                <Link
                  href={story.visit ? `${process.env.NEXT_PUBLIC_APP_URL}/${story.name}` : '#'}
                  className="hover:border group h-full w-full hover:border-[var(--secondary)] bg-[var(--secondary)] lift rounded-xl shadow-md text-center p-6"
                >
                  <h3 className="text-lg font-semibold mb-2 text-[var(--black)]">{story.name}</h3>
                  <p className="font-light text-[var(--dark)] group-hover:text-[var(--black)] mb-2">
                    “{story.quote}”
                  </p>
                  <p className="text-sm text-[var(--primary)]">{story.category}</p>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

const PremiumSection = () => {
  const controls = useAnimation();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({ opacity: 1, scale: 1, transition: { duration: 1, ease: 'easeOut' } });
        }
      },
      { threshold: 0.2 }
    );

    const section = document.getElementById('premium');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

const plans = [
    { duration: '24 Hours', priceNGN: '₦500', perks: 'Test VIP, see the difference!' },
    { duration: '3 Days', priceNGN: '₦1,200', perks: 'Perfect for events or launches' },
    { duration: '1 Week', priceNGN: '₦3,000', perks: 'Max exposure. Grow fast.' },
  ];

  return (
   <section id="premium" className="py-20 bg-gradient-to-b from-[var(--white)] via-[var(--light)] to-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5 text-center">
        <motion.h2
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="text-5xl max-sm:text-3xl font-bold mb-6 text-[var(--black)]"
        >
          Only Pay for VIP (Optional)
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="font-light max-w-3xl mx-auto mb-12 text-[var(--dark)] text-lg"
        >
          Everything is <b>free forever</b>. Pay only if you want <b>VIP</b>: featured listings, match alerts, more media files, priority in group buys. 
          Or grow to <b>100 loyalists → VIP for life, no payment ever</b>.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto"
        >
          {plans.map((plan, i) => (
            <div key={i} className="p-8 bg-[var(--light)] rounded-2xl shadow-xl">
              <FaCrown className="text-4xl text-[var(--accent)] mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">{plan.duration}</h3>
              <p className="text-3xl font-bold text-[var(--primary)] mb-4">{plan.priceNGN}</p>
              <p className="font-light mb-6">{plan.perks}</p>
            </div>
          ))}
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.5 } }}
          className="mt-10 font-bold text-[var(--black)]"
        >
          Pro Tip: Your loyalists are your superpower. Grow to 100 → FREE VIP forever.
        </motion.p>
      </div>
    </section>
  );
};

const Footer = () => {
  return (
   <footer className="py-12 bg-[var(--black)] text-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5 text-center">
        <Image src="/logo.svg" width={50} height={50} alt="Skwermkt" className="mx-auto mb-4" />
        <p className="text-lg font-bold mb-2">Skwermkt</p>
        <p className="text-sm font-light max-w-2xl mx-auto mb-6">
          The only marketplace that gives you a <b>free webpage</b>, <b>escrow safety</b>, <b>group savings</b>, and <b>real community support</b> , Empowers everyone to Build, Buy and Sell with ease.
        </p>
        <div className="flex justify-center gap-6 text-xs">
          <Link href="/terms" className="hover:text-[var(--accent)]">Terms</Link>
          <Link href="/privacy" className="hover:text-[var(--accent)]">Privacy</Link>
          <Link href="mailto:support@skwermkt.com" className="hover:text-[var(--accent)]">Support</Link>
        </div>
        <p className="mt-6 text-xs">Made with ❤️ in Port Harcourt, Nigeria</p>
      </div>
    </footer>
  );
};

export default function InfoPage() {
  const { user } = useUser();

  return (
    <div className="w-full bg-[var(--white)] text-[var(--black)] lexend">
      <nav className="flex items-center justify-center py-4 bg-[var(--white)] sticky top-0 z-10">
        <div className='max-w-7xl flex items-center w-full px-5 justify-between mx-auto'>
          <span className='flex items-center text-[var(--black)] font-semibold'> Skwer<Image width={30} height={30} src={'/logo.svg'} alt='logo' /></span>
          <div className="flex items-center gap-4">
            <Link
              href={user ? '/i_need' : '/login'}
              className="px-4 py-2 rounded-3xl bg-[var(--primary)] font-semibold text-[var(--white)] hover:bg-[var(--black)] transition-colors text-sm"
            >
              Write a need
            </Link>
          </div>
        </div>
      </nav>
      <HeroSection user={user} />
      <WhatYouCanDoSection />
      <IrresistibleFeaturesSection />
      <SuccessStoriesSection />
      <PremiumSection />
      <CommunitySection />
      <Footer />
      {user && <NotificationIcon userId={user?.id ?? null} />}
    </div>
  );
}