import React from 'react';
import { Notification as NotificationProps } from './types';
import NotificationComponent from './Notification';

interface NotificationContainerProps {
  notifications: NotificationProps[];
  onDismiss: (id: string) => void;
}

const NotificationContainer: React.FC<NotificationContainerProps> = ({ notifications, onDismiss }) => {
  return (
    <div
      aria-live="assertive"
      className="fixed inset-0 flex flex-col items-end px-4 py-6 pointer-events-none sm:p-6 z-50"
    >
      {notifications.map(notification => (
        <NotificationComponent key={notification.id} notification={notification} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

export default NotificationContainer;
