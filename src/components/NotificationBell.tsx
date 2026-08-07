import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Bell } from 'lucide-react';

interface NotificationBellProps {
  currentUserId: string;
  onClick: () => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ currentUserId, onClick }) => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const q = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(25)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let count = 0;
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.senderId !== currentUserId && data.type !== 'chat') {
          count++;
        }
      });
      setUnreadCount(count);
    }, (error) => {
      console.warn("NotificationBell error:", error);
    });

    return () => unsubscribe();
  }, [currentUserId]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative p-2 text-[#3c4e3f] hover:bg-white/80 rounded-xl transition cursor-pointer flex items-center justify-center border border-transparent hover:border-[#ded7c8]"
      title="Notifications"
    >
      <Bell size={20} />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white shadow-xs">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
};

export default NotificationBell;
