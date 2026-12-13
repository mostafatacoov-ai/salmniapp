"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "./TranslationProvider";
import { useToast } from "./Toast";
import { errorMessage } from "@/lib/i18n";

// Runs an API call, shows a toast, and refreshes the server-rendered data on success.
export function useAction() {
  const { t } = useT();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(null);

  const run = async (key, fn, successMessage, { refresh = true } = {}) => {
    setBusy(key);
    try {
      const result = await fn();
      if (successMessage) toast.success(successMessage);
      if (refresh) router.refresh();
      return result ?? true;
    } catch (err) {
      toast.error(errorMessage(err, t));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return { busy, run };
}
