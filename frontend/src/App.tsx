import { createBrowserRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { CreateSession } from './pages/admin/CreateSession';
import { RequireSignIn } from './pages/admin/RequireSignIn';
import { RunSession } from './pages/admin/RunSession';
import { PlayerDashboard } from './pages/player/PlayerDashboard';
import { RequireVenue } from './pages/RequireVenue';
import { LiveScreen } from './pages/screens/LiveScreen';
import { QrScreen } from './pages/screens/QrScreen';

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/riverside/admin" replace /> },
  {
    element: <RequireVenue />,
    children: [
      {
        element: <RequireSignIn />,
        children: [
          { path: '/:venueSlug/admin', element: <CreateSession /> },
          { path: '/:venueSlug/admin/session', element: <RunSession /> },
        ],
      },
      { path: '/:venueSlug', element: <PlayerDashboard /> },
      { path: '/:venueSlug/screen/qr', element: <QrScreen /> },
      { path: '/:venueSlug/screen/live', element: <LiveScreen /> },
    ],
  },
]);

const App = () => {
  return <RouterProvider router={router} />;
};

export { App };
