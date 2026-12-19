import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import ScenarioPage from './pages/ScenarioPage.jsx';
import ComparePage from './pages/ComparePage.jsx';
import HowWeDecidePage from './pages/HowWeDecidePage.jsx';

function NotFoundPage() {
  return (
    <div className="panel p-12 text-center space-y-3 max-w-md mx-auto my-8">
      <div className="font-mono text-xs text-ink-muted">404</div>
      <h1 className="text-base font-semibold text-ink">Page not found</h1>
      <p className="text-xs text-ink-secondary">
        The requested route does not exist in CloudWise.
      </p>
      <Link to="/" className="btn-primary text-xs">
        Return to Advisor
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/scenario/:id" element={<ScenarioPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/how-we-decide" element={<HowWeDecidePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
