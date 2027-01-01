import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useApp } from '../../context/AppContext';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * SmoothScrollStage
 * React-safe inertial scrolling (Lenis) + scroll-linked choreography (GSAP + ScrollTrigger).
 * NEVER uses DOM-reparenting `pin: true` (avoids React NotFoundError removeChild crashes on tab switches).
 * Architectural stacking uses pure CSS `position: sticky` + GSAP scale/brightness scrubbing.
 */
export const SmoothScrollStage = ({ children, activeTab }) => {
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

  // Reset scroll to top cleanly when switching top-level tabs
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    const timer = setTimeout(() => ScrollTrigger.refresh(), 80);
    return () => clearTimeout(timer);
  }, [activeTab]);

  // Initialize Lenis inertial scroll + velocity optical skew & chromatic split
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      document.documentElement.classList.remove('lenis-active');
      document.documentElement.style.setProperty('--rn-vel-skew', '0deg');
      document.documentElement.style.setProperty('--rn-vel-scale-y', '1');
      document.documentElement.style.setProperty('--rn-chroma-x', '0px');
      document.documentElement.style.setProperty('--rn-chroma-alpha', '0');
      return;
    }

    document.documentElement.classList.add('lenis-active');
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95
    });
    lenisRef.current = lenis;

    let settleTimer = null;
    const skewTarget = { v: 0 };

    const applyVelocityVisuals = (rawVel) => {
      const clamped = Math.max(-32, Math.min(32, rawVel));
      const norm = clamped / 32;
      const skewDeg = Number((norm * 1.8).toFixed(3));
      const scaleY = Number((1 - Math.abs(norm) * 0.012).toFixed(4));
      const chromaPx = Number((norm * 1.2).toFixed(2));
      const chromaAlpha = Number((Math.min(1, Math.abs(norm) * 1.3) * 0.28).toFixed(3));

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
          duration: 0.36,
          ease: 'power3.out',
          onUpdate: () => applyVelocityVisuals(skewTarget.v),
          onComplete: () => applyVelocityVisuals(0)
        });
      }, 60);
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

  // Scoped, non-reparenting GSAP ScrollTrigger animations (100% React unmount safe)
  useGSAP(
    () => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || (activeTab !== 'home' && activeTab !== 'listings')) return;

      // 1. Architectural Stacking: Hero compresses & darkens over CSS position:sticky (NO pin:true!)
      const heroEl = containerRef.current?.querySelector('.rn-stack-hero');
      const heroBg = containerRef.current?.querySelector('.rn-hero-bg');
      const stackPane = containerRef.current?.querySelector('.rn-stack-pane');
      if (heroEl && stackPane) {
        gsap.to(heroEl, {
          scale: 0.955,
          filter: 'brightness(0.86)',
          transformOrigin: 'center top',
          ease: 'none',
          scrollTrigger: {
            trigger: stackPane,
            start: 'top bottom',
            end: 'top 68px',
            scrub: true
          }
        });
        if (heroBg) {
          gsap.to(heroBg, {
            scale: 1.07,
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: stackPane,
              start: 'top bottom',
              end: 'top 68px',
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
          { letterSpacing: '0.03em', x: -12 },
          {
            letterSpacing: '-0.015em',
            x: 0,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: heading,
              start: 'top 95%',
              end: 'top 45%',
              scrub: 1
            }
          }
        );
      });

      // 3. Subtle Rack-Focus Edge Blur on perks strip (never hides content)
      const rackItems = gsap.utils.toArray('.rn-rack-focus', containerRef.current);
      rackItems.forEach((item) => {
        gsap.fromTo(
          item,
          { filter: 'blur(2px)' },
          {
            filter: 'blur(0px)',
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: item,
              start: 'top 98%',
              end: 'top 76%',
              scrub: 0.5
            }
          }
        );
      });

      // 4. Glass Pane settle on Cost Calculator band
      const calcPane = containerRef.current?.querySelector('.rn-calc-pane');
      if (calcPane) {
        gsap.fromTo(
          calcPane,
          { scale: 0.985 },
          {
            scale: 1,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: calcPane,
              start: 'top 96%',
              end: 'top 45%',
              scrub: 1
            }
          }
        );
      }
    },
    { scope: containerRef, dependencies: [activeTab], revertOnUpdate: true }
  );

  return (
    <div ref={containerRef} className="rn-motion-stage">
      {children}
    </div>
  );
};
