import { useEffect, useRef, type ReactNode } from 'react';
import {
  HashRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Layout } from './components/Layout';
import { AblationPage } from './pages/AblationPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/TestPage';
import { TodayQueuePage } from './pages/TodayQueuePage';
import { WorkflowPage } from './pages/WorkflowPage';

const PAGE_TITLES: Record<string, string> = {
  '/': "Today's Queue — Recall Queue",
  '/test': 'The Test — Recall Queue',
  '/ablation': 'The Ablation — Recall Queue',
  '/workflow': 'Workflow & Limits — Recall Queue',
};

function ScrollAndTitle({ children }: { children: ReactNode }) {
  const location = useLocation();
  const firstRender = useRef(true);

  useEffect(() => {
    document.title = PAGE_TITLES[location.pathname] ?? 'Page not found — Recall Queue';
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [location.pathname]);

  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Layout>
      <ScrollAndTitle>
        <Routes>
          <Route path="/" element={<TodayQueuePage />} />
          <Route path="/test" element={<TestPage />} />
          <Route path="/ablation" element={<AblationPage />} />
          <Route path="/workflow" element={<WorkflowPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ScrollAndTitle>
    </Layout>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
