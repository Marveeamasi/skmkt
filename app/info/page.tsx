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

// Utility to get greeting based on user's timezone
const getTimeBasedGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
};

const heroTexts = [
  'You can create your business website with no technical skills needed, completely free, no payment needed, and stress free!',
  'You can write whatever you need with the price you want it, and get offers to meet your needs',
  'You can craft your offers in your website you\'ve created and meet the needs of the market so easily',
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
      title: 'Brand page: your mini website that sells for you.',
      description:
        'Create a fully customizable sales page for your business in minutes, no coding, no stress, no cost! Add your hero banner, about section, social links, bank details, and choose from stunning themes like Minimal, Vibrant, Modern, or Elegant.',
      video: '/demo.mp4',
    },
    {
      title: 'Showcase Your Offers',
      description:
        'List your products or services with up to 5 media (3 images minimum, optional 15-second video). Add titles, descriptions, prices, locations, and tags. Notify your loyalists instantly and chat privately with interested buyers!',
      video: '/demo.mp4',
    },
    {
      title: 'Express Your Needs',
      description:
        'Not just for sellers, buyers can post needs with their desired price, location, and category. Connect with sellers through private chats and get notified when your needs match available offers.',
      video: '/demo.mp4',
    },
  ];

  return (
    <section id="what-you-can-do" className="py-20 max-sm:py-10 bg-[var(--white)]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-5 text-[var(--black)]">
          What You Can Do with Skwermkt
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
      title: 'Your Own Website',
      description: 'Get a unique URL (skmkt.com/your-title) with full customization—hero, about, footer, and more—for free.',
    },
    {
      icon: <IoPricetagOutline className="text-3xl text-[var(--primary)]" />,
      title: 'Engage with Loyalists',
      description: 'Build a community of loyalists who follow your brand and get instant notifications for your new offers.',
    },
    {
      icon: <BiMessageSquareEdit className="text-3xl text-[var(--primary)]" />,
      title: 'Buy or Sell Easily',
      description: 'Post offers or needs, chat privately, and use approval ratings to ensure trust and quality.',
    },
  ];

  return (
    <section id="features" className="py-20 max-sm:py-10 bg-[var(--secondary)]">
      <div className="max-w-7xl mx-auto px-5">
        <h2 className="text-3xl max-sm:text-xl font-semibold text-center mb-12 text-[var(--primary)]">
          Why Choose Skwermkt?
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
          Join a Thriving Community
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 50 }}
          animate={controls}
          className="font-light max-w-2xl sm:text-right max-sm:mx-auto mb-8 text-[var(--black)]"
        >
          Skwermkt connects buyers and sellers in a vibrant marketplace. Your loyalists get notified of new offers, and you get alerts when someone posts a need that matches your services. Chat, rate, and build trust effortlessly!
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

  return (
    <section id="premium" className="py-20 max-sm:py-10 bg-[var(--secondary)]">
      <div className="max-w-7xl mx-auto px-5 text-center">
        <motion.h2
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="text-3xl max-sm:text-xl font-semibold mb-6 text-[var(--primary)]"
        >
          Coming Soon: VIP Features
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
          className="font-light max-w-2xl mx-auto mb-8 text-[var(--black)]"
        >
          Unlock premium perks with our VIP plan! Post up to 2-minute videos, add up to 10 media, get featured in our showcase, and receive notifications for non-loyalist needs that match your offers. Stay tuned for more themes, hover effects, and display styles!
        </motion.p>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={controls}
        >
          <Link
            href="/#"
            className="px-6 py-3 rounded-3xl bg-[var(--primary)] text-[var(--white)] hover:bg-[var(--black)] transition-colors font-semibold"
          >
            Learn More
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
        <p className="text-sm mb-4 font-semibold">Skwermkt: Empowering everyone to build, sell, and buy with ease.</p>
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
              Write a need
            </Link>
          </div>
        </div>
      </nav>
      <HeroSection user={user} />
      <WhatYouCanDoSection />
      <FeaturesSection />
      <CommunitySection />
      <PremiumSection />
      <Footer />
    </div>
  );
}