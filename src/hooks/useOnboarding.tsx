import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { clearGuidedSetupProgress } from '@/lib/guided-setup';

const ONBOARDING_KEY = 'hyvo-onboarding-completed';
const TOUR_KEY = 'hyvo-tour-completed';

interface OnboardingState {
  showWelcome: boolean;
  isFirstVisit: boolean;
}

/** First-run persistence for the resumable guided setup, not the retired generic tour. */
export function useOnboarding() {
  const { user } = useAuth();
  const [state, setState] = useState<OnboardingState>({
    showWelcome: false,
    isFirstVisit: false,
  });

  useEffect(() => {
    if (!user) {
      setState({ showWelcome: false, isFirstVisit: false });
      return;
    }

    const hasCompletedOnboarding = localStorage.getItem(`${ONBOARDING_KEY}-${user.id}`) === 'true';
    setState({
      showWelcome: !hasCompletedOnboarding,
      isFirstVisit: !hasCompletedOnboarding,
    });
  }, [user]);

  const completeWelcome = useCallback(() => {
    if (!user) return;
    localStorage.setItem(`${ONBOARDING_KEY}-${user.id}`, 'true');
    setState({ showWelcome: false, isFirstVisit: false });
  }, [user]);

  /** Dismiss for this visit without discarding resumable checklist progress. */
  const dismissWelcome = useCallback(() => {
    setState((current) => ({ ...current, showWelcome: false }));
  }, []);

  const resetOnboarding = useCallback(() => {
    if (!user) return;
    localStorage.removeItem(`${ONBOARDING_KEY}-${user.id}`);
    localStorage.removeItem(`${TOUR_KEY}-${user.id}`);
    clearGuidedSetupProgress(user.id);
    setState({ showWelcome: true, isFirstVisit: true });
  }, [user]);

  return {
    ...state,
    completeWelcome,
    dismissWelcome,
    resetOnboarding,
  };
}
