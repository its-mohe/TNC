import React, { useEffect, useState } from 'react';
import { Notification as NotificationProps, NotificationType } from './types';
import CheckCircleIcon from '../icons/CheckCircleIcon';
import ExclamationTriangleIcon from '../icons/ExclamationTriangleIcon';
import InformationCircleIcon from '../icons/InformationCircleIcon';
import XIcon from '../icons/XIcon';

const icons: Record<NotificationType, React.FC<React.SVGProps<SVGSVGElement>>> = {
  success: CheckCircleIcon,
  error: ExclamationTriangleIcon,
  warning: ExclamationTriangleIcon,
  info: InformationCircleIcon,
};

const styles: Record<NotificationType, { bg: string; icon: string; title: string; ring: string }> = {
  success: { bg: 'bg-green-50', icon: 'text-green-500', title: 'text-green-800', ring: 'ring-green-200' },
  error: { bg: 'bg-red-50', icon: 'text-red-500', title: 'text-red-800', ring: 'ring-red-200' },
  warning: { bg: 'bg-yellow-50', icon: 'text-yellow-500', title: 'text-yellow-800', ring: 'ring-yellow-200' },
  info: { bg: 'bg-blue-50', icon: 'text-blue-500', title: 'text-blue-800', ring: 'ring-blue-200' },
};

const NOTIFICATION_TIMEOUT = 5000;

const NotificationComponent: React.FC<{ notification: NotificationProps; onDismiss: (id: string) => void; }> = ({ notification, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      handleDismiss();
    }, NOTIFICATION_TIMEOUT);

    return () => clearTimeout(timer);
  }, [notification.id, onDismiss]);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => onDismiss(notification.id), 300);
  };
  
  const Icon = icons[notification.type];
  const style = styles[notification.type];

  return (
    <div
      className={`
        w-full max-w-sm pointer-events-auto mt-4
        transform transition-all duration-300 ease-in-out
        ${isExiting ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'}
      `}
      role="alert"
    >
      <div className={`rounded-xl shadow-lg ring-1 ${style.ring} ${style.bg}`}>
        <div className="p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <Icon className={`h-6 w-6 ${style.icon}`} aria-hidden="true" />
            </div>
            <div className="ml-3 w-0 flex-1 pt-0.5">
              <p className={`text-sm font-medium ${style.title}`}>{notification.title}</p>
              <p className="mt-1 text-sm text-gray-700">{notification.message}</p>
            </div>
            <div className="ml-4 flex-shrink-0 flex">
              <button
                type="button"
                onClick={handleDismiss}
                className={`
                  inline-flex text-gray-400 rounded-md hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500
                  ${style.bg}
                `}
              >
                <span className="sr-only">Close</span>
                <XIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationComponent;
