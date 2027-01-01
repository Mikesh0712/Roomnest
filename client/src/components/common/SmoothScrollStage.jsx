import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useApp } from '../../context/AppContext';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * SmoothScrollStage
 * Bespoke inertial scrolling (Lenis) + scroll-linked choreography (GSAP + ScrollTrigger):
 *  1. Scroll-velocity optical skewY, scale compression & subtle chromatic text split
 *  2. Cinema rack-focus edge blur + clip-path inset curtain reveals (scale 1.08 -> 1)
 *  3. Kinetic typography scrubbing (letter-spacing & horizontal offset tied to scroll)
 *  4. Pinned architectural section stacking (outgoing pane scales to 0.95 & darkens)
 * Automatically respects prefers-reduced-motion.
 */
export const SmoothScrollStage = ({ children, refreshKey }) => {
  const containerRef = useRef(null);
  const lenisRef = useRef(null);
  const {
    propertyModalOpen,
    authModalOpen,
    isCompareModalOpen,
    bookingModalListing,
    activeListing
  } = useApp();

  const anyModalOpen = Boolean(
    propertyModalOpen || authModalOpen || isCompareModalOpen || bookingModalListing || activeListing
  );

  // Pause Lenis background scroll whenever a modal dialog is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (anyModalOpen) lenis.stop();
    else lenis.start();
  }, [anyModalOpen]);

  // Initialize Lenis inertial scroll + velocity optical physics
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      document.documentElement.classList.remove('lenis-active');
      document.documentElement.style.setProperty('--rn-chroma-x', '0px');
      document.documentElement.style.setProperty('--rn-chroma-alpha', '0');
      return;
    }

    document.documentElement.classList.add('lenis-active');
    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95
    });
    lenisRef.current = lenis;

    // Spring-damped velocity setter using GSAP quickTo (no React re-renders)
    let settleTimer = null;
    const skewTarget = { v: 0 };

    const applyVelocityVisuals = (rawVel) => {
      const clamped = Math.max(-36, Math.min(36, rawVel));
      const norm = clamped / 36;
      const skewDeg = Number((norm * 2.2).toFixed(3));
      const scaleY = Number((1 - Math.abs(norm) * 0.016).toFixed(4));
      const chromaPx = Number((norm * 1.4).toFixed(2));
      const chromaAlpha = Number((Math.min(1, Math.abs(norm) * 1.4) * 0.34).toFixed(3));

      document.documentElement.style.setProperty('--rn-vel-skew', `${skewDeg}deg`);
      document.documentElement.style.setProperty('--rn-vel-scale-y', `${scaleY}`);
      document.documentElement.style.setProperty('--rn-chroma-x', `${chromaPx}px`);
      document.documentElement.style.setProperty('--rn-chroma-alpha', `${chromaAlpha}`);
    };

    const onLenisScroll = ({ velocity }) => {
      ScrollTrigger.update();
      skewTarget.v = velocity || 0;
      applyVelocityVisuals(skewTarget.v);

      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        gsap.to(skewTarget, {
          v: 0,
          duration: 0.42,
          ease: 'power3.out',
          onUpdate: () => applyVelocityVisuals(skewTarget.v),
          onComplete: () => applyVelocityVisuals(0)
        });
      }, 65);
    };

    lenis.on('scroll', onLenisScroll);

    const tickerCb = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    return () => {
      if (settleTimer) clearTimeout(settleTimer);
      lenis.off('scroll', onLenisScroll);
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.classList.remove('lenis-active');
      applyVelocityVisuals(0);
    };
  }, []);

  // Scoped GSAP + ScrollTrigger choreography with automatic cleanup
  useGSAP(
    () => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      // 1. Pinned Architectural Stacking: Hero compresses & darkens as Discovery pane glides over it
      const heroEl = containerRef.current?.querySelector('.rn-stack-hero');
      const heroInner = containerRef.current?.querySelector('.rn-hero-bg');
      if (heroEl) {
        gsap.to(heroEl, {
          scale: 0.95,
          filter: 'brightness(0.84)',
          transformOrigin: 'center top',
          ease: 'none',
          scrollTrigger: {
            trigger: heroEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            pin: true,
            pinSpacing: false
          }
        });
        if (heroInner) {
          gsap.to(heroInner, {
            scale: 1.08,
            yPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: heroEl,
              start: 'top top',
              end: 'bottom top',
              scrub: true
            }
          });
        }
      }

      // 2. Kinetic Typography Scrubbing on primary section headers
      const headings = gsap.utils.toArray('.rn-kinetic-heading', containerRef.current);
      headings.forEach((heading) => {
        gsap.fromTo(
          heading,
          { letterSpacing: '0.045em', x: -16 },
          {
            letterSpacing: '-0.02em',
            x: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: heading,
              start: 'top 92%',
              end: 'top 42%',
              scrub: 1
            }
          }
        );
      });

      // 3. Cinema Curtain Reveals (clip-path inset + image settle 1.08 -> 1)
      const curtains = gsap.utils.toArray('.rn-curtain-frame', containerRef.current);
      curtains.forEach((frame, idx) => {
        const media = frame.querySelector('img, .rn-curtain-media');
        const delay = (idx % 3) * 0.04;
        gsap.fromTo(
          frame,
          { clipPath: 'inset(10% 0% 100% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.85,
            delay,
            ease: 'power3.out',
            clearProps: 'clipPath',
            scrollTrigger: {
              trigger: frame,
              start: 'top 94%',
              once: true
            }
          }
        );
        if (media) {
          gsap.fromTo(
            media,
            { scale: 1.08 },
            {
              scale: 1,
              duration: 1.05,
              delay,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: frame,
                start: 'top 94%',
                once: true
              }
            }
          );
        }
      });

      // 4. Subtle Rack-Focus Edge Blur on perk items & calculator pane
      const rackItems = gsap.utils.toArray('.rn-rack-focus', containerRef.current);
      rackItems.forEach((item) => {
        gsap.fromTo(
          item,
          { filter: 'blur(3px)' },
          {
            filter: 'blur(0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: item,
              start: 'top 98%',
              end: 'top 72%',
              scrub: 0.6
            }
          }
        );
      });

      // 5. Physical Glass Pane settle on Cost Calculator band
      const calcPane = containerRef.current?.querySelector('.rn-calc-pane');
      if (calcPane) {
        gsap.fromTo(
          calcPane,
          { scale: 0.985 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: calcPane,
              start: 'top 96%',
              end: 'top 40%',
              scrub: 1
            }
          }
        );
      }

      ScrollTrigger.refresh();
    },
    { scope: containerRef, dependencies: [refreshKey] }
  );

  return (
    <div ref={containerRef} className="rn-motion-stage">
      {children}
    </div>
  );
};
