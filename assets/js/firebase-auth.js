import { deleteApp, initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";
import {
    EmailAuthProvider,
    createUserWithEmailAndPassword,
    deleteUser,
    getAuth,
    onAuthStateChanged,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signOut,
    updatePassword
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { get, getDatabase, ref, set, update } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyD_H3BtCl-rJbIH1upGF0Gou8h0mh8rItE",
    authDomain: "wadi-bina1.firebaseapp.com",
    databaseURL: "https://wadi-bina1-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "wadi-bina1",
    storageBucket: "wadi-bina1.firebasestorage.app",
    messagingSenderId: "22682661405",
    appId: "1:22682661405:web:a21858c1f36452e248ccf4",
    measurementId: "G-4S3ZSECHPL"
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
const realtimeDatabase = getDatabase(firebaseApp);
export const authStateChanged = callback => onAuthStateChanged(firebaseAuth, callback);

export function signInWithEmail(email, password) {
    return signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
}

export async function readAuthProfile(user) {
    const snapshot = await get(ref(realtimeDatabase, `userProfiles/${user.uid}`));
    const profile = snapshot.val();
    if (!profile || profile.active !== true || !profile.role || !profile.branchId) {
        throw new Error('لا يوجد ملف صلاحيات نشط لهذا الحساب. تواصل مع مسؤول النظام.');
    }
    return {
        ...profile,
        uid: user.uid,
        email: user.email || profile.email || '',
        username: profile.username || user.email || '',
        fullName: profile.fullName || profile.username || user.email || '',
        active: true,
        hidden: profile.hidden === true
    };
}

export async function signOutFirebase() {
    await signOut(firebaseAuth);
}

export async function listFirebaseUsers() {
    const snapshot = await get(ref(realtimeDatabase, 'userProfiles'));
    const profiles = snapshot.val() || {};
    return Object.entries(profiles).map(([uid, profile]) => ({ ...profile, uid }));
}

export async function saveFirebaseUser(data) {
    const profile = {
        username: data.username.trim(),
        fullName: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        role: data.role,
        branchId: data.branchId
    };
    const allBranchRoles = new Set([
        'owner',
        'general_manager',
        'general_accountant',
        'gm',
        'chief_accountant',
        'branch_manager_accountant'
    ]);
    if (profile.role !== 'owner' && profile.branchId === 'all' && !allBranchRoles.has(profile.role)) {
        throw new Error('هذا الدور يتطلب تحديد فرع.');
    }
    if (data.uid) {
        if (data.password) throw new Error('غيّر كلمة مرور الحساب من Firebase Authentication، أو اطلب من صاحبه تغييرها.');
        await update(ref(realtimeDatabase, `userProfiles/${data.uid}`), profile);
        return { ...profile, uid: data.uid };
    }
    if (!data.password || data.password.length < 8) {
        throw new Error('كلمة المرور يجب ألا تقل عن 8 أحرف.');
    }
    profile.active = true;
    profile.hidden = false;

    const creatorApp = initializeApp(firebaseConfig, `account-creator-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const creatorAuth = getAuth(creatorApp);
    let createdUser = null;
    try {
        const credential = await createUserWithEmailAndPassword(creatorAuth, profile.email, data.password);
        createdUser = credential.user;
        profile.email = createdUser.email || profile.email;
        await set(ref(realtimeDatabase, `userProfiles/${createdUser.uid}`), profile);
        return { ...profile, uid: createdUser.uid };
    } catch (error) {
        if (createdUser) {
            try {
                await deleteUser(createdUser);
            } catch (cleanupError) {
                console.error('تعذر حذف حساب Firebase غير المكتمل:', cleanupError);
            }
        }
        throw error;
    } finally {
        try {
            await signOut(creatorAuth);
        } catch (error) {
            console.error('تعذر إنهاء جلسة إنشاء المستخدم:', error);
        }
        try {
            await deleteApp(creatorApp);
        } catch (error) {
            console.error('تعذر إغلاق تطبيق Firebase المؤقت:', error);
        }
    }
}

export function setFirebaseUserActive(uid, active) {
    return update(ref(realtimeDatabase, `userProfiles/${uid}`), { active });
}

export async function changeFirebasePassword(oldPassword, newPassword) {
    const user = firebaseAuth.currentUser;
    if (!user || !user.email) throw new Error('سجّل الدخول ببريد إلكتروني أولاً.');
    const credential = EmailAuthProvider.credential(user.email, oldPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
}

export function resetFirebasePassword(email) {
    return sendPasswordResetEmail(firebaseAuth, email.trim());
}
