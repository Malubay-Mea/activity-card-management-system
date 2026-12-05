'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';

interface SearchableSelectProps {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  icon?: React.ReactNode;
}

/**
 * Dropdown selector with built-in search filtering that restricts selection
 * strictly to the provided options (no free-text entry).
 */
export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search...',
  icon,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      searchInputRef.current?.focus();
    }
  }, [isOpen]);

  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleSelect = (option: string) => {
    onChange(option);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full ${icon ? 'pl-9' : 'pl-3'} pr-9 py-2 text-sm bg-white border border-[#d8c5b0] rounded-xl focus:ring-2 focus:ring-[#5c0e14] focus:outline-none text-left flex items-center justify-between transition-colors`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {icon && <span className="absolute left-3 top-2.5 text-[#8a6666] pointer-events-none">{icon}</span>}
        <span className={`truncate ${value ? 'text-[#500c14] font-semibold' : 'text-slate-400'}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#8a6666] absolute right-3 top-2.5 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-[#d8c5b0] rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#e8dbc5] bg-[#faf7f2]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8a6666] absolute left-2.5 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#d8c5b0] rounded-lg focus:ring-2 focus:ring-[#5c0e14] focus:outline-none text-[#500c14]"
              />
            </div>
          </div>

          <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-xs text-[#8a6666] text-center">
                No matching choices found.
              </li>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = value === option;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option)}
                      className={`w-full px-3 py-2 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                        isSelected
                          ? 'bg-[#5c0e14]/10 text-[#5c0e14] font-bold'
                          : 'text-[#500c14] hover:bg-[#faf7f2]'
                      }`}
                    >
                      <span className="truncate">{option}</span>
                      {isSelected && <Check className="w-4 h-4 text-[#5c0e14] shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
