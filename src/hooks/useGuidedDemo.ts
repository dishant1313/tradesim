import { useEffect, useRef } from 'react';
import { GUIDED_STAGES } from '../data/education';
import { useTradeSimStore } from '../store/useTradeSimStore';

/**
 * Orchestrates the Guided Demo Mode timer and stage-by-stage deterministic execution.
 * Strictly halts all state transitions when paused.
 */
export function useGuidedDemo() {
  const guidedMode = useTradeSimStore((s) => s.guidedMode);
  const guidedPlaying = useTradeSimStore((s) => s.guidedPlaying);
  const guidedStageIndex = useTradeSimStore((s) => s.guidedStageIndex);
  const guidedSpeed = useTradeSimStore((s) => s.guidedSpeed);

  const actionTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    if (!guidedMode || !guidedPlaying) {
      return;
    }

    const stage = GUIDED_STAGES[guidedStageIndex];
    if (!stage) return;

    const factor = 1 / guidedSpeed;
    const actionDelay = Math.round(1800 * factor);
    const stageDuration = Math.round(stage.durationMs * factor);

    actionTimerRef.current = window.setTimeout(() => {
      const st = useTradeSimStore.getState();
      if (!st.guidedMode || !st.guidedPlaying) return;

      if (stage.id === 'verification') {
        if (st.investor.dematAccountStatus !== 'ACTIVE') {
          st.verifyAllSteps();
        }
      } else if (stage.id === 'payments') {
        if (st.payments.filter((p) => p.status === 'CONFIRMED').length === 0) {
          st.depositFunds({ amountRupees: 15000 });
        }
      } else if (stage.id === 'market') {
        if (st.orders.length === 0) {
          st.placeOrder({
            side: 'BUY',
            type: 'LIMIT',
            quantity: 100,
            limitPriceRupees: 100.5,
            autoMatch: false,
          });
        }
      } else if (stage.id === 'execution_step1') {
        if (st.trades.length === 0) {
          st.executeNextMatch();
        }
      } else if (stage.id === 'execution_step2') {
        if (st.trades.length === 1) {
          st.executeNextMatch();
        }
      } else if (stage.id === 'settlement') {
        const pending = st.settlements.find((s) => s.status !== 'SETTLED');
        if (pending) {
          st.advanceToT1(pending.id);
        }
      }
    }, actionDelay);

    advanceTimerRef.current = window.setTimeout(() => {
      const st = useTradeSimStore.getState();
      if (!st.guidedMode || !st.guidedPlaying) return;
      if (st.guidedStageIndex < GUIDED_STAGES.length - 1) {
        st.nextGuidedStage();
      } else {
        st.pauseGuided();
      }
    }, stageDuration);

    return () => {
      if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    };
  }, [guidedMode, guidedPlaying, guidedStageIndex, guidedSpeed]);
}
