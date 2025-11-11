'use client';

import { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { CategoryData } from '@/types';

interface DropdownProps {
  label: string;
  options?: string[];
  onSelect: (option: string, isService?: boolean) => void;
  isSearchable?: boolean;
  placeholder?: string;
  font?: string;
  bg?: string;
  color?: string;
}

export default function Dropdown({
  label,
  options = [], // ✅ default empty
  onSelect,
  isSearchable = false,
  placeholder,
  font,
  bg,
  color,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
 const [hovered, setHovered] = useState<string | null>(null);
const [selectedParent, setSelectedParent] = useState<string | null>(null);
const [selectedType, setSelectedType] = useState<'services' | 'products' | null>(null);
const [categories, setCategories] = useState<CategoryData[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
    const fetchCategories = async () => {
      if (label === 'Category') {
        const { data, error } = await supabase
          .from('categories')
          .select('group_name, services, products');
        if (!error && data) {
          setCategories(data);
        }
      }
    };
    fetchCategories();
  }, [label]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        if (label === 'Category') {
          // ✅ reset category state when clicking out
          setSelectedParent(null);
          setSelectedType(null);
        }
        setIsOpen(false);
        setSearch('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [label]);

  let displayOptions: string[] = [];
  if (label === 'Category') {
    if (!selectedParent) {
      displayOptions = categories.map(cat => cat.group_name);
    } else if (!selectedType) {
      displayOptions = ['services', 'products'];
    } else {
      const selectedCategory = categories.find(cat => cat.group_name === selectedParent);
      displayOptions = selectedCategory ? selectedCategory[selectedType] : [];
    }
  } else {
    displayOptions = options;
  }

  const filteredOptions = isSearchable
    ? displayOptions.filter((option) =>
      option.toLowerCase().includes(search.toLowerCase())
    )
    : displayOptions;

const handleClick = (option: string) => {
    if (label === 'Category') {
      if (!selectedParent) {
        setSelectedParent(option);
      } else if (!selectedType) {
        setSelectedType(option as 'services' | 'products');
      } else {
        onSelect(option, selectedType === 'services');
        setIsOpen(false);
        setSearch('');
        setSelectedParent(null);
        setSelectedType(null);
      }
    } else {
      onSelect(option);
      setIsOpen(false);
      setSearch('');
    }
  };

  return (
    <div className="relative text-[var(--black)]" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-3xl border border-[var(--light)] px-4 py-2 cursor-pointer text-sm"
        type="button"
      >
        {label}
      </button>
      {isOpen && (
        <div
          className={`absolute ${label === 'Category' && 'left-[auto] w-56'
            } ${label === 'Price' && 'left-[-100%] w-30'} ${label === 'Location' && 'left-[-125%] w-56'
            }  z-1 mt-2 rounded-xl border border-[var(--light)] shadow-xl bg-[var(--white)] max-h-60 overflow-y-auto font-semibold`}
        >
          {isSearchable && (
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={placeholder}
              className="w-full border-b border-[var(--light)] px-4 py-2 text-sm focus:outline-none"
            />
          )}
          <ul>
            {filteredOptions.map((option, i) =>  (
                <li
                  onPointerEnter={() => setHovered(option)}
                  onPointerLeave={() => setHovered(null)}
                  key={i}
                  onClick={() => handleClick(option)}
                  className={`cursor-pointer px-4 py-2 text-xs hover:bg-[var(--primary)] hover:text-[var(--black)] capitalize`}
                  style={{ fontFamily: font ? option : "manrope", background: hovered === option ? bg : '', color: hovered === option ? color : '' }}
                >
                  {option}
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
