'use client';

import { useState } from 'react';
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
  const [navigatingTo, setNavigatingTo] = useState(null);

  const handleMenuClick = (e, href) => {
    e.preventDefault();
    if (navigatingTo) return;
    setNavigatingTo(href);
    // Let the text/icons dissolve out before navigating, keeping the paper bg intact
    setTimeout(() => {
      window.location.href = href;
    }, 550);
  };

  return (
    <div className="w-full">
      {/* Slide 1: Landing Hero */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <FadeContent
          effect="mist"
          duration={1.5}
          ease="power2.out"
          threshold={0.1}
          once={false}
          exit={true}
          className="flex max-w-2xl flex-col items-center"
        >
          <h1 className="font-brush text-8xl sm:text-9xl md:text-[11rem] lg:text-[13rem] leading-none tracking-wide text-[#1f1b18] select-none">
            {handle}
          </h1>
          <p className="mt-10 max-w-md text-xl sm:text-2xl leading-tight text-[#4b433c]">
            {tagline}
          </p>
        </FadeContent>
      </section>

      {/* Slide 2: 2x2 Menu Grid (no further scroll below this) */}
      <section
        id="menu"
        className="flex min-h-screen items-center justify-center px-6 py-16"
      >
        <div
          className={`w-full max-w-2xl transition-all duration-500 ${
            navigatingTo ? 'opacity-0 blur-sm scale-[0.98]' : 'opacity-100'
          }`}
        >
          <FadeContent
            effect="mist"
            duration={1.3}
            stagger={0.12}
            threshold={0.15}
            once={false}
            exit={true}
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
    </div>
  );
}
