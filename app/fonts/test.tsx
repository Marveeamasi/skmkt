'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { CurrentUser, useUser } from '@/context/UserContext';
import { IoPricetagOutline } from 'react-icons/io5';
import { BiMessageSquareEdit } from 'react-icons/bi';
import { User } from '@/types';
import { CiGlobe } from 'react-icons/ci';
import { CgWebsite } from 'react-icons/cg';
import { TbBuildingBroadcastTower } from 'react-icons/tb';
import { FaCrown } from 'react-icons/fa';

// Utility to get greeting based on user's timezone
const getTimeBasedGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
};

const heroTexts = [
  'You can BUILD your own business webpage in seconds, free, no tech skills, no stress at all!',
  'You can WRITE whatever you need, set your price as you want it, and connect with sellers instantly.',
  'You can SHARE your products or services and reach loyal customers with one tap.',
];

const HeroSection = ({ user }: { user: User | CurrentUser | null }) => {
  const controls = useAnimation();
  const [greeting, setGreeting] = useState('Good Morning');
  const [currentTextIndex, setCurrentTextIndex] = useState(0);

  useEffect(() => {
    setGreeting(getTimeBasedGreeting());
    controls.start({ opacity: 1, y: 0, transition: { duration: 1, ease: 'easeOut' } });

    let timeout: NodeJS.Timeout;

    const cycleText = () => {
      timeout = setTimeout(() => {
        setCurrentTextIndex((prev) => (prev + 1) % heroTexts.length);
        cycleText();
      }, 10000);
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
          {greeting}, <span className='text-[var(--black)]'>Grow Easy!</span>
        </motion.h1>
        <AnimatePresence mode="wait">
          <motion.p
            key={currentTextIndex}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{
              opacity: 1,
              scale: 1,
              transition: { type: 'spring', stiffness: 400, damping: 15, duration: 1 },
            }}
            exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.3 } }}
            className="text-lg max-sm:text-sm font-light max-w-xl mb-8 text-[var(--black)]"
          >
            {heroTexts[currentTextIndex]}
          </motion.p>
        </AnimatePresence>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={controls}
          className="text-md max-sm:text-sm font-light max-w-2xl mb-8 text-[var(--dark)]"
        >
          Skwermkt lets anyone—yes, anyone—build a free website, sell products, or find what they need. No fees, no coding, just results. Pick a theme, add your details, and go live at skmkt.com/your-name!
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="flex gap-4"
        >
          <Link
            href={user?.title ?? 'new'}
            className="px-6 py-3 max-sm:flex-[1] max-sm:flex max-sm:items-center max-sm:gap-2 rounded-3xl bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] font-semibold transition-colors text-sm"
          >
            Create <b className='font-semibold max-sm:hidden'>Webpage</b><CgWebsite className='sm:hidden text-xl'/>
          </Link>
          <Link
            href="/#search-bar"
            className="px-6 py-3 max-sm:flex-[1] max-sm:flex max-sm:items-center max-sm:gap-2 rounded-3xl border border-[var(--primary)] text-[var(--black)] hover:bg-[var(--primary)] hover:text-[var(--white)] transition-colors text-sm font-semibold"
          >
            Explore <b className='font-semibold max-sm:hidden'>Market</b><TbBuildingBroadcastTower className='sm:hidden text-xl'/>
          </Link>
        </motion.div>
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

const features = [
  {
    title: 'Your Free Website',
    description:
      'Create your own website in just 5 minutes at skmkt.com/your-name—no tech skills, no cost! Pick a theme (Minimal, Vibrant, Modern, or Elegant), add a hero banner, about section, social links, and bank details for easy payments. Customize fonts, colors, and hover effects like Lift, Pulse, or Tilt. Upload your details, hit save, and go live instantly. Check your dashboard to see visitor counts and grow your loyalists!',
    video: '/demo-website.mp4',
  },
  {
    title: 'Sell with Offers',
    description:
      'List your products or services in 3 easy steps: add 3-5 images (and an optional 15-second video), set your price, location, and category (like Catering or Phone Repairs), then publish to notify your loyalists instantly. Want more reach? Pay a small fee to place an alert on your offer—you’ll get notified forever whenever anyone posts a need matching it, even if they’re not your loyalist! Chat privately with buyers, track offer views, and visit your notification page for instant messages and need alerts.',
    video: '/demo-offers.mp4',
  },
  {
    title: 'Post Your Needs',
    description:
      'Looking for something? Post your need in 2 minutes: describe what you want, set your price, choose a category (like Hair Styling or Furniture), and add your location. Sellers matching your need get notified instantly, and you can chat privately to finalize deals. Your loyalists’ needs always trigger instant alerts for you, so check your notification page regularly for updates and messages. Rate offers to build trust and comment to connect with the Skwermkt community!',
    video: '/demo-needs.mp4',
  },
];

  return (
    <section id="what-you-can-do" className="py-20 max-sm:py-10 bg-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-5 text-[var(--black)]">
          How Skwermkt Works for You
        </h2>
        <hr className="w-15 mb-20 mx-auto border-2 text-[var(--accent)] rounded-full" />
        {features.map((feature, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: index % 2 === 0 ? -100 : 100 }}
            animate={controls}
            className={`flex max-sm:flex-col gap-10 max-sm:gap-5 mb-16 max-sm:mb-10 ${index % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}
          >
            <div className="w-1/2 max-sm:w-full">
              <video
                src={feature.video}
                autoPlay
                loop
                muted
                className="w-full h-64 max-sm:h-48 object-cover rounded-xl shadow-lg"
              />
            </div>
            <div className="w-1/2 max-sm:w-full">
              <h3 className="text-xl max-sm:text-lg font-semibold mb-4 text-[var(--black)]">{feature.title}</h3>
              <p className="font-light text-[var(--dark)]">{feature.description}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

const FeaturesSection = () => {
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

    const section = document.getElementById('features');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

  const features = [
    {
      icon: <CiGlobe className="text-3xl text-[var(--primary)]" />,
      title: 'Instant Website',
      description: 'Get skmkt.com/your-name with a hero image, about section, and footer. Customize fonts, colors, and layouts for free—no coding, no fees.',
    },
    {
      icon: <IoPricetagOutline className="text-3xl text-[var(--primary)]" />,
      title: 'Grow Loyalists',
      description: 'Your followers get instant alerts for new offers. Hit 1,000 loyalists to unlock free VIP status forever—more reach, zero cost!',
    },
    {
      icon: <BiMessageSquareEdit className="text-3xl text-[var(--primary)]" />,
      title: 'Buy or Sell Smart',
      description: 'Post offers or needs, chat privately, and use ratings to ensure trust. Choose your currency (NGN or USD) for seamless transactions.',
    },
  ];

  return (
    <section id="features" className="py-20 max-sm:py-10 bg-[var(--secondary)]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-12 text-[var(--primary)]">
          Why Skwermkt Rocks
        </h2>
        <div className="grid grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1 gap-8">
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

const SuccessStoriesSection = () => {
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

    const section = document.getElementById('success-stories');
    if (section) observer.observe(section);
    return () => {
      if (section) observer.unobserve(section);
      observer.disconnect();
    };
  }, [controls]);

  const stories = [
    {
      name: 'Mama Ayo’s Kitchen',
      quote: 'I sell small chops with no shop, just my phone. Skwermkt gave me a website in 5 minutes, and now I get orders daily from loyalists!',
      category: 'Personal Chef',
    },
    {
      name: 'Chidi’s Tech Fix',
      quote: 'I posted my phone repair service and got 3 needs matched the same day. The private chat made closing deals so easy!',
      category: 'Phone Repairs',
    },
    {
      name: 'Ada’s Fashion Hub',
      quote: 'My tailoring business went from local to online with a free website. I hit 1,000 loyalists and became VIP for free!',
      category: 'Tailoring',
    },
  ];

  return (
    <section id="success-stories" className="py-20 max-sm:py-10 bg-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-12 text-[var(--black)]">
          Real People, Real Wins
        </h2>
        <div className="grid grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1 gap-8">
          {stories.map((story, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={controls}
              className="p-6 bg-[var(--secondary)] rounded-xl shadow-md text-center"
            >
              <h3 className="text-lg font-semibold mb-2 text-[var(--black)]">{story.name}</h3>
              <p className="font-light text-[var(--dark)] mb-2">“{story.quote}”</p>
              <p className="text-sm text-[var(--primary)]">{story.category}</p>
            </motion.div>
          ))}
        </div>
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
          className="text-3xl max-sm:text-xl font-semibold mb-6 text-[var(--primary)]"
        >
          Go VIP: Unlock Superpowers
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="font-light max-w-2xl mx-auto mb-8 text-[var(--black)]"
        >
          Become a VIP to reach more buyers! Post up to 10 media (including full-quality 15MB videos), get featured on our homepage showcase, and send alerts to anyone whose needs match your offers. Or hit 1,000 loyalists for <b>free VIP forever</b>—race to it!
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
              <FaCrown className="text-3xl text-[var(--primary)] mx-auto mb-4" />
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
          <b>Pro Tip:</b> Grow your loyalists to 1,000 and enjoy all VIP perks for free—no payments, ever! Your followers are your superpower.
        </motion.p>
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
    <section id="community" className="py-20 max-sm:py-10 bg-[url('/community.webp')] bg-[#ffffffe1] lg:bg-[#ffffff69] bg-blend-lighten dark:lg:bg-[#00000096] dark:bg-[#000000e1] dark:bg-blend-darken bg-contain bg-no-repeat max-sm:bg-center">
      <div className="max-w-7xl mx-auto px-5 flex flex-col items-center sm:items-end">
        <motion.h2
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="text-3xl max-sm:text-xl font-semibold mb-6 text-[var(--primary)]"
        >
          Join Our Marketplace Family
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="font-light max-w-2xl sm:text-right max-sm:mx-auto mb-8 text-[var(--black)]"
        >
          Skwermkt is your community to buy, sell, and grow. Your loyalists get instant offer alerts, and you’re notified when someone needs what you offer. Chat privately, rate for trust, and build connections that last.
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

const Footer = () => {
  return (
    <footer className="py-10 bg-[var(--black)] text-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5 text-center">
        <Image src="/logo.svg" width={40} height={40} alt="Skwermkt Logo" className="mx-auto mb-4" />
        <p className="text-sm mb-4 font-semibold">Skwermkt: Your business, online, instantly. No stress, no fees, just growth.</p>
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
    <div className="w-full bg-[var(--white)] text-[var(--black)]">
      <nav className="flex items-center justify-center py-4 bg-[var(--white)] sticky top-0 z-10">
        <div className='max-w-7xl flex items-center w-full px-5 justify-between mx-auto'>
          <span className='flex items-center text-[var(--black)] font-semibold'> Skwer<Image width={30} height={30} src={'/logo.svg'} alt='logo' /></span>
          <div className="flex items-center gap-4">
            <Link
              href={user ? '/customer' : '/login'}
              className="px-4 py-2 rounded-3xl bg-[var(--primary)] font-semibold text-[var(--white)] hover:bg-[var(--black)] transition-colors text-sm"
            >
              Write a Need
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
    </div>
  );
}