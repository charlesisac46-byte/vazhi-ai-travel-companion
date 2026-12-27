import React, { useEffect, useRef, useState } from 'react';
import { Loader2, ArrowDown } from 'lucide-react';

const THRESHOLD = 70;
const MAX_PULL = 110;

export default function PullToRefresh({ onRefresh, children, scrollContainerRef }) {
  const [refreshing, setRefreshing] = useState(false);
  const [pullY, setPullY] = useState(0);
  const [thresholdReached, setThresholdReached] = useState(false);
  const startY = useRef(0);
  const active = useRef(false);
  const pullYRef = useRef(0);

  useEffect(() => {
    pullYRef.current = pullY;
  }, [pullY]);

  const getScrollTop = () => {
    const container = scrollContainerRef?.current;
    if (container) return Math.max(0, container.scrollTop);
    return Math.max(0, document.body.scrollTop || document.scrollingElement?.scrollTop || window.scrollY || 0);
  };

  const isAtTop = () => getScrollTop() <= 1;

  const onTouchStart = (e) => {
    if (refreshing || !isAtTop()) return;
    active.current = true;
    startY.current = e.touches[0].clientY;
  };

  const onTouchMove = (e) => {
    if (!active.current || refreshing) return;
    const delta = e.touches[0].clientY - startY.current;
    if (!isAtTop()) {
      active.current = false;
      setPullY(0);
      setThresholdReached(false);
      return;
    }
    if (delta > 0) {
      const eased = Math.min(MAX_PULL, delta * 0.72);
      setPullY(eased);
      setThresholdReached(eased >= THRESHOLD);
    } else {
      setPullY(0);
      setThresholdReached(false);
    }
  };

  const onTouchEnd = async () => {
    if (!active.current) return;
    active.current = false;
    if (pullYRef.current >= THRESHOLD && onRefresh) {
      setRefreshing(true);
      setThresholdReached(true);
      setPullY(56);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setThresholdReached(false);
        setPullY(0);
      }
    } else {
      setThresholdReached(false);
      setPullY(0);
    }
  };

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} className="relative">
      <div
        aria-hidden="true"
        className="relative z-10 flex items-center justify-center overflow-hidden"
        style={{
          height: pullY,
          opacity: pullY > 10 ? 1 : 0,
          paddingTop: 'env(safe-area-inset-top)',
          transition: active.current ? 'none' : 'height 320ms cubic-bezier(.22,1,.36,1), opacity 180ms ease'
        }}
      >
        <div className={'flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-200 ' + (thresholdReached ? 'scale-110 bg-accent/15' : 'scale-100')}>
          {refreshing ? (
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          ) : (
            <ArrowDown className={'w-5 h-5 text-muted-foreground transition-transform duration-200 ' + (thresholdReached ? 'rotate-180' : '')} />
          )}
        </div>
      </div>
      <div
        className="will-change-transform"
        style={{
          transform: `translate3d(0, ${pullY}px, 0)`,
          transition: active.current ? 'none' : 'transform 320ms cubic-bezier(.22,1,.36,1)'
        }}
      >
        {children}
      </div>
    </div>
  );
}