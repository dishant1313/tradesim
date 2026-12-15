import React from 'react';
import { GuidedDemoOverlay } from './components/GuidedDemoOverlay';
import { LifecycleProgress } from './components/LifecycleProgress';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useGuidedDemo } from './hooks/useGuidedDemo';
import { useTradeSimStore } from './store/useTradeSimStore';

const CaseStudy = React.lazy(() => import('./pages/CaseStudy'));
const AuditHistoryPage = React.lazy(() => import('./pages/AuditHistoryPage').then(m => ({ default: m.AuditHistoryPage })));
const CourseLearningsPage = React.lazy(() => import('./pages/CourseLearningsPage').then(m => ({ default: m.CourseLearningsPage })));
const ExecutionPage = React.lazy(() => import('./pages/ExecutionPage').then(m => ({ default: m.ExecutionPage })));
const MarketDashboardPage = React.lazy(() => import('./pages/MarketDashboardPage').then(m => ({ default: m.MarketDashboardPage })));
const OverviewPage = React.lazy(() => import('./pages/OverviewPage').then(m => ({ default: m.OverviewPage })));
const PaymentsPage = React.lazy(() => import('./pages/PaymentsPage').then(m => ({ default: m.PaymentsPage })));
const PortfolioRiskPage = React.lazy(() => import('./pages/PortfolioRiskPage').then(m => ({ default: m.PortfolioRiskPage })));
const SettlementPage = React.lazy(() => import('./pages/SettlementPage').then(m => ({ default: m.SettlementPage })));
const VerificationPage = React.lazy(() => import('./pages/VerificationPage').then(m => ({ default: m.VerificationPage })));

export const App: React.FC = () => {
  useGuidedDemo();
  const [presenting, setPresenting] = React.useState(document.documentElement.hasAttribute('data-present'));
  const present = () => {
    const session = useTradeSimStore.getState();
    if (session.guidedPlaying) session.pauseGuided();
    setPresenting(true);
  };
  const activeSection = useTradeSimStore((s) => s.activeSection);
  const isFullscreen = useTradeSimStore((s) => s.isFullscreen);

  if (presenting) {
    return (
      <React.Suspense fallback={<p role="status" className="p-8">Opening case study…</p>}>
        <CaseStudy onExit={() => setPresenting(false)} />
      </React.Suspense>
    );
  }

  const renderPage = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewPage onPresent={present} />;
      case 'verification':
        return <VerificationPage />;
      case 'payments':
        return <PaymentsPage />;
      case 'market':
        return <MarketDashboardPage />;
      case 'execution':
        return <ExecutionPage />;
      case 'settlement':
        return <SettlementPage />;
      case 'portfolio':
        return <PortfolioRiskPage />;
      case 'audit':
        return <AuditHistoryPage />;
      case 'learnings':
        return <CourseLearningsPage />;
      default:
        return <OverviewPage onPresent={present} />;
    }
  };

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#070b12] text-slate-100 overflow-hidden">
      <TopBar onPresent={present} />
      <LifecycleProgress />
      <GuidedDemoOverlay />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {!isFullscreen && <Sidebar />}
        <main className={`flex-1 overflow-y-auto bg-[#070b12] ${isFullscreen ? 'p-6' : 'p-5'}`}>
          <div className="max-w-7xl mx-auto">
            <React.Suspense fallback={<p role="status">Loading module…</p>}>
              {renderPage()}
            </React.Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
