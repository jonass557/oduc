import RequireAuth from './RequireAuth';

export default function AdminRoute({ children }) {
  return <RequireAuth adminOnly>{children}</RequireAuth>;
}