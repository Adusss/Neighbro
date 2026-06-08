import type React from "react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ShadyBorder from "./ShadyBorder";

interface OverlayProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  initialVisiblePercentage?: number;
  snapBack?: boolean;
  minVisibleHeight?: number;
  isForm?: boolean;
  maxUpOffset?: number;
  footer?: ReactNode;
}

const Overlay: React.FC<OverlayProps> = ({
  isOpen,
  onClose,
  children,
  initialVisiblePercentage = 40,
  snapBack = false,
  minVisibleHeight = 150,
  isForm = false,
  maxUpOffset = -100,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [startY, setStartY] = useState(0);
  const [startYOffset, setStartYOffset] = useState(0);
  const [currentYOffset, setCurrentYOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [initialOffset, setInitialOffset] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isScrollingContent, setIsScrollingContent] = useState(false);

  // Calculate the offset - how much is HIDDEN (not visible)
  const calculateInitialOffset = useCallback(
    (height: number) => {
      const hiddenPercentage = 100 - initialVisiblePercentage;
      const offset = (hiddenPercentage / 100) * height;
      return offset;
    },
    [initialVisiblePercentage],
  );

  const getVisibleHeight = useCallback(() => {
    if (!sheetHeight) return 0;
    const visiblePixels = sheetHeight - Math.max(-50, currentYOffset);
    return Math.max(0, visiblePixels);
  }, [sheetHeight, currentYOffset]);

  const shouldCloseDueToVisibility = useCallback(() => {
    const visibleHeight = getVisibleHeight();
    return visibleHeight < minVisibleHeight;
  }, [getVisibleHeight, minVisibleHeight]);

  const updateSheetPosition = useCallback(
    (yOffset: number, shouldAnimate: boolean = false) => {
      if (!sheetRef.current) return;

      const maxDownOffset = sheetHeight * 0.5;
      let clampedOffset = Math.min(Math.max(yOffset, maxUpOffset), maxDownOffset);

      if (clampedOffset > 0 && sheetHeight - clampedOffset < minVisibleHeight) {
        clampedOffset = sheetHeight - minVisibleHeight;
      }

      if (shouldAnimate) {
        sheetRef.current.style.transition = "transform 0.3s ease";
        sheetRef.current.style.transform = `translateY(${clampedOffset}px)`;
        setTimeout(() => {
          if (sheetRef.current && !isDragging) {
            sheetRef.current.style.transition = "";
          }
        }, 300);
      } else {
        sheetRef.current.style.transform = `translateY(${clampedOffset}px)`;
      }

      setCurrentYOffset(clampedOffset);

      if (!isDragging && clampedOffset > 0 && shouldCloseDueToVisibility()) {
        onClose();
        return;
      }

      const visibleHeight = sheetHeight - Math.max(0, clampedOffset);
      const visibilityProgress = Math.min(1, Math.max(0, visibleHeight / sheetHeight));
      const backdrop = document.querySelector(".layover-backdrop");
      if (backdrop) {
        const opacity = 0.2 + visibilityProgress * 0.6;
        (backdrop as HTMLElement).style.opacity = opacity.toString();
      }
    },
    [sheetHeight, minVisibleHeight, isDragging, shouldCloseDueToVisibility, onClose, maxUpOffset],
  );

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);

      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        if (!sheetRef.current) return;

        // Set initial position (fully hidden)
        sheetRef.current.style.transition = "none";
        sheetRef.current.style.transform = `translateY(100%)`;

        // Force reflow
        sheetRef.current.getBoundingClientRect();

        // Now measure and set target position
        const height = sheetRef.current.scrollHeight;
        if (height > 0) {
          setSheetHeight(height);
          const newOffset = calculateInitialOffset(height);
          setInitialOffset(newOffset);
          setCurrentYOffset(newOffset);

          // Enable transition and animate
          sheetRef.current.style.transition = "transform 0.3s ease";
          sheetRef.current.style.transform = `translateY(${newOffset}px)`;
        }
      });
    } else {
      if (sheetRef.current) {
        sheetRef.current.style.transition = "transform 0.3s ease";
        sheetRef.current.style.transform = `translateY(100%)`;
      }
      const timer = setTimeout(() => setIsVisible(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen, calculateInitialOffset]);
  // Handle escape key press
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when overlay is open
  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isVisible]);

  // Update handleTouchStart
  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;

    // If touching form elements, allow scrolling
    if (target.closest("input, textarea, select, button, a")) {
      return;
    }

    // Check if content is scrollable and not at the top
    if (contentRef.current && contentRef.current.scrollTop > 0) {
      setIsScrollingContent(true);
      return;
    }

    const touch = e.touches[0];
    if (!touch) return;
    setStartY(touch.clientY);
    setStartYOffset(currentYOffset);
    setIsDragging(true);
    if (sheetRef.current) {
      sheetRef.current.style.transition = "none";
    }
  };

  // Update handleTouchMove
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!sheetRef.current) return;

    const target = e.target as HTMLElement;

    // If scrolling content, don't drag the sheet
    if (isScrollingContent) {
      return;
    }

    // If touching form elements, don't drag
    if (target.closest("input, textarea, select, button, a")) {
      return;
    }

    if (!isDragging) {
      // Check if we should start dragging based on scroll position
      if (contentRef.current && contentRef.current.scrollTop === 0) {
        const touch = e.touches[0];
        if (!touch) return;
        setStartY(touch.clientY);
        setStartYOffset(currentYOffset);
        setIsDragging(true);
        if (sheetRef.current) {
          sheetRef.current.style.transition = "none";
        }
      }
      return;
    }

    const touch = e.touches[0];
    if (!touch) return;
    const deltaY = touch.clientY - startY;
    let newYOffset = startYOffset + deltaY;
    const maxUpOffset = -100;
    const maxDownOffset = sheetHeight * 0.5;
    newYOffset = Math.min(Math.max(newYOffset, maxUpOffset), maxDownOffset);
    updateSheetPosition(newYOffset);
  };

  // Update handleTouchEnd
  const handleTouchEnd = () => {
    setIsScrollingContent(false);
    if (!isDragging) {
      setIsDragging(false);
      return;
    }
    setIsDragging(false);
    const dragDistance = currentYOffset - startYOffset;
    if (shouldCloseDueToVisibility()) {
      onClose();
      return;
    }
    if (dragDistance > 200) {
      onClose();
      return;
    }
    if (snapBack) {
      updateSheetPosition(initialOffset, true);
    } else {
      if (sheetRef.current) {
        sheetRef.current.style.transition = "transform 0.3s ease";
      }
    }
  };
  const handleDragStart = (e: React.MouseEvent | React.KeyboardEvent) => {
    if (contentRef.current && contentRef.current.scrollTop > 0) return;
    e.preventDefault();
    if ("key" in e && e.key !== "Enter" && e.key !== " ") return;
    if ("clientY" in e) {
      setStartY(e.clientY);
      setStartYOffset(currentYOffset);
    } else {
      onClose();
      return;
    }
    setIsDragging(true);
    if (sheetRef.current) {
      sheetRef.current.style.transition = "none";
    }
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseEnd);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!sheetRef.current) return;
    const deltaY = e.clientY - startY;
    let newYOffset = startYOffset + deltaY;
    const maxUpOffset = -100;
    const maxDownOffset = sheetHeight * 0.5;
    newYOffset = Math.min(Math.max(newYOffset, maxUpOffset), maxDownOffset);
    updateSheetPosition(newYOffset);
  };

  const handleMouseEnd = () => {
    if (!isDragging) {
      setIsDragging(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseEnd);
      return;
    }
    setIsDragging(false);
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseEnd);
    const dragDistance = currentYOffset - startYOffset;
    if (shouldCloseDueToVisibility()) {
      onClose();
      return;
    }
    if (dragDistance > 200) {
      onClose();
      return;
    }
    if (snapBack) {
      updateSheetPosition(initialOffset, true);
    } else {
      if (sheetRef.current) {
        sheetRef.current.style.transition = "transform 0.3s ease";
      }
    }
  };

  const handleBackdropClick = () => {
    onClose();
  };

  if (!isVisible) return null;

  return createPortal(
    <div
      aria-label="Modal dialog"
      aria-labelledby="layover-title"
      aria-modal="true"
      className="fixed inset-0 z-1000"
      role="dialog"
    >
      {/* Backdrop */}
      <button
        aria-label="Close modal"
        className="layover-backdrop absolute inset-0 bg-black/50 transition-opacity duration-300"
        onClick={handleBackdropClick}
        style={{ opacity: isVisible ? 0.5 : 0 }}
        tabIndex={isForm ? -1 : 0}
        type="button"
      />

      {/* Bottom Sheet */}
      <div
        aria-modal="true"
        className="absolute right-0 bottom-0 left-0 mx-auto flex w-[92%] max-w-88 flex-col rounded-4xl bg-white shadow-[0_-2px_10px_rgba(0,0,0,0.1)] will-change-transform"
        onMouseDown={handleDragStart}
        onTouchEnd={handleTouchEnd}
        onTouchMove={handleTouchMove}
        onTouchStart={handleTouchStart}
        ref={sheetRef}
        role="dialog"
        style={{
          bottom: 0,
          transform: `translateY(${currentYOffset}px)`,
          transition: isDragging ? "none" : "transform 0.3s ease",
        }}
        tabIndex={-1}
      >
        {/* Content */}
        <div
          className="flex-1"
          ref={contentRef}
          style={{
            overscrollBehavior: "contain",
          }}
        >
          <ShadyBorder overlayClassname="border-4 rounded-4xl">
            <div className="rounded-4xl bg-[#FF000FCC] shadow-md">
              <ShadyBorder overlayClassname="rounded-[30px] border-4 -bottom-1 top-0">
                <div className="rounded-4xl bg-white p-4">{children}</div>
              </ShadyBorder>
              {!isForm && (
                <button
                  className="flex w-full items-center justify-center gap-3 px-5 py-3 text-sm text-white"
                  onClick={onClose}
                  type="button"
                >
                  <img alt="info-icon" className="text-white" src="/info.svg" />
                  Swipe down or click here to close window
                </button>
              )}
            </div>
          </ShadyBorder>
        </div>{" "}
      </div>
    </div>,
    document.body,
  );
};

export default Overlay;
