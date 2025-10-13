'use client';

import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { CurrentUser, useUser } from '@/context/UserContext';
import { BiMessageSquareEdit } from 'react-icons/bi';
import { User } from '@/types';
import { CiGlobe } from 'react-icons/ci';
import { FaCrown } from 'react-icons/fa';
import { NotificationIcon } from '@/components/NotificationIcon';
import { MdOutlineLoyalty } from 'react-icons/md';
import { LiaHandshakeSolid } from 'react-icons/lia';

// [UNCHANGED]: Utility to get greeting based on user's timezone
const getTimeBasedGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
};

// [REPLACED]: Added new text for community events feature
const heroTexts = [
  'You can BUILD your own business webpage in seconds, free, no tech skills, no stress at all!',
  'You can WRITE whatever you need, set your price as you want it, and connect with sellers instantly.',
  'You can SHARE your products or services (no limits) and reach loyal customers with one tap.',
  'Support quality offers in our Community Events and earn rewards while helping businesses grow!',
];

const HeroSection = ({ user }: { user: User | CurrentUser | null }) => {
  const controls = useAnimation();
  const [greeting, setGreeting] = useState('Good Morning');
  const [currentTextIndex, setCurrentTextIndex] = useState(0);

  // [UNCHANGED]: Initialize greeting and cycle hero texts
  useEffect(() => {
    setGreeting(getTimeBasedGreeting());
    controls.start({ opacity: 1, y: 0, transition: { duration: 1, ease: 'easeOut' } });

    let timeout: NodeJS.Timeout;

    const cycleText = () => {
      timeout = setTimeout(() => {
        setCurrentTextIndex((prev) => (prev + 1) % heroTexts.length);
        cycleText(); // re-run for the next one
      }, 10000); // 10s including enter + exit time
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
          className="text-6xl max-sm:text-4xl font-bold mb-6 gap-2 max-w-3xl text-[var(--primary)] flex flex-wrap justify-center items-center"
        >
          {greeting}, <span className='text-[var(--black)]'>Do you know?</span>
        </motion.h1>
        <AnimatePresence mode="wait">
          <motion.p
            key={currentTextIndex}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{
              opacity: 1,
              scale: 1,
              transition: {
                type: "spring",
                stiffness: 400,
                damping: 15,
                duration: 1,
              },
            }}
            exit={{
              opacity: 0,
              scale: 0.5,
              transition: { duration: 0.3 },
            }}
            className="text-lg max-sm:text-sm font-light max-w-xl mb-8 text-[var(--black)]"
          >
            {heroTexts[currentTextIndex]}
          </motion.p>
        </AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="flex gap-4 mt-10"
        >
          <Link
            href={user?.title ?? 'new'}
            className="px-6 py-3 max-sm:flex-[1] max-sm:flex max-sm:items-center max-sm:gap-2 rounded-3xl bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] font-semibold transition-colors text-sm"
          >
            Create Webpage Now!
          </Link>
          <Link
            href="/#search-bar"
            className="px-6 py-3 max-sm:flex-[1] max-sm:flex max-sm:items-center max-sm:gap-2 rounded-3xl border border-[var(--primary)] text-[var(--black)] hover:bg-[var(--primary)] hover:text-[var(--white)] transition-colors text-sm font-semibold"
          >
            Explore The Market
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

const WhatYouCanDoSection = () => {
  const controls = useAnimation();

  // [UNCHANGED]: Intersection observer for animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({ opacity: 1, x: 0, transition: { duration: 1, ease: 'easeOut' } });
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

  // [REPLACED]: Added new feature for community events
  const features = [
    {
      title: 'Your Free Webpage',
      description:
        `Create your own website in just few seconds at ${process.env.NEXT_PUBLIC_APP_URL}/your-name, no tech skills, no cost! Pick a theme (Minimal, Vibrant, Modern, or Elegant), add a hero banner, about section, social links, and bank details for easy payments. Customize fonts, colors, and hover effects like Lift, Pulse, or Tilt. Upload your details, hit save, and go live instantly. Check your dashboard to see visitor counts and grow your loyalists (followers)!`,
      video: {dark:'/landscape-brandpage.mp4', light:'/landscape-brandpage.mp4'},
      thumbnail: {dark: '/thumbnails/ls-bp.webp', light: '/thumbnails/ls-bp.webp'}
    },
    {
      title: 'Sell with Offers',
      description:
        'List your products or services in 3 easy steps: add 3+ media you want from your device, set your price, location, and category (like Catering or Phone Repairs), then publish to notify your loyalists (followers) instantly. Want more reach? Upgrade to VIP for featured listings and alerts to non-loyalists whose needs match your offer! Chat privately with buyers, track offer engagements, and visit your notification page for instant messages and need alerts.',
      video: {dark:'/landscape-offer-dark.mp4', light:'/landscape-offer-lite.mp4'},
      thumbnail: {dark: '/thumbnails/ls-o-d.webp', light: '/thumbnails/ls-o-l.webp'}
    },
    {
      title: 'Write Your Needs',
      description:
        'Looking for something? Post your need in few seconds: describe what you want, set your price, choose a category (like Hair Styling or Furniture), and add your location. Sellers matching your need get notified instantly, and you can chat privately to finalize deals. Your loyalists’ (followers) needs always trigger instant alerts for you, so check your notification page regularly for updates and messages. Rate offers to build trust and comment to connect with the Skwermkt community!',
      video: {dark:'/landscape-need-dark.mp4', light:'/landscape-need-lite.mp4'},
      thumbnail: {dark: '/thumbnails/ls-n-d.webp', light: '/thumbnails/ls-n-l.webp'}
    },
    // [ADDED]: New feature for community events
    {
      title: 'Patronize to Earn',
      description:
        'Join our Community Events to support quality offers and earn rewards! Contribute a small amount (8%–29% of the offer price) to back products or services you love. Each round, top supporters are rewarded with the full offer value, think of it as a thank you for fueling community growth! Patronizing VIP offers (from verified sellers) boosts your chances, encouraging high quality listings. Every contribution helps sellers thrive, and you could earn big in any round. Visit the Community tab to start supporting and earning today!',
      video: {dark:'/landscape-patronize-dark.mp4', light:'/landscape-patronize-lite.mp4'},
      thumbnail: {dark: '/thumbnails/ls-p-d.webp', light: '/thumbnails/ls-p-l.webp'}
    },
  ];

  return (
    <section id="what-you-can-do" className="max-sm:py-10">
      <div className="max-w-7xl mx-auto px-5 py-20 dark:bg-[#030301] bg-[#16140b0a] rounded-t-[60px] max-sm:rounded-[60px]">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-5 text-[var(--black)]">
          How Skwermkt Works for You
        </h2>
        <hr className="w-15 mb-20 mx-auto border-2 text-[var(--accent)] rounded-full" />
        {features.map((feature, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: index % 2 === 0 ? -100 : 100 }}
            animate={controls}
            className={`flex max-sm:flex-col gap-10 max-sm:gap-5 mb-16 max-sm:mb-10 ${index % 2 === 0 ? 'flex-row' : 'flex-row-reverse'
              }`}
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
                className="w-full h-auto max-sm:h-48 object-cover rounded-xl shadow-lg hidden dark:block"
              />
              </Link>
            </div>
            <div className="w-1/2 max-sm:w-full">
              <h3 className="text-xl max-sm:text-lg font-semibold mb-4 text-[var(--black)] max-sm:text-center">{feature.title}</h3>
              <p className="font-extralight text-[var(--black)] max-sm:text-center">{feature.description}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

const FeaturesSection = () => {
  const controls = useAnimation();

  // [UNCHANGED]: Intersection observer for animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({ opacity: 1, scale: 1, transition: { duration: 1, ease: 'easeOut' } });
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

  // [REPLACED]: Added new feature for community rounds
  const features = [
    {
      icon: <CiGlobe className="text-3xl text-[var(--black)]" />,
      title: 'Instant Webpage (Brandpage)',
      description: `Get ${process.env.NEXT_PUBLIC_APP_URL}/your-name with a hero image, about section, and footer. Customize fonts, colors, and layouts for free—no coding, no fees.`,
    },
    {
      icon: <MdOutlineLoyalty className="text-3xl text-[var(--accent)]" />,
      title: 'Grow Loyalists (followers)',
      description: 'Your followers get instant alerts for new offers. Hit 100 loyalists (followers) to unlock free VIP status forever, more reach, zero cost!',
    },
    {
      icon: <BiMessageSquareEdit className="text-3xl text-[var(--danger)]" />,
      title: 'Buy or Sell Smart',
      description: 'Post offers or needs, chat privately, and use ratings to ensure trust. Choose your currency (NGN or USD) for seamless transactions.',
    },
    // [ADDED]: New feature card for community rounds
    {
      icon: <LiaHandshakeSolid className="text-4xl text-[var(--primary)]" />,
      title: 'Earn by Supporting',
      description: 'Contribute to Community Events and earn the full offer value! Support VIP offers for better chances, helping verified sellers grow.',
    },
  ];

  return (
    <section id="features" className="py-20 max-sm:py-10 bg-[var(--secondary)]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-5xl max-sm:text-3xl font-semibold text-center mb-12 text-[var(--black)] bubbles">
          Skwermkt Rocks
        </h2>
        <div className="grid lg:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={controls}
              className="p-6 bg-[var(--white)] swing rounded-xl shadow-md text-center"
            >
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-lg font-semibold mb-2 text-[var(--black)]">{feature.title}</h3>
              <p className="font-light text-[var(--dark)]">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const CommunitySection = () => {
  const controls = useAnimation();

  // [UNCHANGED]: Intersection observer for animations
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
    <section id="community" className="py-20 max-sm:py-10 bg-[url('/community.webp')] bg-[#ffffffe1] lg:bg-[#ffffff69] bg-blend-lighten dark:lg:bg-[#00000096] dark:bg-[#000000e1] dark:bg-blend-darken bg-contain bg-no-repeat max-sm:bg-center">
      <div className="max-w-7xl mx-auto px-5 flex flex-col items-center sm:items-end">
        <motion.h2
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="text-3xl max-sm:text-xl font-semibold mb-6 text-[var(--primary)]"
        >
          Join a Thriving Community
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          // [REPLACED]: Updated description to include community rounds
          className="font-light max-w-2xl sm:text-right max-sm:mx-auto mb-8 text-[var(--black)]"
        >
          Skwermkt connects buyers, sellers, and supporters in a vibrant marketplace. Join Community Events to back quality offers with small contributions and earn rewards while helping businesses grow. Your loyalists get notified of new offers, and you get alerts for matching needs. Chat, rate, and build trust effortlessly!
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
        >
          <Link
            href="/#search-bar"
            className="px-6 py-3 rounded-3xl bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] transition-colors text-sm font-semibold"
          >
            Join Now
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

  // [UNCHANGED]: Stories data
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

  // [UNCHANGED]: Responsive cards per page
  const updateCardsPerPage = useCallback(() => {
    if (window.matchMedia('(max-width: 640px)').matches) {
      setCardsPerPage(1);
    } else if (window.matchMedia('(max-width: 1024px)').matches) {
      setCardsPerPage(2);
    } else {
      setCardsPerPage(3);
    }
  }, []);

  // [UNCHANGED]: Resize and interval effects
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

  // [UNCHANGED]: Intersection observer for animations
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
                  className="border group h-full w-full border-[var(--secondary)] hover:bg-[var(--secondary)] lift rounded-xl shadow-md text-center p-6"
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

  // [UNCHANGED]: Intersection observer for animations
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

  // [UNCHANGED]: Pricing plans
  const plans = [
    { duration: '24 Hours', priceNGN: '₦500', priceUSD: '$0.35', perks: 'Try VIP for a day!' },
    { duration: '3 Days', priceNGN: '₦1000', priceUSD: '$0.70', perks: 'Perfect for a quick boost!' },
    { duration: '7 Days', priceNGN: '₦3000', priceUSD: '$2.10', perks: 'Max exposure for a week!' },
  ];

  return (
    <section id="premium" className="py-20 max-sm:py-10 bg-[var(--secondary)]">
      <div className="max-w-7xl mx-auto px-5 text-center">
        <motion.h2
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="text-5xl max-sm:text-2xl font-semibold mb-6 text-[var(--dark)]"
        >
          What users can pay for
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          // [REPLACED]: Updated description to highlight community rounds benefit for VIP
          className="font-light max-w-2xl mx-auto mb-8 text-[var(--black)]"
        >
          Only pay for VIP to reach more buyers and boost your Community Round rewards! Post more images (video included), get featured at the top of market updates, and send alerts to non-loyalists whose needs match your offers. VIP offers get priority in Community Events, attracting more supporters and helping you grow faster. Or hit 100 loyalists (followers) for <b>free VIP forever</b>. Everything else is totally free, so BUILD, SHARE, and SUPPORT!
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="grid grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1 gap-6 mb-8"
        >
          {plans.map((plan, index) => (
            <div
              key={index}
              className="p-6 bg-[var(--white)] rounded-xl shadow-md text-center"
            >
              <FaCrown className="text-3xl text-[var(--accent)] mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2 text-[var(--black)]">{plan.duration}</h3>
              <p className="text-xl font-bold text-[var(--primary)]">{plan.priceNGN} <span className="text-sm font-normal">or {plan.priceUSD}</span></p>
              <p className="font-light text-[var(--dark)] mb-4">{plan.perks}</p>
              <Link
                href="/subscribe"
                className="px-4 py-2 rounded-3xl bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] transition-colors text-sm font-semibold"
              >
                Get VIP
              </Link>
            </div>
          ))}
        </motion.div>
        <motion.p
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="font-light max-w-2xl mx-auto text-[var(--black)]"
        >
          <b>Pro Tip:</b> Grow your loyalists to 100 and enjoy all VIP perks for free, no payments, ever! Your followers are your superpower.
        </motion.p>
      </div>
    </section>
  );
};

const Footer = () => {
  return (
    <footer className="py-10 bg-[var(--black)] text-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5 text-center">
        <Image src="/logo.svg" width={40} height={40} alt="Skwermkt Logo" className="mx-auto mb-4" />
        <p className="text-sm mb-4 font-semibold">Skwermkt: Empowering everyone to build, sell, buy, and support with ease.</p>
        <div className="flex justify-center gap-4">
          <Link href="#" className="text-xs hover:text-[var(--accent)]">Terms</Link>
          <Link href="#" className="text-xs hover:text-[var(--accent)]">Privacy</Link>
          <Link href="mailto:skwermkt@gmail.com" className="text-xs hover:text-[var(--accent)]">Contact</Link>
        </div>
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
      <FeaturesSection />
      <SuccessStoriesSection />
      <PremiumSection />
      <CommunitySection />
      <Footer />
      {user && <NotificationIcon userId={user?.id ?? null} />}
    </div>
  );
}