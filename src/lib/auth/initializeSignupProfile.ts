import { updateProfile, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { clientApiUrl } from "@/lib/clientApiUrl";

export type PendingSignup = {
  user: User;
  name: string;
  interests: string[];
};

// Initialize the profile using the exact Firebase user
// returned by the signup process.
export async function initializeSignupProfile({
  user,
  name,
  interests,
}: PendingSignup) {
  if (auth.currentUser?.uid !== user.uid) {
    throw new Error("AUTH_REQUIRED");
  }

  const displayName = name.trim();

  if (displayName && user.displayName !== displayName) {
    await updateProfile(user, { displayName });
  }

  const token = await user.getIdToken(true);

  if (auth.currentUser?.uid !== user.uid) {
    throw new Error("AUTH_REQUIRED");
  }

  const response = await fetch(
    clientApiUrl("/api/user/profile"),
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ interests }),
      credentials: "omit",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Account profile could not be initialized");
  }
}