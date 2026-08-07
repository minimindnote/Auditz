import { doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc, query, where, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { User } from 'firebase/auth';

export type UserRole = 'admin' | 'auditor' | 'viewer';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  hasPresentationAccess?: boolean;
  createdAt: string;
  lastActive?: string;
  authProvider?: string;
  photoURL?: string;
}

export const syncUserProfile = async (user: User, explicitDisplayName?: string): Promise<UserProfile> => {
  const userRef = doc(db, 'users', user.uid);
  
  let existingData: Partial<UserProfile> | null = null;
  let oldEmailDocIdToDelete: string | null = null;

  try {
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      existingData = userSnap.data() as UserProfile;
    } else if (user.email) {
      // Check if admin pre-added this user by email docId or email field
      const cleanEmail = user.email.toLowerCase().trim();
      const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
      const emailSnap = await getDocs(q);
      if (!emailSnap.empty) {
        const foundDoc = emailSnap.docs[0];
        existingData = foundDoc.data() as UserProfile;
        if (foundDoc.id !== user.uid) {
          oldEmailDocIdToDelete = foundDoc.id;
        }
      }
    }
  } catch (error: any) {
    console.warn("Could not fetch user profile from server:", error);
  }

  const cleanEmail = (user.email || existingData?.email || '').toLowerCase().trim();
  const isAdminEmail = cleanEmail === 'minimindnote@gmail.com' || cleanEmail === 'minimindnotes@gmail.com';
  
  const role: UserRole = isAdminEmail 
    ? 'admin' 
    : (existingData?.role || 'auditor'); // Default registered/Google users to auditor so they can work immediately

  const name = explicitDisplayName || user.displayName || existingData?.displayName || cleanEmail.split('@')[0] || 'New Member';
  const provider = user.providerData?.[0]?.providerId || existingData?.authProvider || 'google.com';

  const isNew = !existingData || !existingData.createdAt;

  const profileData: UserProfile = {
    uid: user.uid,
    email: cleanEmail,
    displayName: name,
    role,
    hasPresentationAccess: existingData?.hasPresentationAccess ?? (role === 'admin' || role === 'auditor'),
    createdAt: existingData?.createdAt || new Date().toISOString(),
    lastActive: new Date().toISOString(),
    authProvider: provider,
    photoURL: user.photoURL || existingData?.photoURL || ''
  };

  try {
    // Write normalized user profile with UID as key
    await setDoc(userRef, profileData, { merge: true });

    // Clean up temporary email-based doc if admin pre-added user by email
    if (oldEmailDocIdToDelete) {
      await deleteDoc(doc(db, 'users', oldEmailDocIdToDelete)).catch(console.error);
    }

    // Send real-time notification for new members joining
    if (isNew) {
      await addDoc(collection(db, 'notifications'), {
        type: 'system',
        text: `${profileData.displayName} signed in to QMS Audit (${provider.includes('google') ? 'Google' : 'Email'})`,
        senderId: user.uid,
        createdAt: new Date().toISOString()
      }).catch(console.error);
    }
  } catch (err) {
    console.warn("Could not sync profile to Firestore server:", err);
  }

  localStorage.setItem(`userProfile_${user.uid}`, JSON.stringify(profileData));
  return profileData;
};

export const addNewMemberByAdmin = async (
  email: string,
  displayName: string,
  role: UserRole = 'auditor',
  hasPresentationAccess: boolean = false
): Promise<UserProfile> => {
  const cleanEmail = email.toLowerCase().trim();
  const cleanName = displayName.trim() || cleanEmail.split('@')[0];
  
  // Use email as doc ID fallback if UID is not known yet
  const docId = cleanEmail.replace(/[^a-zA-Z0-9]/g, '_');
  const userRef = doc(db, 'users', docId);

  const newMember: UserProfile = {
    uid: docId,
    email: cleanEmail,
    displayName: cleanName,
    role,
    hasPresentationAccess: role === 'admin' ? true : hasPresentationAccess,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString()
  };

  await setDoc(userRef, newMember, { merge: true });

  // Post system notification
  await addDoc(collection(db, 'notifications'), {
    type: 'system',
    text: `Admin added new member: ${cleanName} (${role})`,
    senderId: 'admin',
    createdAt: new Date().toISOString()
  }).catch(console.error);

  return newMember;
};

export const getAllUsers = async (): Promise<UserProfile[]> => {
  const usersRef = collection(db, 'users');
  const snap = await getDocs(usersRef);
  return snap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
};

export const updateUserRole = async (uid: string, newRole: UserRole) => {
  const userRef = doc(db, 'users', uid);
  await setDoc(userRef, { role: newRole }, { merge: true });
};

export const updatePresentationAccess = async (uid: string, hasAccess: boolean) => {
  const userRef = doc(db, 'users', uid);
  await setDoc(userRef, { hasPresentationAccess: hasAccess }, { merge: true });
};

