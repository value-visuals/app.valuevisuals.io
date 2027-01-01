"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type TurnstileAction = "signup" | "signin";

type WidgetAPI = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: TurnstileAction;
      theme: "light" | "dark";
      size: "compact" | "flexible";
      appearance: "interaction-only" | "always";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      "timeout-callback": () => void;
    }
  ) => string;
  remove: (widgetId: string) => void;
};

const SITE_KEY =
  process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY;

export default function Turnstile({
  action = "signup",
  onTokenChange,
}: {
  action?: TurnstileAction;
  onTokenChange: (token: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;

    const api = (window as Window & {
      turnstile?: WidgetAPI;
    }).turnstile;

    if (!ready || !SITE_KEY || !container || !api) return;

    let widgetId: string | undefined;
    let size: "compact" | "flexible" | undefined;

    const render = () => {
      const nextSize =
        container.clientWidth < 300 ? "compact" : "flexible";

      if (widgetId !== undefined && size === nextSize) return;

      onTokenChange("");

      if (widgetId !== undefined) {
        api.remove(widgetId);
        widgetId = undefined;
      }

      size = nextSize;

      try {
        widgetId = api.render(container, {
          sitekey: SITE_KEY,
          action,
          size,

          theme: container.closest(".dark")
            ? "dark"
            : "light",

          appearance: action === "signin"
            ? "always"
            : "interaction-only",

          callback: (token) => {
            setFailed(false);
            onTokenChange(token);
          },

          "expired-callback": () => {
            onTokenChange("");
          },

          "error-callback": () => {
            onTokenChange("");
            setFailed(true);
          },

          "timeout-callback": () => {
            onTokenChange("");
          },
        });
      } catch {
        widgetId = undefined;
        setFailed(true);
      }
    };

    render();

    const observer = new ResizeObserver(render);
    observer.observe(container);

    return () => {
      observer.disconnect();

      if (widgetId !== undefined) {
        api.remove(widgetId);
      }
    };
  }, [ready, action, onTokenChange]);

  if (!SITE_KEY) {
    return (
      <p role="alert" className="auth-error">
        Human verification is not configured.
      </p>
    );
  }

  return (
    <div className="vv-turnstile">
      <Script
        id="vv-turnstile-script"
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
        onError={() => {
          onTokenChange("");
          setFailed(true);
        }}
      />

      <div ref={containerRef} />

      {failed && (
        <p role="alert" className="auth-error">
          Human verification could not load.
          Refresh the page and try again.
        </p>
      )}
    </div>
  );
}