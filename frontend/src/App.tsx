import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, Suspense, lazy } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WeatherBackground from './components/WeatherBackground';
import BackToTop from './components/BackToTop';
import CopilotLauncher from './components/copilot/CopilotLauncher';
import ErrorBoundary from './components/ErrorBoundary';
import { WeatherProvider } from './contexts/WeatherContext';
import { AdminProvider } from './contexts/AdminContext';
import { HolidayProvider, useHoliday } from './holiday/season';
import Snowfall from './holiday/Snowfall';
import './holiday/holiday.css';
import './holiday/newYear.css';

// Lazy-load pages for better initial load performance
const Home = lazy(() => import('./pages/Home'));
const Training = lazy(() => import('./pages/Training'));
const PPL = lazy(() => import('./pages/training/PPL'));
const InstrumentRating = lazy(() => import('./pages/training/InstrumentRating'));
const Commercial = lazy(() => import('./pages/training/Commercial'));
const MultiEngine = lazy(() => import('./pages/training/MultiEngine'));
const DiscoveryFlight = lazy(() => import('./pages/training/DiscoveryFlight'));
const SimulatorPage = lazy(() => import('./pages/training/Simulator'));
const Fleet = lazy(() => import('./pages/Fleet'));
const Maintenance = lazy(() => import('./pages/Maintenance'));
const SOP = lazy(() => import('./pages/SOP'));
// Book page removed — experiences link directly to FlightCircle
const About = lazy(() => import('./pages/About'));
const FAQ = lazy(() => import('./pages/FAQ'));
const Contact = lazy(() => import('./pages/Contact'));
const Experiences = lazy(() => import('./pages/Experiences'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const WeightBalance = lazy(() => import('./pages/WeightBalance'));
const DGame = lazy(() => import('./pages/DGame'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CopilotPage = lazy(() => import('./pages/Copilot'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full border-2 border-aviation-blue/30 border-t-gold animate-spin mx-auto mb-4" />
        <p className="text-slate-500 text-sm">Loading...</p>
      </div>
    </div>
  );
}

/** The public pages. During the holiday season they wear the holiday look (see holiday/season.tsx). */
function PublicSite() {
  const { active, snow, newYear } = useHoliday();
  return (
    <div className={'relative min-h-screen flex flex-col' + (newYear ? ' ny-site' : active ? ' holiday-site' : '')}>
      {newYear ? <div className="ny-sky" aria-hidden="true" /> : <WeatherBackground />}
      <ScrollToTop />
      <Navbar />
      <main id="main-content" className="relative z-10 flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/training" element={<Training />} />
          <Route path="/training/ppl" element={<PPL />} />
          <Route path="/training/instrument" element={<InstrumentRating />} />
          <Route path="/training/commercial" element={<Commercial />} />
          <Route path="/training/multi-engine" element={<MultiEngine />} />
          <Route path="/training/discovery" element={<DiscoveryFlight />} />
          <Route path="/training/simulator" element={<SimulatorPage />} />
          <Route path="/fleet" element={<Fleet />} />
          <Route path="/maintenance" element={<Maintenance />} />
          <Route path="/sop" element={<SOP />} />
          <Route path="/experiences" element={<Experiences />} />
          {/* /book removed — experiences link directly to FlightCircle */}
          <Route path="/about" element={<About />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/copilot" element={<CopilotPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <BackToTop />
      <CopilotLauncher />
      {snow && <Snowfall />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
    <WeatherProvider>
    <AdminProvider>
    <HolidayProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Admin Routes - separate from main app */}
          <Route path="/admin/*" element={<AdminPage />} />
          
          {/* Weight & Balance Calculator - standalone */}
          <Route path="/wb" element={<WeightBalance />} />
          <Route path="/weight-balance" element={<WeightBalance />} />

          {/* Darcy Aviation training game - immersive standalone experience */}
          <Route path="/thegame" element={<DGame />} />
          <Route path="/d-game" element={<DGame />} />
          <Route path="/dgame" element={<DGame />} />
          
          {/* Main App Routes */}
          <Route path="/*" element={<PublicSite />} />
        </Routes>
      </Suspense>
    </HolidayProvider>
    </AdminProvider>
    </WeatherProvider>
    </ErrorBoundary>
  );
}
