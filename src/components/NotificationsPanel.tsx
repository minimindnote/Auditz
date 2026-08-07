import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, limit, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { Bell, X, MessageSquare, Trash2, CheckCircle2, FileText, UserPlus } from 'lucide-react';
import { AppNotification } from './NotificationsPopover';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
  onOpenChat: () => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ isOpen, onClose, currentUserId, onOpenChat }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const q = query(
      collection(db, 'notifications'), 
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs: AppNotification[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data() as AppNotification;
        if (data.senderId !== currentUserId && data.type !== 'chat') {
          notifs.push({ id: doc.id, ...data });
        }
      });
      setNotifications(notifs);
    });

    return () => unsubscribe();
  }, [currentUserId, isOpen]);

  const handleNotificationClick = (notif: AppNotification) => {
    if (notif.type === 'chat') {
      onOpenChat();
      onClose();
    }
  };

  const clearNotification = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (err) {
      console.error('Error deleting notification', err);
    }
  };

  const clearAllNotifications = async () => {
    try {
      await Promise.all(notifications.map(n => deleteDoc(doc(db, 'notifications', n.id))));
    } catch (err) {
      console.error('Error clearing notifications', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 sm:inset-y-0 sm:right-0 sm:left-auto w-full sm:w-[400px] bg-[#faf8f5] shadow-2xl z-50 flex flex-col border-l border-[#ded7c8] animate-fadeIn">
      {/* Header */}
      <div className="p-4 bg-white border-b border-[#ded7c8] flex items-center justify-between shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0 border border-amber-200">
            <Bell size={20} className="text-amber-600" />
          </div>
          <div className="flex flex-col">
            <h2 className="font-black text-lg text-[#222a23] leading-tight">Notifications</h2>
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{notifications.length} Unread</span>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition cursor-pointer text-gray-500 hover:text-[#222a23]">
          <X size={20} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto bg-[#faf8f5] p-3 space-y-2">
        {notifications.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 opacity-60">
            <CheckCircle2 size={48} className="text-gray-300 mb-4" />
            <p className="text-gray-500 font-bold">You're all caught up!</p>
            <p className="text-xs text-gray-400 mt-1">No new notifications</p>
          </div>
        ) : (
          <>
            <div className="flex justify-end mb-2">
              <button 
                onClick={clearAllNotifications}
                className="text-[10px] font-bold uppercase tracking-wider text-gray-500 hover:text-red-500 transition px-2 py-1 rounded hover:bg-red-50"
              >
                Clear All
              </button>
            </div>
            {notifications.map(notif => (
              <div 
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className="bg-white p-4 rounded-xl shadow-sm border border-[#ded7c8] hover:border-amber-400 transition cursor-pointer flex gap-3 group"
              >
                <div className="shrink-0 mt-1">
                  {notif.type === 'chat' ? (
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                      <MessageSquare size={14} className="text-emerald-600" />
                    </div>
                  ) : notif.type === 'audit' ? (
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <FileText size={14} className="text-blue-600" />
                    </div>
                  ) : notif.type === 'system' ? (
                    <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                      <UserPlus size={14} className="text-purple-600" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                      <Bell size={14} className="text-amber-600" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#222a23]">{notif.text}</p>
                  <p className="text-[10px] text-gray-400 font-semibold mt-1">
                    {notif.createdAt 
                      ? (typeof notif.createdAt === 'string' 
                          ? new Date(notif.createdAt).toLocaleString() 
                          : new Date(notif.createdAt.toMillis?.() || Date.now()).toLocaleString())
                      : 'Just now'}
                  </p>
                </div>
                <button
                  onClick={(e) => clearNotification(e, notif.id)}
                  className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition opacity-0 group-hover:opacity-100 shrink-0 self-start"
                  title="Dismiss"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
