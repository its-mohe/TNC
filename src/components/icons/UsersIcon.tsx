import React from 'react';

const UsersIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    fill="none" 
    viewBox="0 0 24 24" 
    strokeWidth={1.5} 
    stroke="currentColor" 
    {...props}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-2.45M15 19.128v-3.86a2.25 2.25 0 01.9-1.755M15 19.128a2.25 2.25 0 01-2.25-2.25v-3.86a2.25 2.25 0 011.02-1.945M16.5 7.5c0-1.242-1.008-2.25-2.25-2.25S12 6.258 12 7.5c0 1.242 1.008 2.25 2.25 2.25s2.25-1.008 2.25-2.25z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19.128a9.38 9.38 0 00-2.625.372 9.337 9.337 0 00-4.121-2.45M9 19.128v-3.86a2.25 2.25 0 00-.9-1.755M9 19.128a2.25 2.25 0 002.25-2.25v-3.86a2.25 2.25 0 00-1.02-1.945M7.5 7.5c0-1.242-1.008-2.25-2.25-2.25S3 6.258 3 7.5c0 1.242 1.008 2.25 2.25 2.25s2.25-1.008 2.25-2.25z" />
  </svg>
);

export default UsersIcon;
