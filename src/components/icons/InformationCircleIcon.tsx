
import React from 'react';

const InformationCircleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    fill="none" 
    viewBox="0 0 24 24" 
    strokeWidth={1.5} 
    stroke="currentColor" 
    {...props}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.375 .375m-1.5-1.5L10.5 12m1.5-1.5V5.625m0 7.5V18m-3.375-3.375h1.5m-1.5 3h1.5m-1.5-6h1.5m-1.5 3h1.5M12 21a9 9 0 110-18 9 9 0 010 18z" />
  </svg>
);

export default InformationCircleIcon;
