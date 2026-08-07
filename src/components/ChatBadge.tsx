import React, { useState, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import { collection, query, onSnapshot, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

export default function ChatBadge({ currentUserId, onOpenChat }: { currentUserId: string; onOpenChat: () => void }) {
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!currentUserId) return;
        
        let lastRead = 0;
        
        // Listen to user's last read timestamp and chat messages
        const unsubUser = onSnapshot(doc(db, 'users', currentUserId), (docSnap) => {
            if (docSnap.exists() && docSnap.data().lastChatRead) {
                lastRead = docSnap.data().lastChatRead.toMillis();
            } else {
                lastRead = 0;
            }
        });

        const unsubChat = onSnapshot(query(collection(db, 'chat')), (snapshot) => {
            let unread = 0;
            snapshot.forEach((doc) => {
                const data = doc.data();
                if (data.userId !== currentUserId && data.createdAt) {
                    if (data.createdAt.toMillis() > lastRead) {
                        unread++;
                    }
                }
            });
            setUnreadCount(unread);
        });

        return () => {
            unsubUser();
            unsubChat();
        };
    }, [currentUserId]);

    return (
        <button
            onClick={onOpenChat}
            className="p-2 sm:p-2.5 rounded-full hover:bg-[#ded7c8] text-[#3c4e3f] transition relative cursor-pointer"
            title="Chat"
        >
            <MessageSquare size={20} className="sm:w-6 sm:h-6" />
            {unreadCount > 0 && (
                <span className="absolute top-1 sm:top-1.5 right-1 sm:right-1.5 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center border-2 border-[#eae5d9]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                </span>
            )}
        </button>
    );
}
