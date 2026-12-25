import { firebaseAuth, firestore, requireFirebase } from "@/lib/firebase";
import type { UserProfile } from "@/types";
import {
  type ApplicationVerifier,
  type ConfirmationResult,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const LS_GUEST_KEY = "fb_guest";
const LS_TOKEN_KEY = "fb_auth_token";
const LS_PHONE_KEY = "fb_phone";
const FARMER_COLLECTION = "farmers";

interface FarmerRegistration {
  phoneNumber: string;
  name: string;
  location: string;
  preferredLanguage: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  isGuest: boolean;
  isLoading: boolean;
  sendOtp: (
    phoneNumber: string,
    verifier: ApplicationVerifier,
  ) => Promise<ConfirmationResult>;
  verifyLoginOtp: (
    confirmation: ConfirmationResult,
    code: string,
  ) => Promise<void>;
  verifyRegistrationOtp: (
    confirmation: ConfirmationResult,
    code: string,
    profile: FarmerRegistration,
  ) => Promise<void>;
  logout: () => void;
  guestLogin: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isFarmerProfile(value: unknown): value is UserProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.phoneNumber === "string" &&
    typeof profile.name === "string" &&
    typeof profile.location === "string" &&
    typeof profile.preferredLanguage === "string"
  );
}

async function getFarmerProfile(uid: string): Promise<UserProfile | null> {
  const { db } = requireFirebase();
  const profileSnapshot = await getDoc(doc(db, FARMER_COLLECTION, uid));
  const profile = profileSnapshot.data();
  return profileSnapshot.exists() && isFarmerProfile(profile) ? profile : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const registrationInProgress = useRef(false);

  useEffect(() => {
    localStorage.removeItem(LS_TOKEN_KEY);
    localStorage.removeItem(LS_PHONE_KEY);

    if (localStorage.getItem(LS_GUEST_KEY) === "true") {
      setIsGuest(true);
      setIsLoading(false);
      return;
    }

    if (!firebaseAuth || !firestore) {
      setIsLoading(false);
      return;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      async (firebaseUser) => {
        if (!active) return;
        if (registrationInProgress.current) {
          setIsLoading(false);
          return;
        }
        if (localStorage.getItem(LS_GUEST_KEY) === "true") {
          setIsGuest(true);
          setUser(null);
          setIsLoading(false);
          return;
        }

        setIsGuest(false);
        if (!firebaseUser) {
          setUser(null);
          setIsLoading(false);
          return;
        }

        try {
          const profile = await getFarmerProfile(firebaseUser.uid);
          if (active) setUser(profile);
        } catch (error) {
          console.error(
            "Could not restore the Firebase farmer profile.",
            error,
          );
          if (active) setUser(null);
        } finally {
          if (active) setIsLoading(false);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function sendOtp(
    phoneNumber: string,
    verifier: ApplicationVerifier,
  ): Promise<ConfirmationResult> {
    const { auth } = requireFirebase();
    return signInWithPhoneNumber(auth, phoneNumber, verifier);
  }

  async function verifyLoginOtp(
    confirmation: ConfirmationResult,
    code: string,
  ): Promise<void> {
    const { auth } = requireFirebase();
    const { user: firebaseUser } = await confirmation.confirm(code);
    const profile = await getFarmerProfile(firebaseUser.uid);

    if (!profile) {
      await signOut(auth);
      throw new Error(
        "No farmer profile was found for this number. Please sign up.",
      );
    }

    setUser(profile);
    setIsGuest(false);
    localStorage.removeItem(LS_GUEST_KEY);
  }

  async function verifyRegistrationOtp(
    confirmation: ConfirmationResult,
    code: string,
    profile: FarmerRegistration,
  ): Promise<void> {
    const { auth, db } = requireFirebase();
    registrationInProgress.current = true;
    let confirmedUid: string | null = null;
    try {
      const { user: firebaseUser } = await confirmation.confirm(code);
      confirmedUid = firebaseUser.uid;
      const profileRef = doc(db, FARMER_COLLECTION, firebaseUser.uid);
      const existingProfile = await getDoc(profileRef);

      if (existingProfile.exists()) {
        await signOut(auth);
        throw new Error(
          "An account already exists for this number. Please sign in.",
        );
      }

      const farmerProfile: UserProfile = {
        ...profile,
        phoneNumber: firebaseUser.phoneNumber || profile.phoneNumber,
      };

      await setDoc(profileRef, {
        ...farmerProfile,
        createdAt: serverTimestamp(),
      });
      setUser(farmerProfile);
      setIsGuest(false);
      localStorage.removeItem(LS_GUEST_KEY);
    } catch (error) {
      if (auth.currentUser?.uid === confirmedUid) await signOut(auth);
      throw error;
    } finally {
      registrationInProgress.current = false;
    }
  }

  function logout(): void {
    setUser(null);
    setIsGuest(false);
    localStorage.removeItem(LS_GUEST_KEY);
    if (firebaseAuth) {
      void signOut(firebaseAuth).catch((error) => {
        console.error("Could not sign out of Firebase Authentication.", error);
      });
    }
  }

  function guestLogin(): void {
    setIsGuest(true);
    setUser(null);
    localStorage.setItem(LS_GUEST_KEY, "true");
    if (firebaseAuth) {
      void signOut(firebaseAuth).catch((error) => {
        console.error(
          "Could not clear the Firebase session for guest access.",
          error,
        );
      });
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest,
        isLoading,
        sendOtp,
        verifyLoginOtp,
        verifyRegistrationOtp,
        logout,
        guestLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
