import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../utils/userManagement';
import { X, Send, MessageSquare, MoreVertical, Edit2, Trash2, Check, CheckCheck } from 'lucide-react';
import { User } from 'firebase/auth';

interface ChatMessage {
  id: string;
  text: string;
  userId: string;
  userName: string;
  createdAt: any;
  edited?: boolean;
  deletedForEveryone?: boolean;
  deletedForMe?: string[];
}

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  authUser: User;
  userProfile: UserProfile;
}

const formatTime = (timestamp: any) => {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDateGroup = (timestamp: any) => {
  if (!timestamp) return 'Today';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

export const ChatPanel: React.FC<ChatPanelProps> = ({ isOpen, onClose, authUser, userProfile }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const q = query(collection(db, 'chat'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: ChatMessage[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as ChatMessage);
      });
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      // Update lastChatRead timestamp when chat is open and receives messages
      setDoc(doc(db, 'users', authUser.uid), {
        lastChatRead: serverTimestamp()
      }, { merge: true }).catch(console.error);
    }
  }, [messages, isOpen, authUser]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const text = newMessage.trim();
    
    try {
      if (editingId) {
        await updateDoc(doc(db, 'chat', editingId), {
          text,
          edited: true
        });
        setEditingId(null);
        setNewMessage('');
      } else {
        setNewMessage('');
        await addDoc(collection(db, 'chat'), {
          text,
          userId: authUser.uid,
          userName: userProfile.displayName || authUser.email,
          createdAt: serverTimestamp(),
          deletedForMe: []
        });
      }
    } catch (err) {
      console.error("Error sending/editing message", err);
    }
  };

  const handleDeleteForMe = async (msgId: string, currentDeletedForMe: string[] = []) => {
    try {
      await updateDoc(doc(db, 'chat', msgId), {
        deletedForMe: [...currentDeletedForMe, authUser.uid]
      });
      setActiveMenu(null);
    } catch (err) {
      console.error("Error deleting message for me", err);
    }
  };

  const handleDeleteForEveryone = async (msgId: string) => {
    try {
      await updateDoc(doc(db, 'chat', msgId), {
        deletedForEveryone: true,
        text: "This message was deleted."
      });
      setActiveMenu(null);
    } catch (err) {
      console.error("Error deleting message for everyone", err);
    }
  };

  const startEditing = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setNewMessage(msg.text);
    setActiveMenu(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setNewMessage('');
  };

  if (!isOpen) return null;

  // Group messages by date
  const groupedMessages: { [key: string]: ChatMessage[] } = {};
  messages.forEach(msg => {
    if (msg.deletedForMe?.includes(authUser.uid)) return;
    const dateGroup = formatDateGroup(msg.createdAt);
    if (!groupedMessages[dateGroup]) groupedMessages[dateGroup] = [];
    groupedMessages[dateGroup].push(msg);
  });

  return (
    <div className="fixed inset-0 sm:inset-y-0 sm:right-0 sm:left-auto w-full sm:w-[420px] bg-[#efeae2] shadow-2xl z-50 flex flex-col border-l border-[#ded7c8] animate-fadeIn sm:max-w-full">
      {/* Header */}
      <div className="p-3.5 bg-[#075e54] text-white flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-1 sm:hidden hover:bg-white/20 rounded-full transition cursor-pointer">
            <X size={22} />
          </button>
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <MessageSquare size={20} className="text-white" />
          </div>
          <div className="flex flex-col">
            <h2 className="font-semibold text-base leading-tight">Team Chat</h2>
            <span className="text-[11px] text-white/80 leading-tight">tap here for group info</span>
          </div>
        </div>
        <button onClick={onClose} className="hidden sm:block p-2 hover:bg-white/20 rounded-full transition cursor-pointer">
          <X size={20} />
        </button>
      </div>

      {/* Messages */}
      <div 
        className="flex-1 overflow-y-auto p-4 space-y-4"
        style={{ backgroundImage: 'url("https://w0.peakpx.com/wallpaper/818/148/HD-wallpaper-whatsapp-background-cool-dark-green-new-theme-whatsapp.jpg")', backgroundSize: 'cover', backgroundAttachment: 'fixed' }}
      >
        <div className="bg-[#efeae2]/90 absolute inset-0 z-0"></div>
        <div className="relative z-10 flex flex-col gap-3">
          {Object.keys(groupedMessages).map(dateGroup => (
            <React.Fragment key={dateGroup}>
              <div className="flex justify-center my-2">
                <span className="bg-white/80 backdrop-blur-sm text-[#5c6f5e] text-[11px] font-bold px-3 py-1 rounded-lg shadow-xs uppercase tracking-wider">
                  {dateGroup}
                </span>
              </div>
              
              {groupedMessages[dateGroup].map((msg, index) => {
                const isMe = msg.userId === authUser.uid;
                const showName = !isMe && (index === 0 || groupedMessages[dateGroup][index - 1].userId !== msg.userId);
                
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="relative group max-w-[85%]">
                      <div
                        className={`p-2 px-3 rounded-2xl shadow-sm relative ${
                          isMe 
                            ? 'bg-[#dcf8c6] rounded-tr-sm' 
                            : 'bg-white rounded-tl-sm'
                        } ${msg.deletedForEveryone ? 'text-gray-500 italic' : 'text-[#222a23]'}`}
                      >
                        {showName && !msg.deletedForEveryone && (
                          <div className="text-[11px] font-bold text-[#128c7e] mb-0.5">
                            {msg.userName}
                          </div>
                        )}
                        
                        <div className="text-[14px] leading-snug break-words pr-12 min-w-[60px]">
                          {msg.text}
                        </div>
                        
                        <div className="absolute right-2 bottom-1.5 flex items-center gap-1">
                          {msg.edited && !msg.deletedForEveryone && (
                            <span className="text-[9px] text-gray-500">edited</span>
                          )}
                          <span className="text-[10px] text-gray-500">
                            {formatTime(msg.createdAt)}
                          </span>
                          {isMe && (
                            <CheckCheck size={12} className="text-[#53bdeb]" />
                          )}
                        </div>
                      </div>

                      {/* Message Options Menu Toggle */}
                      {!msg.deletedForEveryone && (
                        <button 
                          onClick={() => setActiveMenu(activeMenu === msg.id ? null : msg.id)}
                          className={`absolute top-1 ${isMe ? 'left-0 -translate-x-full' : 'right-0 translate-x-full'} p-1.5 text-gray-400 hover:text-gray-700 opacity-0 group-hover:opacity-100 transition cursor-pointer bg-white/50 rounded-full mx-1`}
                        >
                          <MoreVertical size={16} />
                        </button>
                      )}

                      {/* Options Dropdown */}
                      {activeMenu === msg.id && (
                        <div className={`absolute top-8 ${isMe ? 'right-full mr-2' : 'left-full ml-2'} bg-white rounded-xl shadow-xl border border-gray-100 w-48 overflow-hidden z-50`}>
                          <button
                            onClick={() => handleDeleteForMe(msg.id, msg.deletedForMe)}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm text-gray-700 flex items-center gap-2 transition"
                          >
                            <Trash2 size={16} className="text-gray-400" /> Delete for me
                          </button>
                          
                          {isMe && (
                            <>
                              <button
                                onClick={() => startEditing(msg)}
                                className="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm text-gray-700 flex items-center gap-2 border-t border-gray-100 transition"
                              >
                                <Edit2 size={16} className="text-gray-400" /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteForEveryone(msg.id)}
                                className="w-full text-left px-4 py-3 hover:bg-red-50 text-sm text-red-600 flex items-center gap-2 border-t border-gray-100 transition"
                              >
                                <Trash2 size={16} className="text-red-500" /> Delete for everyone
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="p-2 sm:p-3 bg-[#f0f0f0] z-10 relative">
        {editingId && (
          <div className="mb-2 px-3 py-2 bg-white rounded-xl border-l-4 border-[#128c7e] shadow-sm flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-[#128c7e]">Editing message</span>
              <span className="text-xs text-gray-600 truncate max-w-[200px]">{newMessage}</span>
            </div>
            <button onClick={cancelEditing} className="text-gray-500 hover:text-gray-800 p-1">
              <X size={16} />
            </button>
          </div>
        )}
        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message"
            className="flex-1 px-4 py-3 max-h-32 min-h-[44px] bg-white rounded-3xl text-[15px] text-gray-800 focus:outline-none shadow-sm resize-none"
            rows={1}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
              }
            }}
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="w-11 h-11 bg-[#128c7e] text-white rounded-full hover:bg-[#075e54] disabled:opacity-50 transition shadow-md cursor-pointer flex items-center justify-center shrink-0 mb-0.5"
          >
            <Send size={18} className="ml-1" />
          </button>
        </form>
      </div>
    </div>
  );
};
