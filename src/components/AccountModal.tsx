import React, { useState, useEffect } from 'react';
import { User, signOut } from 'firebase/auth';
import { collection, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { UserProfile, updateUserRole, updatePresentationAccess, UserRole, addNewMemberByAdmin } from '../utils/userManagement';
import DataManagementModal from './DataManagementModal';
import SecurityConfirmModal from './SecurityConfirmModal';
import { 
  Shield, ShieldAlert, LogOut, User as UserIcon, X, Check, Loader2, Database, 
  Presentation, UserPlus, Mail, AlertCircle, Layers, Plus, Trash2, KeyRound, Settings, Activity
} from 'lucide-react';
import { sortSections, SECTION_SERIAL_ORDER } from '../utils/sectionUtils';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  authUser: User | null;
  userProfile: UserProfile | null;
  checklistState?: Record<string, any>;
  onDeleteSection?: (sectionKey: string) => void;
  onAddSectionClick?: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  authUser,
  userProfile,
  checklistState = {},
  onDeleteSection,
  onAddSectionClick,
}) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingRoleFor, setUpdatingRoleFor] = useState<string | null>(null);
  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  
  // Active Admin Tab: 'members' | 'sections' | 'data' | 'activity'
  const [adminTab, setAdminTab] = useState<'members' | 'sections' | 'data' | 'activity'>('members');

  // Add Member State
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<UserRole>('auditor');
  const [newMemberPresentation, setNewMemberPresentation] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [addMemberMsg, setAddMemberMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Section Deletion Security Modal State
  const [targetDeleteSection, setTargetDeleteSection] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && userProfile?.role === 'admin') {
      setLoadingUsers(true);
      const unsub = onSnapshot(collection(db, 'users'), (snapshot) => {
        const loadedUsers = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
        
        // Deduplicate users by email, preferring real Auth UIDs over temporary email-based doc IDs
        const emailMap = new Map<string, UserProfile>();
        loadedUsers.forEach(u => {
          const key = (u.email || u.uid).toLowerCase().trim();
          const existing = emailMap.get(key);
          if (!existing) {
            emailMap.set(key, u);
          } else {
            const isURealUid = !u.uid.includes('_') && u.uid.length > 20;
            const isExistingRealUid = !existing.uid.includes('_') && existing.uid.length > 20;
            if (isURealUid && !isExistingRealUid) {
              emailMap.set(key, u);
            }
          }
        });

        setUsers(Array.from(emailMap.values()));
        setLoadingUsers(false);
      }, (err) => {
        console.error("Error fetching users in real-time:", err);
        setLoadingUsers(false);
      });
      return () => unsub();
    }
  }, [isOpen, userProfile]);

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) {
      setAddMemberMsg({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    setAddingMember(true);
    setAddMemberMsg(null);

    try {
      await addNewMemberByAdmin(
        newMemberEmail,
        newMemberName,
        newMemberRole,
        newMemberPresentation
      );

      setAddMemberMsg({ type: 'success', text: `Successfully added ${newMemberName || newMemberEmail}!` });
      setNewMemberEmail('');
      setNewMemberName('');
      setNewMemberRole('auditor');
      setNewMemberPresentation(false);
      setTimeout(() => setAddMemberMsg(null), 3000);
    } catch (err: any) {
      console.error("Error adding new member:", err);
      setAddMemberMsg({ type: 'error', text: err.message || 'Failed to add member.' });
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (uid: string, newRole: UserRole) => {
    setUpdatingRoleFor(uid);
    try {
      await updateUserRole(uid, newRole);
      setUsers(users.map(u => u.uid === uid ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error("Failed to update role", err);
    } finally {
      setUpdatingRoleFor(null);
    }
  };

  const handlePresentationAccessToggle = async (uid: string, currentAccess: boolean) => {
    setUpdatingRoleFor(uid);
    try {
      const newAccess = !currentAccess;
      await updatePresentationAccess(uid, newAccess);
      setUsers(users.map(u => u.uid === uid ? { ...u, hasPresentationAccess: newAccess } : u));
    } catch (err) {
      console.error("Failed to update presentation access", err);
    } finally {
      setUpdatingRoleFor(null);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      console.error("Failed to sign out", err);
    }
  };

  if (!isOpen || !authUser) return null;

  const isAdmin = userProfile?.role === 'admin';
  const sortedSectionKeys = sortSections(Object.keys(checklistState));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-[#faf8f5] w-full max-w-3xl rounded-3xl shadow-2xl border border-[#ded7c8] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#ded7c8] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-2">
            <UserIcon size={24} className="text-[#3c4e3f]" />
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#222a23]">
                Account & Settings
              </h2>
              <p className="text-[11px] text-[#687769] font-medium">
                {isAdmin ? 'System Administrator Control Center' : 'User Profile Details & Session'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition cursor-pointer"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 bg-[#f4f1ea]">
          {/* User Profile Summary Card */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#ded7c8] flex flex-col sm:flex-row items-center sm:items-start gap-4 shadow-2xs">
            {authUser.photoURL ? (
              <img src={authUser.photoURL} alt="Avatar" className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#3c4e3f] object-cover shrink-0 shadow-xs" />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#3c4e3f] text-amber-300 text-2xl sm:text-3xl font-black flex items-center justify-center shrink-0 border-2 border-[#ded7c8]">
                {(authUser.displayName || authUser.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black text-[#222a23] truncate">{authUser.displayName || 'Auditor User'}</h3>
                
                {/* Role Badge */}
                <div className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider border ${
                  isAdmin 
                    ? 'bg-amber-100 text-amber-900 border-amber-300' 
                    : userProfile?.role === 'auditor'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-blue-100 text-blue-900 border-blue-300'
                }`}>
                  {isAdmin ? <Shield size={13} /> : <Check size={13} />}
                  <span>{userProfile?.role === 'admin' ? 'System Admin' : userProfile?.role === 'auditor' ? 'Auditor Badge' : 'Visitor Badge'}</span>
                </div>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#687769] truncate mt-1">{authUser.email}</p>
              
              {!isAdmin && (
                <p className="text-[11px] text-[#687769] font-medium pt-2 italic">
                  Logged in as <strong className="text-[#222a23] uppercase">{userProfile?.role || 'user'}</strong>. Full admin privileges are managed by System Administrator.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
            >
              <LogOut size={15} /> Sign Out
            </button>
          </div>

          {/* ADMIN ONLY PANEL */}
          {isAdmin ? (
            <div className="bg-white rounded-2xl border border-[#ded7c8] overflow-hidden shadow-2xs space-y-0">
              {/* Admin Panel Header & Tabs */}
              <div className="p-4 bg-[#faf8f5] border-b border-[#ded7c8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Settings size={20} className="text-[#3c4e3f]" />
                  <h3 className="text-base sm:text-lg font-black text-[#222a23]">
                    Admin Management Panel
                  </h3>
                </div>

                {/* Navigation Tabs */}
                <div className="flex items-center gap-1 bg-[#eae5d9] p-1 rounded-xl w-full sm:w-auto overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setAdminTab('members')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      adminTab === 'members' ? 'bg-[#3c4e3f] text-amber-300 shadow-xs' : 'text-[#687769] hover:text-[#222a23]'
                    }`}
                  >
                    <ShieldAlert size={14} /> Members
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminTab('sections')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      adminTab === 'sections' ? 'bg-[#3c4e3f] text-amber-300 shadow-xs' : 'text-[#687769] hover:text-[#222a23]'
                    }`}
                  >
                    <Layers size={14} /> Sections
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminTab('data')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      adminTab === 'data' ? 'bg-[#3c4e3f] text-amber-300 shadow-xs' : 'text-[#687769] hover:text-[#222a23]'
                    }`}
                  >
                    <Database size={14} /> Data Manager
                  </button>
                </div>
              </div>

              {/* TAB 1: MEMBER MANAGEMENT */}
              {adminTab === 'members' && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#ded7c8]/80 flex-wrap gap-2">
                    <div>
                      <h4 className="font-black text-[#222a23] text-sm sm:text-base">Registered Members Directory ({users.length})</h4>
                      <p className="text-[11px] text-[#687769] font-medium">Manage user permissions, roles, and presentation access.</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddMemberForm(!showAddMemberForm)}
                      className="px-3.5 py-1.5 bg-[#3c4e3f] hover:bg-[#2d3b30] text-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <UserPlus size={14} />
                      {showAddMemberForm ? 'Close Form' : 'Add / Invite Member'}
                    </button>
                  </div>

                  {/* Add Member Form */}
                  {showAddMemberForm && (
                    <form onSubmit={handleAddMemberSubmit} className="p-4 bg-[#faf8f5] border border-[#ded7c8] rounded-2xl space-y-3 animate-fadeIn">
                      <h5 className="font-bold text-[#222a23] text-xs uppercase tracking-wider flex items-center gap-1.5">
                        <UserPlus size={15} className="text-[#3c4e3f]" /> Pre-Add / Invite New Auditor or Viewer
                      </h5>

                      {addMemberMsg && (
                        <div className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                          addMemberMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
                        }`}>
                          {addMemberMsg.type === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
                          {addMemberMsg.text}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-[#687769] mb-1">Email Address *</label>
                          <div className="relative">
                            <Mail size={14} className="absolute left-3 top-2.5 text-gray-400" />
                            <input
                              type="email"
                              required
                              placeholder="member@company.com"
                              value={newMemberEmail}
                              onChange={(e) => setNewMemberEmail(e.target.value)}
                              className="w-full pl-8 pr-3 py-1.5 text-xs font-bold bg-white border border-[#ded7c8] rounded-xl outline-none focus:border-[#3c4e3f]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#687769] mb-1">Full Name</label>
                          <input
                            type="text"
                            placeholder="e.g. Alex Auditor"
                            value={newMemberName}
                            onChange={(e) => setNewMemberName(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-[#ded7c8] rounded-xl outline-none focus:border-[#3c4e3f]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-[#687769] mb-1">Assigned Role</label>
                          <select
                            value={newMemberRole}
                            onChange={(e) => setNewMemberRole(e.target.value as UserRole)}
                            className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-[#ded7c8] rounded-xl outline-none focus:border-[#3c4e3f]"
                          >
                            <option value="auditor">Auditor (Can Perform & Submit Audits)</option>
                            <option value="viewer">Visitor (Read-Only)</option>
                            <option value="admin">System Admin (Full Control)</option>
                          </select>
                        </div>

                        <div className="flex items-center pt-4">
                          <label className="flex items-center gap-2 text-xs font-bold text-[#222a23] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={newMemberPresentation}
                              onChange={(e) => setNewMemberPresentation(e.target.checked)}
                              className="w-4 h-4 rounded text-[#3c4e3f]"
                            />
                            Grant Presentation Access
                          </label>
                        </div>
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          disabled={addingMember}
                          className="px-4 py-2 bg-[#3c4e3f] hover:bg-[#2d3b30] text-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                        >
                          {addingMember ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                          Save & Add Member
                        </button>
                      </div>
                    </form>
                  )}

                  {loadingUsers ? (
                    <div className="py-8 flex justify-center">
                      <Loader2 size={24} className="animate-spin text-[#3c4e3f]" />
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {users
                        .sort((a, b) => {
                          if (a.role === 'admin' && b.role !== 'admin') return -1;
                          if (b.role === 'admin' && a.role !== 'admin') return 1;
                          return (b.lastActive || b.createdAt || '').localeCompare(a.lastActive || a.createdAt || '');
                        })
                        .map(user => {
                          const isGoogleUser = user.authProvider === 'google.com' || (user.email && user.email.toLowerCase().endsWith('@gmail.com'));
                          return (
                            <div key={user.uid} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-[#faf8f5] border border-[#ded7c8] rounded-xl hover:border-[#3c4e3f]/40 transition shadow-2xs">
                              <div className="flex items-center gap-3 min-w-0">
                                {user.photoURL ? (
                                  <img src={user.photoURL} alt="Avatar" className="w-9 h-9 rounded-full border border-[#3c4e3f] object-cover shrink-0" />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-[#3c4e3f] text-amber-300 font-black text-xs flex items-center justify-center shrink-0 border border-[#ded7c8]">
                                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-extrabold text-[#222a23] text-xs sm:text-sm truncate">{user.displayName || user.email}</p>
                                    {user.uid === authUser.uid && (
                                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded border border-emerald-300">You</span>
                                    )}
                                    
                                    {/* Auth Source Badge */}
                                    {isGoogleUser ? (
                                      <span className="text-[9px] font-extrabold bg-blue-50 text-blue-800 border border-blue-200 px-1.5 py-0.5 rounded flex items-center gap-1">
                                        Google Account
                                      </span>
                                    ) : (
                                      <span className="text-[9px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                                        Email / Password
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#687769] font-medium truncate mt-0.5">{user.email}</p>
                                </div>
                              </div>
                              
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={updatingRoleFor === user.uid || user.role === 'admin'}
                                  onClick={() => handlePresentationAccessToggle(user.uid, !!user.hasPresentationAccess)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 border cursor-pointer disabled:opacity-50 ${
                                    user.role === 'admin' || user.hasPresentationAccess
                                      ? 'bg-purple-100 text-purple-800 border-purple-300'
                                      : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-purple-50 hover:text-purple-700'
                                  }`}
                                  title="Toggle Presentation Access"
                                >
                                  <Presentation size={13} />
                                  {user.role === 'admin' ? 'Presentation' : (user.hasPresentationAccess ? 'Access Granted' : 'Access Denied')}
                                </button>

                                <select
                                  value={user.role}
                                  disabled={updatingRoleFor === user.uid || user.uid === authUser.uid}
                                  onChange={(e) => handleRoleChange(user.uid, e.target.value as UserRole)}
                                  className="px-2.5 py-1 bg-white border border-[#ded7c8] rounded-lg text-xs font-black text-[#222a23] focus:outline-none focus:border-[#3c4e3f] disabled:opacity-50 cursor-pointer"
                                >
                                  <option value="viewer">Visitor (Read Only)</option>
                                  <option value="auditor">Auditor (Can Audit)</option>
                                  <option value="admin">System Admin</option>
                                </select>
                                {updatingRoleFor === user.uid && <Loader2 size={14} className="animate-spin text-[#3c4e3f]" />}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: SECTIONS & SUB-SECTIONS MANAGEMENT */}
              {adminTab === 'sections' && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#ded7c8]/80 flex-wrap gap-2">
                    <div>
                      <h4 className="font-black text-[#222a23] text-sm sm:text-base">
                        Department Sections Serial Order ({sortedSectionKeys.length})
                      </h4>
                      <p className="text-[11px] text-[#687769] font-medium">
                        Sections strictly follow requested serial order: Sewing, Cutting, Fusing, Template, Finishing, Accessories, Fabric, General, Maintenance.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onAddSectionClick) onAddSectionClick();
                      }}
                      className="px-3.5 py-1.5 bg-[#3c4e3f] hover:bg-[#2d3b30] text-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Plus size={15} /> Add New Section
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {sortedSectionKeys.map((secKey, idx) => {
                      const secData = checklistState[secKey] || {};
                      const pointsCount = secData.points?.length || 0;
                      const hasFloors = secData.floors && Object.keys(secData.floors).length > 0;
                      const floorNames = hasFloors ? Object.keys(secData.floors) : [];

                      return (
                        <div key={secKey} className="p-3.5 bg-[#faf8f5] border border-[#ded7c8] rounded-2xl flex flex-col justify-between space-y-2 relative group hover:border-[#3c4e3f]/40 transition shadow-2xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-lg bg-[#eae5d9] text-[#3c4e3f] font-black text-xs flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div>
                                <h5 className="font-black text-sm text-[#222a23]">{secData.name || secKey}</h5>
                                <p className="text-[11px] font-semibold text-[#687769]">
                                  {pointsCount} Checkpoints {hasFloors ? `• ${floorNames.length} Sub-sections / Floors` : ''}
                                </p>
                              </div>
                            </div>

                            {/* Delete Section Button (Admin Random Security Dial Code Required) */}
                            <button
                              type="button"
                              onClick={() => setTargetDeleteSection(secKey)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                              title="Delete Section (Requires Security Verification)"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          {hasFloors && (
                            <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[#ded7c8]/60">
                              <span className="text-[10px] font-bold text-[#687769] uppercase">Floors:</span>
                              {floorNames.map((fName) => (
                                <span key={fName} className="text-[10px] font-bold bg-[#eae5d9] text-[#38453a] px-2 py-0.5 rounded-md">
                                  {fName}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: DATA MANAGEMENT */}
              {adminTab === 'data' && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="pb-2 border-b border-[#ded7c8]/80">
                    <h4 className="font-black text-[#222a23] text-sm sm:text-base">System Data Management</h4>
                    <p className="text-[11px] text-[#687769] font-medium">Perform complete audit resets, backup downloads, or restore defaults.</p>
                  </div>

                  <div className="p-4 bg-red-50 rounded-2xl border border-red-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h5 className="font-extrabold text-red-900 text-sm flex items-center gap-1.5">
                        <Database size={16} className="text-red-600" /> Audit Logs & Backup Control
                      </h5>
                      <p className="text-xs text-red-800 font-medium">
                        Permanently clear or export daily audit data and manage default checklists.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsDataModalOpen(true)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs transition cursor-pointer shadow-sm shrink-0"
                    >
                      Open Data Manager Modal
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <DataManagementModal isOpen={isDataModalOpen} onClose={() => setIsDataModalOpen(false)} />

      {/* Admin Random Code Section Deletion Security Confirmation Modal */}
      {targetDeleteSection && (
        <SecurityConfirmModal
          isOpen={!!targetDeleteSection}
          actionType="delete_section"
          sectionName={checklistState[targetDeleteSection]?.name || targetDeleteSection}
          onConfirm={() => {
            if (onDeleteSection && targetDeleteSection) {
              onDeleteSection(targetDeleteSection);
            }
            setTargetDeleteSection(null);
          }}
          onClose={() => setTargetDeleteSection(null)}
        />
      )}
    </div>
  );
};
