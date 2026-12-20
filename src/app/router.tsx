import { createBrowserRouter, Link } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { lazyPage } from './preload';

// Every page is code-split; the service worker precaches all chunks, so lazy
// loading never breaks offline use. lazyPage also preloads them when idle.
const DashboardPage = lazyPage(() => import('../features/dashboard/DashboardPage'));
const LearnPage = lazyPage(() => import('../features/learning/LearnPage'));
const LessonPage = lazyPage(() => import('../features/learning/LessonPage'));
const ChartPage = lazyPage(() => import('../features/hiragana/ChartPage'));
const PracticePage = lazyPage(() => import('../features/quizzes/PracticePage'));
const PracticeSessionPage = lazyPage(() => import('../features/quizzes/PracticeSessionPage'));
const WritingPage = lazyPage(() => import('../features/writing/WritingPage'));
const ProgressPage = lazyPage(() => import('../features/progress/ProgressPage'));
const AdventurePage = lazyPage(() => import('../features/adventure/AdventurePage'));
const CollectionPage = lazyPage(() => import('../features/collection/CollectionPage'));
const SettingsPage = lazyPage(() => import('../features/settings/SettingsPage'));
const FlashcardsPage = lazyPage(() => import('../features/flashcards/FlashcardsPage'));
const ReadPage = lazyPage(() => import('../features/reading/ReadPage'));
const ConversationPage = lazyPage(() => import('../features/reading/ConversationPage'));
const DailyPage = lazyPage(() => import('../features/daily/DailyPage'));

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
