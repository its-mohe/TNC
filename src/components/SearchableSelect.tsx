import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { DirectoryOrg } from '../types';

interface SearchableSelectProps {
  options: DirectoryOrg[];
  value: string;
  onInputChange: (value: string) => void;
  onOptionSelect: (selectedOption: DirectoryOrg) => void;
  placeholder?: string;
  label: React.ReactNode;
  id: string;
  errorMessage?: React.ReactNode;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({ options, value, onInputChange, onOptionSelect, placeholder = "Search...", label, id, errorMessage }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const handleDocumentClick = useCallback((event: MouseEvent) => {
    if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
      setIsOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousedown', handleDocumentClick);
    return () => {
      document.removeEventListener('mousedown', handleDocumentClick);
    };
  }, [handleDocumentClick]);

  const filteredOptions = value ? options.filter(option =>
    option.name.toLowerCase().includes(value.toLowerCase()) && option.name.toLowerCase() !== value.toLowerCase()
  ) : [];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
    if (!isOpen) {
      setIsOpen(true);
    }
  };

  const selectOption = (option: DirectoryOrg) => {
    setIsOpen(false);
    onOptionSelect(option);
  };
  
  const getBorderClass = () => {
    return errorMessage ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300 dark:border-slate-600';
  }
  
  const formInputStyles = `block w-full rounded-lg shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2.5 text-base bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500`;

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
       <div
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
       >
        <input
            id={id}
            type="text"
            value={value}
            onChange={handleInputChange}
            onFocus={() => setIsOpen(true)}
            placeholder={placeholder}
            className={`mt-1 ${formInputStyles} ${getBorderClass()}`}
            autoComplete="off"
            aria-invalid={!!errorMessage}
            aria-describedby={errorMessage ? `${id}-error` : undefined}
            aria-controls={listboxId}
            aria-autocomplete="list"
        />
       </div>
      {errorMessage && <div id={`${id}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400">{errorMessage}</div>}
      {isOpen && filteredOptions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white dark:bg-slate-800 py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 dark:ring-slate-700 focus:outline-none sm:text-sm"
        >
          {filteredOptions.map(option => (
            <li
              key={option.id}
              role="option"
              aria-selected="false"
              onClick={() => selectOption(option)}
              className="relative cursor-pointer select-none py-2 pl-3 pr-9 text-slate-900 dark:text-slate-100 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500"
            >
              <span className="block truncate">{option.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;