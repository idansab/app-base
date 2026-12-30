import React, { useCallback, useEffect, useRef, useState } from 'react';

const EDGE = 'pointer-events-none absolute inset-y-0 z-10 w-12 backdrop-blur-[3px] transition-opacity duration-300 motion-reduce:transition-none sm:w-16';

/**
 * A row that scrolls sideways. Where more of it is hidden, its edge melts into the page like frosted glass
 * instead of being cut off. `children` is the scrolling content itself, `className` styles the scroller.
 */
export default function ScrollStrip({ as: Tag = 'div', className = '', children, ...props }) {
  const ref = useRef(null);
  const [more, setMore] = useState({ right: false, left: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const scrolled = Math.abs(el.scrollLeft); // right to left: 0 at the right end, negative from there
    const right = scrolled > 4;
    const left = el.scrollWidth - el.clientWidth - scrolled > 4;
    setMore((m) => (m.right === right && m.left === left ? m : { right, left }));
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [measure, children]);

  return (
    <div className="relative">
      <Tag
        ref={ref}
        onScroll={measure}
        className={`overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
        {...props}
      >
        {children}
      </Tag>
      <span
        aria-hidden="true"
        className={`${EDGE} right-0 bg-gradient-to-l from-background to-transparent [mask-image:linear-gradient(to_left,#000_30%,transparent)] ${more.right ? 'opacity-100' : 'opacity-0'}`}
      />
      <span
        aria-hidden="true"
        className={`${EDGE} left-0 bg-gradient-to-r from-background to-transparent [mask-image:linear-gradient(to_right,#000_30%,transparent)] ${more.left ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
