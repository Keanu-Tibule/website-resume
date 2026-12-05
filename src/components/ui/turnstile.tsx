"use client";

import Script from "next/script";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

type TurnstileOptions = {
  sitekey: string;
  action: "contact" | "admin_otp";
  theme: "light" | "dark";
  appearance: "interaction-only";
  size: "normal" | "compact";
  "response-field": false;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
  "timeout-callback": () => void;
  "unsupported-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: TurnstileOptions): string;
      reset(id: string): void;
      remove(id: string): void;
    };
  }
}

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

export type TurnstileHandle = { reset: () => void };

export function Turnstile({
  action,
  theme,
  onToken,
  ref,
}: {
  action: TurnstileOptions["action"];
  theme: TurnstileOptions["theme"];
  onToken: (token: string) => void;
  ref: Ref<TurnstileHandle>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [script, setScript] = useState<"loading" | "ready" | "error">("loading");
  const [widgetError, setWidgetError] = useState(false);

  useImperativeHandle(ref, () => ({
    reset() {
      onToken("");
      if (widgetId.current !== null) {
        window.turnstile?.reset(widgetId.current);
      }
    },
  }), [onToken]);

  useEffect(() => {
    const api = window.turnstile;
    const element = container.current;
    if (script !== "ready" || !api || !element || !turnstileSiteKey) {
      return;
    }

    function fail() {
      onToken("");
      setWidgetError(true);
    }

    try {
      const id = api.render(element, {
        sitekey: turnstileSiteKey,
        action,
        theme,
        appearance: "interaction-only",
        size: element.clientWidth >= 300 ? "normal" : "compact",
        "response-field": false,
        callback(token) {
          setWidgetError(false);
          onToken(token);
        },
        "error-callback": fail,
        "timeout-callback": fail,
        "unsupported-callback": fail,
        "expired-callback": () => onToken(""),
      });
      widgetId.current = id;
      return () => {
        widgetId.current = null;
        api.remove(id);
        onToken("");
      };
    } catch {
      fail();
    }
  }, [action, onToken, script, theme]);

  return (
    <div className="min-w-0">
      {turnstileSiteKey && (
        <Script
          id="cloudflare-turnstile"
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          onReady={() => setScript(window.turnstile ? "ready" : "error")}
          onError={() => setScript("error")}
        />
      )}
      <div ref={container} />
      {(!turnstileSiteKey || script === "error" || widgetError) && (
        <p className="text-sm text-[rgb(var(--muted))]" role="status">
          Security check unavailable. Reload the page to try again.
        </p>
      )}
    </div>
  );
}
