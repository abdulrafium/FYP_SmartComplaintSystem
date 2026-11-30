import React, { useEffect, useMemo, useRef, useState } from "react";
import { FaChevronDown } from "react-icons/fa";

export default function DashboardSelect({
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select",
  menuMaxHeightClass = "max-h-60",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const normalizedOptions = useMemo(() => {
    return options.map((option) => {
      if (typeof option === "string") {
        return { label: option, value: option };
      }

      return {
        label: option?.label ?? String(option?.value ?? ""),
        value: option?.value ?? "",
      };
    });
  }, [options]);

  const selectedOption = useMemo(() => {
    return normalizedOptions.find((option) => option.value === value);
  }, [normalizedOptions, value]);

  const triggerValue = selectedOption?.label || placeholder;

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleSelect = (nextValue) => {
    onChange?.({
      target: {
        name,
        value: nextValue,
      },
    });

    setIsOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="w-full border-2 border-[#97A8B6] rounded-lg px-3 py-2.5 text-sm md:text-base bg-[#ECEFE2] shadow-sm focus:outline-none focus:border-[#4D6175] focus:ring-2 focus:ring-[#6D8196]/25 transition-all flex items-center justify-between gap-2"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="truncate text-[#2E4256]">{triggerValue}</span>
        <FaChevronDown
          className={`text-xs text-[#4D6175] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-[90] mt-1 w-full rounded-lg border-2 border-[#97A8B6] bg-[#EAEEE0] shadow-xl overflow-hidden">
          <div className={`${menuMaxHeightClass} overflow-y-auto py-1`} role="listbox">
            {normalizedOptions.map((option) => {
              const isSelected = option.value === value;

              return (
                <button
                  type="button"
                  key={`${name}-${option.value}`}
                  className={`w-full px-3 py-2 text-left text-sm md:text-base transition-colors ${
                    isSelected
                      ? "bg-[#D6DEC8] text-[#2E4256] font-semibold"
                      : "text-[#32495E] hover:bg-[#DCE5D2]"
                  }`}
                  onClick={() => handleSelect(option.value)}
                  role="option"
                  aria-selected={isSelected}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
