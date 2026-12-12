'use client';

import { useEffect, useRef, useState } from 'react';
import FadeContent from './FadeContent';

const MENU_ITEMS = [
  { label: 'Projects', href: '/projects', iconSrc: '/icons/projects.png' },
  { label: 'Blogs', href: '/blogs', iconSrc: '/icons/blogs.png' },
  { label: 'Certs', href: '/certs', iconSrc: '/icons/certs.png' },
  { label: 'Connect', href: '/connect', iconSrc: '/icons/connect.png' }
];

export default function LandingExperience({
  handle = 'prohv',
  tagline = 'Full-stack builder crafting clean systems, web experiences, and thoughtful software.'
}) {
  const [view, setView] = useState('hero');
  const [fadingOut, setFadingOut] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState(null);
  const touchStartY = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#menu') {
      setView('menu');
    }
    const handlePageShow = e => {
      if (e.persisted) {
        setNavigatingTo(null);
        setFadingOut(false);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const switchView = nextView => {
    if (fadingOut || navigatingTo || view === nextView) return;
    setFadingOut(true);
    setTimeout(() => {
      setView(nextView);
      setFadingOut(false);
    }, 450);
  };

  const handleWheel = e => {
    if (e.deltaY > 15 && view === 'hero') {
      switchView('menu');
    } else if (e.deltaY < -15 && view === 'menu') {
      switchView('hero');
    }
  };

  const handleTouchStart = e => {
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = e => {
    if (touchStartY.current === null) return;
    const delta = touchStartY.current - (e.changedTouches[0]?.clientY ?? touchStartY.current);
    touchStartY.current = null;
    if (delta > 35 && view === 'hero') {
      switchView('menu');
    } else if (delta < -35 && view === 'menu') {
      switchView('hero');
    }
  };

  const handleMenuClick = (e, href) => {
    e.preventDefault();
    if (navigatingTo || fadingOut) return;
    setNavigatingTo(href);
    setTimeout(() => {
      window.location.href = href;
    }, 500);
  };

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex min-h-screen w-full items-center justify-center overflow-hidden px-6"
    >
      {view === 'hero' ? (
        <section className="flex flex-col items-center justify-center text-center">
          <div
            className={`transition-all duration-500 ease-out ${
              fadingOut ? 'opacity-0 blur-[6px]' : 'opacity-100 blur-0'
            }`}
          >
            <FadeContent
              key="hero"
              effect="mist"
              duration={1.5}
              ease="power2.out"
              trigger="mount"
              className="flex max-w-2xl flex-col items-center"
            >
              <button
                type="button"
                onClick={() => switchView('menu')}
                aria-label="Enter portfolio menu"
                className="border-0 bg-transparent p-0 focus:outline-none"
              >
                <h1 className="font-brush text-8xl sm:text-9xl md:text-[11rem] lg:text-[13rem] leading-none tracking-wide text-[#1f1b18] select-none">
                  {handle}
                </h1>
              </button>
              <p className="mt-10 max-w-md text-xl sm:text-2xl leading-tight text-[#4b433c]">
                {tagline}
              </p>
            </FadeContent>
          </div>
        </section>
      ) : (
        <section id="menu" className="flex w-full max-w-2xl items-center justify-center py-12">
          <div
            className={`w-full transition-all duration-500 ease-out ${
              fadingOut || navigatingTo ? 'opacity-0 blur-[6px]' : 'opacity-100 blur-0'
            }`}
          >
            <FadeContent
              key="menu"
              effect="mist"
              duration={1.2}
              stagger={0.12}
              trigger="mount"
              className="grid grid-cols-2 justify-items-center gap-10 sm:gap-16"
            >
              {MENU_ITEMS.map(item => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={e => handleMenuClick(e, item.href)}
                  className="group flex w-fit flex-col items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-center focus:outline-none"
                >
                  <img
                    src={item.iconSrc}
                    alt=""
                    aria-hidden="true"
                    className="h-24 w-24 sm:h-28 sm:w-28 object-contain transition-transform duration-300 group-hover:scale-[1.02] select-none"
                  />
                  <span className="font-brush text-4xl sm:text-5xl text-[#1f1b18]">
                    {item.label}
                  </span>
                </a>
              ))}
            </FadeContent>
          </div>
        </section>
      )}
    </div>
  );
}
