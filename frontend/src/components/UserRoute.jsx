import RequireAuth from './RequireAuth';

export default function UserRoute({ children }) {
  return <RequireAuth>{children}</RequireAuth>;
}