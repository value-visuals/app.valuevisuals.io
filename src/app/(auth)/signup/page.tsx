"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";

import {
  initializeSignupProfile,
  type PendingSignup,
} from "@/lib/auth/initializeSignupProfile";

import { authErrorMessage } from "@/lib/auth/authErrorMessage";

export default function SignUpPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [profileWarning, setProfileWarning] = useState("");

  const [pendingSignup, setPendingSignup] =
    useState<PendingSignup | null>(null);

  async function completeProfile(pending: PendingSignup) {
    try {
      await initializeSignupProfile(pending);

      setPendingSignup(null);
      setProfileWarning("");

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setProfileWarning(
        "Your account was created, but profile setup could not finish. Retry setup or update your interests later in Settings."
      );
    }
  }

  async function retryProfile() {
    if (!pendingSignup) return;

    setLoading(true);

    try {
      await completeProfile(pendingSignup);
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const pending = {
        user: result.user,
        name,
        interests,
      };

      setPendingSignup(pending);
      setPassword("");

      await completeProfile(pending);
    } catch (error: unknown) {
      setError(authErrorMessage(error, "signup"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-scene px-4 py-14 sm:py-20">
      <div className="auth-panel">
        <div className="mb-8">
          <span className="eyebrow">START TRACKING</span>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Create your workspace.
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Your market data stays public. Your financial
            workspace stays private.
          </p>
        </div>

        {error && (
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}

        {profileWarning ? (
          <div role="status" className="auth-notice">
            <p>{profileWarning}</p>

            <button
              type="button"
              className="underline"
              disabled={loading}
              onClick={() => void retryProfile()}
            >
              {loading ? "Retrying…" : "Retry profile setup"}
            </button>

            {" · "}

            <Link className="underline" href="/dashboard">
              Continue to dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium">
              Name

              <div className="auth-field mt-2">
                <UserRound size={18} />

                <input
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  autoComplete="name"
                  placeholder="Your name"
                  required
                  maxLength={100}
                />
              </div>
            </label>

            <label className="block text-sm font-medium">
              Email address

              <div className="auth-field mt-2">
                <Mail size={18} />

                <input
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </label>

            <label className="block text-sm font-medium">
              Password

              <div className="auth-field mt-2">
                <LockKeyhole size={18} />

                <input
                  type={visible ? "text" : "password"}
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  aria-label={
                    visible ? "Hide password" : "Show password"
                  }
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </label>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                Markets you follow{" "}

                <span className="text-muted-foreground font-normal">
                  (optional)
                </span>
              </legend>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    "bitcoin",
                    "ethereum",
                    "monero",
                    "gold",
                    "silver",
                  ] as const
                ).map((item) => (
                  <label
                    key={item}
                    className={`vv-interest-chip ${
                      interests.includes(item) ? "active" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={interests.includes(item)}
                      onChange={(event) =>
                        setInterests((current) =>
                          event.target.checked
                            ? [...current, item]
                            : current.filter((value) => value !== item)
                        )
                      }
                    />

                    <span className="capitalize">{item}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              className="btn-primary w-full justify-center"
              disabled={loading}
              type="submit"
            >
              {loading ? "Creating account…" : "Create account"}

              <ArrowRight size={16} />
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}

          <Link
            href="/signin"
            className="font-semibold text-foreground hover:underline"
          >
            Sign in
          </Link>
        </p>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Only Firebase Authentication handles your credentials.
        </p>
      </div>
    </main>
  );
}