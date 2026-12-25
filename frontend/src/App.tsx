import { createBrowserRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { CreateSession } from './pages/admin/CreateSession';
import { RequireSignIn } from './pages/admin/RequireSignIn';
import { RunSession } from './pages/admin/RunSession';
import { PlayerDashboard } from './pages/player/PlayerDashboard';
import { LiveScreen } from './pages/screens/LiveScreen';
import { QrScreen } from './pages/screens/QrScreen';

// TODO: move under /:venueSlug once venues exist, e.g. /riverside/admin and /riverside
const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/admin" replace /> },
  {
    element: <RequireSignIn />,
    children: [
      { path: '/admin', element: <CreateSession /> },
      { path: '/admin/session', element: <RunSession /> },
    ],
  },
  { path: '/play', element: <PlayerDashboard /> },
  { path: '/screen/qr', element: <QrScreen /> },
  { path: '/screen/live', element: <LiveScreen /> },
]);

const App = () => {
  return <RouterProvider router={router} />;
};

export { App };
