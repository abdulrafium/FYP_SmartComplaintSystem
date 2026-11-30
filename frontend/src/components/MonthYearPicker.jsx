import React, { useEffect, useMemo, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaCalendarAlt } from "react-icons/fa";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseYearFromValue(value) {
  if (!value) return new Date().getFullYear();
  const [year] = String(value).split("-");
  return Number.parseInt(year, 10) || new Date().getFullYear();
}

function monthValue(year, monthIndex) {
  const month = String(monthIndex + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export default function MonthYearPicker({
  name,
  value,
  onChange,
  placeholder = "Select Month",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => parseYearFromValue(value));
  const containerRef = useRef(null);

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

  useEffect(() => {
    if (!isOpen) {
      setViewYear(parseYearFromValue(value));
    }
  }, [value, isOpen]);

  const triggerLabel = useMemo(() => {
    if (!value) return placeholder;

    const [year, month] = String(value).split("-");
    const monthIndex = Number.parseInt(month, 10) - 1;
    if (monthIndex < 0 || monthIndex > 11) return placeholder;

    return `${MONTHS[monthIndex]} ${year}`;
  }, [value, placeholder]);

  const selectMonth = (monthIndex) => {
    const nextValue = monthValue(viewYear, monthIndex);

    onChange?.({
      target: {
        name,
        value: nextValue,
      },
    });

    setIsOpen(false);
  };

  const clearSelection = () => {
    onChange?.({
      target: {
        name,
        value: "",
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
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <span className="truncate text-[#2E4256]">{triggerLabel}</span>
        <FaCalendarAlt className="text-sm text-[#4D6175]" />
      </button>

      {isOpen && (
        <div className="absolute z-[95] mt-1 w-full rounded-lg border-2 border-[#97A8B6] bg-[#EAEEE0] shadow-xl overflow-hidden">
          <div className="p-3 border-b border-[#B8C6D2] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setViewYear((year) => year - 1)}
              className="p-2 rounded-md text-[#3E5366] hover:bg-[#DCE5D2] transition-colors"
              aria-label="Previous year"
            >
              <FaChevronLeft />
            </button>

            <div className="text-sm md:text-base font-semibold text-[#2E4256]">
              {viewYear}
            </div>

            <button
              type="button"
              onClick={() => setViewYear((year) => year + 1)}
              className="p-2 rounded-md text-[#3E5366] hover:bg-[#DCE5D2] transition-colors"
              aria-label="Next year"
            >
              <FaChevronRight />
            </button>
          </div>

          <div className="p-2 grid grid-cols-3 gap-2">
            {MONTHS.map((monthLabel, index) => {
              const monthCandidate = monthValue(viewYear, index);
              const isSelected = value === monthCandidate;

              return (
                <button
                  key={monthLabel}
                  type="button"
                  onClick={() => selectMonth(index)}
                  className={`px-2 py-2 rounded-md text-xs sm:text-sm transition-colors ${
                    isSelected
                      ? "bg-[#D6DEC8] text-[#2E4256] font-semibold"
                      : "text-[#32495E] hover:bg-[#DCE5D2]"
                  }`}
                >
                  {monthLabel.slice(0, 3)}
                </button>
              );
            })}
          </div>

          <div className="px-3 pb-3 flex justify-end">
            <button
              type="button"
              onClick={clearSelection}
              className="text-xs sm:text-sm font-semibold text-[#44586B] hover:text-[#2E4256] underline underline-offset-2"
            >
              Clear Month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
