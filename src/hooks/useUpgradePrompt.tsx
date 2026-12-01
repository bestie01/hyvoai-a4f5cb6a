import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { usePlanLimits } from "@/hooks/usePlanLimits";

/** Friendly "limit reached" toast with a button that opens the plans page. */
export function useUpgradePrompt() {
  const { toast } = useToast();
  const navigate = useNavigate();
  return useCallback(
    (title: string, description?: string) => {
      toast({
        title,
        description,
        action: (
          <ToastAction altText="View plans" onClick={() => navigate("/pricing")}>
            View plans
          </ToastAction>
        ),
      });
    },
    [toast, navigate],
  );
}

/**
 * Spends one AI action from today's plan budget. Returns false (and shows the
 * upgrade prompt) when the budget is used up.
 */
export function useAiGate() {
  const { consumeAi, unlimited } = usePlanLimits();
  const promptUpgrade = useUpgradePrompt();
  return useCallback((): boolean => {
    if (unlimited) return true;
    const spend = consumeAi();
    if (!spend.ok) {
      promptUpgrade("Daily AI limit reached", spend.message);
      return false;
    }
    return true;
  }, [consumeAi, unlimited, promptUpgrade]);
}
