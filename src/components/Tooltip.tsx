import React, { useState, useId } from 'react';
import InformationCircleIcon from './icons/InformationCircleIcon';

interface TooltipProps {
  text: string;
}

const Tooltip: React.FC<TooltipProps> = ({ text }) => {
  const [isVisible, setIsVisible] = useState(false);
  const id = useId();

  return (
    <div className="relative flex items-center ml-2">
      <button
        type="button"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onFocus={() => setIsVisible(true)}
        onBlur={() => setIsVisible(false)}
        aria-describedby={id}
        className="flex items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500"
      >
        <InformationCircleIcon className="h-5 w-5 text-slate-400 dark:text-slate-500" />
        <span className="sr-only">More information</span>
      </button>
      {isVisible && (
        <div 
          id={id}
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-800 text-white dark:bg-slate-700 dark:text-slate-100 text-xs rounded-lg shadow-lg z-10"
        >
          {text}
          <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-slate-800 dark:border-t-slate-700"></div>
        </div>
      )}
    </div>
  );
};

export default Tooltip;