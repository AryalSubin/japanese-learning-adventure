import { lazy } from 'react';
import { createBrowserRouter, Link } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';

// Every page is code-split; the service worker precaches all chunks, so lazy
// loading never breaks offline use.
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'));
const LearnPage = lazy(() => import('../features/learning/LearnPage'));
const LessonPage = lazy(() => import('../features/learning/LessonPage'));
const ChartPage = lazy(() => import('../features/hiragana/ChartPage'));
const PracticePage = lazy(() => import('../features/quizzes/PracticePage'));
const PracticeSessionPage = lazy(() => import('../features/quizzes/PracticeSessionPage'));
const WritingPage = lazy(() => import('../features/writing/WritingPage'));
const ProgressPage = lazy(() => import('../features/progress/ProgressPage'));
const AdventurePage = lazy(() => import('../features/adventure/AdventurePage'));
const CollectionPage = lazy(() => import('../features/collection/CollectionPage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));
const FlashcardsPage = lazy(() => import('../features/flashcards/FlashcardsPage'));
const ReadPage = lazy(() => import('../features/reading/ReadPage'));
const ConversationPage = lazy(() => import('../features/reading/ConversationPage'));
const DailyPage = lazy(() => import('../features/daily/DailyPage'));

function NotFound() {
  return (
    <div className="page">
      <div className="empty">
        <strong style={{ color: 'var(--text)' }}>This page doesn't exist.</strong>
        <Link className="btn btn-primary" to="/">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}

export const routes = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'learn', element: <LearnPage /> },
      { path: 'learn/:lessonId', element: <LessonPage /> },
      { path: 'chart', element: <ChartPage /> },
      { path: 'practice', element: <PracticePage /> },
      { path: 'practice/:mode', element: <PracticeSessionPage /> },
      { path: 'writing', element: <WritingPage /> },
      { path: 'writing/:character', element: <WritingPage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: 'adventure', element: <AdventurePage /> },
      { path: 'collection', element: <CollectionPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'flashcards', element: <FlashcardsPage /> },
      { path: 'read', element: <ReadPage /> },
      { path: 'read/:conversationId', element: <ConversationPage /> },
      { path: 'daily', element: <DailyPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];

// Vite's BASE_URL is '/' locally and '/<repo-name>/' on GitHub Pages.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export const createAppRouter = () => createBrowserRouter(routes, { basename });
