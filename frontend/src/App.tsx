import { createBrowserRouter, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { CreateSession } from './pages/admin/CreateSession';
import { RunSession } from './pages/admin/RunSession';

// TODO: move under /:venueSlug once venues exist, e.g. /riverside/admin
const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/admin" replace /> },
  { path: '/admin', element: <CreateSession /> },
  { path: '/admin/session', element: <RunSession /> },
]);

const App = () => {
  return <RouterProvider router={router} />;
};

export { App };
