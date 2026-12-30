import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A row that scrolls sideways. Where more of it is hidden, its content gently fades out towards the edge
 * instead of being cut off (.scroll-fade in index.css). `children` is the scrolling content itself, `className` styles the scroller.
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
    <Tag
      ref={ref}
      onScroll={measure}
      data-more-right={more.right}
      data-more-left={more.left}
      className={`scroll-fade overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
