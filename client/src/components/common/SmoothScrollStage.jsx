import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useApp } from '../../context/AppContext';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * SmoothScrollStage
 * High-FPS (60fps) inertial scrolling with Lenis + lightweight GPU-only GSAP transforms.
 * Avoids root CSS-var thrashing, per-card will-change layers, and filter:blur() raster lag.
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

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (anyModalOpen) lenis.stop();
    else lenis.start();
  }, [anyModalOpen]);

  // Instant scroll-to-top when switching top-level tabs
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
    const timer = setTimeout(() => ScrollTrigger.refresh(), 60);
    return () => clearTimeout(timer);
  }, [activeTab]);

  // Lightweight Lenis inertial scrolling synced to GSAP ticker
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    document.documentElement.classList.add('lenis-active');
    const lenis = new Lenis({
      duration: 0.72,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
      wheelMultiplier: 1.15
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerCb = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off('scroll', ScrollTrigger.update);
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.classList.remove('lenis-active');
    };
  }, []);

  // GPU-composited transform-only ScrollTrigger animations (zero blur/shadow repaints)
  useGSAP(
    () => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || activeTab !== 'listings') return;

      const heroBg = containerRef.current?.querySelector('.rn-hero-bg');
      const stackPane = containerRef.current?.querySelector('.rn-stack-pane');
      if (heroBg && stackPane) {
        gsap.to(heroBg, {
          yPercent: 10,
          scale: 1.05,
          ease: 'none',
          scrollTrigger: {
            trigger: stackPane,
            start: 'top bottom',
            end: 'top top',
            scrub: true
          }
        });
      }

      const headings = gsap.utils.toArray('.rn-kinetic-heading', containerRef.current);
      headings.forEach((heading) => {
        gsap.fromTo(
          heading,
          { x: -10 },
          {
            x: 0,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: heading,
              start: 'top 95%',
              end: 'top 55%',
              scrub: 0.4
            }
          }
        );
      });
    },
    { scope: containerRef, dependencies: [activeTab], revertOnUpdate: true }
  );

  return (
    <div ref={containerRef} className="rn-motion-stage">
      {children}
    </div>
  );
};
