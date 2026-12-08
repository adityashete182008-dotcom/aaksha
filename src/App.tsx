import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AmbientBackdrop } from './components/background/AmbientBackdrop';
import { AIChatbotWidget } from './components/chat/AIChatbotWidget';
import { Navbar } from './components/layout/Navbar';
import { loadPhotographerProfile, savePhotographerProfile } from './data/coachingData';
import { PHOTO_SUGGESTIONS } from './data/photoSuggestions';
import { loadSessions, resetSessions, saveSession } from './data/sampleSessions';
import { LandingPage } from './pages/LandingPage';
import type { PhotoSession, PhotographerProfile, ShotGuidancePlan } from './types/photography';

const StudioPage = lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const SignInPage = lazy(() =>
  import('./pages/SignInPage').then((m) => ({ default: m.SignInPage }))
);
const AnalysisLabPage = lazy(() =>
  import('./pages/AnalysisLabPage').then((m) => ({ default: m.AnalysisLabPage }))
);
const ColorEditorPage = lazy(() =>
  import('./pages/ColorEditorPage').then((m) => ({ default: m.ColorEditorPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4">
      <div className="inline-flex items-center gap-3 rounded-full glass-panel px-5 py-2.5 text-xs font-medium text-white/75">
        <span className="h-2 w-2 animate-ping rounded-full bg-[#FF72A8]" />
        <span>Loading AAKSHA Studio module...</span>
      </div>
    </div>
  );
}
import {
  clearAuthUser,
  loadAuthUser,
  saveAuthUser,
  type AuthUser,
} from './utils/authSession';

function AnimatedRoutes({
  sessions,
  selectedSessionId,
  profile,
  activeSuggestionId,
  activeGuidance,
  currentUser,
  onSignIn,
  onSignOut,
  onSelectSuggestion,
  onApplyGuidance,
  onUpdateProfile,
  onSelectSession,
  onSessionCreated,
  onResetSamples,
}: {
  sessions: PhotoSession[];
  selectedSessionId: string;
  profile: PhotographerProfile;
  activeSuggestionId: string;
  activeGuidance: ShotGuidancePlan | null;
  currentUser: AuthUser | null;
  onSignIn: (user: AuthUser, rememberMe?: boolean) => void;
  onSignOut: () => void;
  onSelectSuggestion: (id: string) => void;
  onApplyGuidance: (plan: ShotGuidancePlan | null) => void;
  onUpdateProfile: (profile: PhotographerProfile) => void;
  onSelectSession: (id: string) => void;
  onSessionCreated: (session: PhotoSession) => void;
  onResetSamples: () => void;
}) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes location={location}>
          <Route
            path="/"
            element={
              <LandingPage
                sessions={sessions}
                onSelectSession={onSelectSession}
              />
            }
          />
          <Route
            path="/studio"
            element={
              <StudioPage
                sessions={sessions}
                profile={profile}
                activeSuggestionId={activeSuggestionId}
                activeGuidance={activeGuidance}
                onSelectSuggestion={onSelectSuggestion}
                onApplyGuidance={onApplyGuidance}
                onUpdateProfile={onUpdateProfile}
                onSessionCreated={(s) => {
                  onSessionCreated(s);
                  onSelectSession(s.id);
                }}
              />
            }
          />
          <Route
            path="/dashboard"
            element={
              <DashboardPage
                sessions={sessions}
                profile={profile}
                activeSuggestionId={activeSuggestionId}
                activeGuidance={activeGuidance}
                currentUser={currentUser}
                onSelectSuggestion={onSelectSuggestion}
                onApplyGuidance={onApplyGuidance}
                onUpdateProfile={onUpdateProfile}
                onSelectSession={onSelectSession}
                onResetSamples={onResetSamples}
              />
            }
          />
          <Route
            path="/signin"
            element={
              <SignInPage
                currentUser={currentUser}
                onSignIn={onSignIn}
                onSignOut={onSignOut}
              />
            }
          />
          <Route
            path="/analysis"
            element={
              <AnalysisLabPage
                sessions={sessions}
                selectedSessionId={selectedSessionId}
                profile={profile}
                onSelectSession={onSelectSession}
                onSessionCreated={onSessionCreated}
              />
            }
          />
          <Route
            path="/editor"
            element={
              <ColorEditorPage
                sessions={sessions}
                selectedSessionId={selectedSessionId}
                profile={profile}
                onSelectSession={onSelectSession}
                onSessionCreated={onSessionCreated}
              />
            }
          />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </motion.main>
    </AnimatePresence>
  );
}

export default function App() {
  const [sessions, setSessions] = useState<PhotoSession[]>(() => loadSessions());
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    () => loadSessions()[0]?.id ?? ''
  );
  const [profile, setProfile] = useState<PhotographerProfile>(() => loadPhotographerProfile());
  const [activeSuggestionId, setActiveSuggestionId] = useState<string>(
    PHOTO_SUGGESTIONS[0]?.id ?? ''
  );
  const [activeGuidance, setActiveGuidance] = useState<ShotGuidancePlan | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => loadAuthUser());

  const handleSignIn = (user: AuthUser, rememberMe = true) => {
    saveAuthUser(user, rememberMe);
    setCurrentUser(user);
  };

  const handleSignOut = () => {
    clearAuthUser();
    setCurrentUser(null);
  };

  const handleUpdateProfile = (next: PhotographerProfile) => {
    setProfile(next);
    savePhotographerProfile(next);
  };

  const handleSessionCreated = (session: PhotoSession) => {
    const updated = saveSession(session);
    setSessions(updated);
    setSelectedSessionId(session.id);
  };

  const handleResetSamples = () => {
    const fresh = resetSessions();
    setSessions(fresh);
    setSelectedSessionId(fresh[0]?.id ?? '');
  };

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <div className="relative min-h-screen text-white">
          <AmbientBackdrop />
          <Navbar currentUser={currentUser} onSignOut={handleSignOut} />

          <AnimatedRoutes
            sessions={sessions}
            selectedSessionId={selectedSessionId}
            profile={profile}
            activeSuggestionId={activeSuggestionId}
            activeGuidance={activeGuidance}
            currentUser={currentUser}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSelectSuggestion={setActiveSuggestionId}
            onApplyGuidance={setActiveGuidance}
            onUpdateProfile={handleUpdateProfile}
            onSelectSession={setSelectedSessionId}
            onSessionCreated={handleSessionCreated}
            onResetSamples={handleResetSamples}
          />

          <footer className="border-t border-white/[0.06] bg-[#09090F]/70 py-6 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-white/45 sm:px-6 lg:px-8">
              <div>
                <span className="font-display font-semibold tracking-wider text-white/75">
                  AAKSHA
                </span>{' '}
                · Personal AI Photography Coach
              </div>
              <div>Real-Time WebRTC Optics · Pose Guidance · Personalized AI Coaching</div>
            </div>
          </footer>

          <AIChatbotWidget
            profile={profile}
            latestSession={
              sessions.find((s) => s.id === selectedSessionId) ?? sessions[0] ?? null
            }
          />
        </div>
      </BrowserRouter>
    </MotionConfig>
  );
}
