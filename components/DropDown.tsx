'use client';

import { useState, useRef, useEffect } from 'react';
import { Category } from '@/types';

interface DropdownProps {
  label: string;
  options?: string[];
  onSelect: (option: string) => void;
  isSearchable?: boolean;
  placeholder?: string;
  font?: string;
  bg?: string;
  color?: string;
}

const categoryHierarchy = {
  'Food': {
    services: [
      Category.FoodDelivery,
      Category.Catering,
      Category.PersonalChef,
    ],
    products: [
      Category.RawFoodstuff,
      Category.PackagedGroceries,
      Category.StreetFood,
    ],
  },
  'Fashion & Beauty': {
    services: [
      Category.Tailoring,
      Category.Makeup,
      Category.HairStyling,
    ],
    products: [
      Category.Clothing,
      Category.Accessories,
      Category.Cosmetics,
    ],
  },
  'Real Estate & Home Services': {
    services: [
      Category.HouseAgent,
      Category.HomeRepairs,
      Category.Cleaning,
    ],
    products: [
      Category.BuildingMaterials,
      Category.Appliances,
      Category.Furniture,
    ],
  },
  'Tech & Repairs': {
    services: [
      Category.PhoneRepairs,
      Category.Installations,
      Category.DataVendors,
    ], 
    products: [
      Category.Smartphones,
      Category.HomeElectronics,
      Category.AccessoriesGadgets,
    ],
  },
  'Creative & Events': {
    services: [
      Category.GraphicDesign,
      Category.EventPlanning,
      Category.Printing,
    ],
    products: [
      Category.Art,
    ],
  },
  'Transport & Logistics': {
    services: [
      Category.CarRepairs,
      Category.CarWash,
      Category.Rentals,
      Category.Logistics,
    ],
    products: [
      Category.Cars,
      Category.SpareParts,
    ],
  },
};

type ParentCategory = keyof typeof categoryHierarchy;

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
  const [selectedParent, setSelectedParent] = useState<ParentCategory | null>(
    null
  );
  const [selectedType, setSelectedType] = useState<
    'services' | 'products' | null
  >(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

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


  // ✅ category-specific logic
  let displayOptions: string[] = [];
  if (label === 'Category') {
    if (!selectedParent) {
      displayOptions = Object.keys(categoryHierarchy);
    } else if (!selectedType) {
      displayOptions = ['services', 'products'];
    } else {
      displayOptions = categoryHierarchy[selectedParent][selectedType];
    }
  } else {
    // ✅ for Price/Location, just use props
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
        setSelectedParent(option as ParentCategory);
      } else if (!selectedType) {
        setSelectedType(option as 'services' | 'products');
      } else {
        onSelect(option);
        // reset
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
            {filteredOptions.map((option) =>  (
                <li
                  onPointerEnter={() => setHovered(option)}
                  onPointerLeave={() => setHovered(null)}
                  key={option}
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
