import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { getConsent, setConsent, loadAnalytics, onConsentReopen } from "@/lib/analytics";

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (getConsent() === null) setVisible(true);
    // Load for returning visitors who already accepted.
    loadAnalytics();
    return onConsentReopen(() => setVisible(true));
  }, []);

  if (!visible) return null;

  function choose(accepted: boolean) {
    setConsent(accepted ? "granted" : "denied");
    if (accepted) loadAnalytics();
    setVisible(false);
  }

  return (
    <div role="dialog" aria-label="Analytics consent" className="fixed inset-x-0 bottom-0 z-50 p-4">
      <div className="bg-card mx-auto flex max-w-3xl flex-col gap-4 rounded-xl border p-5 shadow-lg sm:flex-row sm:items-center">
        <p className="text-muted-foreground flex-1 text-sm leading-relaxed">
          Analytics are optional. If you accept, we load Google Analytics and Microsoft Clarity to
          see which pages are useful — nothing loads if you decline, and the whole site works either
          way. You can change this any time. See our{" "}
          <Link to="/privacy" className="text-gold underline">
            privacy policy
          </Link>
          .
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => choose(false)}>
            Decline
          </Button>
          <Button size="sm" onClick={() => choose(true)}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
