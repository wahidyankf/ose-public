"use client";

import React from "react";
import { ChevronUp } from "lucide-react";

interface ScrollToTopProps {
  threshold?: number;
  className?: string;
  buttonClassName?: string;
}

const DEFAULT_THRESHOLD = 300;

const scrollToTop = (): void => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
};

export function ScrollToTop({
  threshold = DEFAULT_THRESHOLD,
  className,
  buttonClassName = "fixed right-4 bottom-20 z-50 rounded-full bg-yellow-400 p-2 text-gray-900 shadow-lg transition-colors duration-300 hover:bg-yellow-300",
}: Readonly<ScrollToTopProps>): React.ReactElement | null {
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    const toggleVisibility = (): void => {
      if (window.pageYOffset > threshold) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility);

    return (): void => {
      window.removeEventListener("scroll", toggleVisibility);
    };
  }, [threshold]);

  const button = isVisible ? (
    <button type="submit" onClick={scrollToTop} className={buttonClassName} aria-label="Scroll to top">
      <ChevronUp size={24} />
    </button>
  ) : null;

  return className !== undefined && className !== "" ? <div className={className}>{button}</div> : button;
}
