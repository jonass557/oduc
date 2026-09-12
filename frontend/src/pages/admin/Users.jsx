import { useCallback, useEffect, useState } from 'react';
import { Users, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/utils';

export default function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRole = async (user) => {
    setUpdating(user._id);
    try {
      await api.put(`/auth/users/${user._id}`, { role: user.role === 'admin' ? 'user' : 'admin' });
      toast.success('Rôle mis à jour');
      load();
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdating(null);
    }
  };

  const toggleActive = async (user) => {
    setUpdating(user._id);
    try {
      await api.put(`/auth/users/${user._id}`, { isActive: !user.isActive });
      toast.success(user.isActive ? 'Utilisateur désactivé' : 'Utilisateur activé');
      load();
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">Utilisateurs</h1>
        <p className="text-sm text-muted-foreground">Gérez les comptes clients et administrateurs.</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-destructive">{error}</div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-border bg-muted/40 p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Aucun utilisateur</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Utilisateur</th>
                  <th className="px-4 py-3">Téléphone</th>
                  <th className="px-4 py-3">Rôle</th>
                  <th className="px-4 py-3">Inscrit le</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => (
                  <tr key={user._id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold uppercase text-primary-foreground">
                          {user.firstName?.[0] || '?'}
                        </div>
                        <div>
                          <p className="font-semibold">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{user.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                        {user.role === 'admin' ? 'Admin' : 'Utilisateur'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={user.isActive ? 'success' : 'destructive'}>
                        {user.isActive ? 'Actif' : 'Désactivé'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={updating === user._id}
                          onClick={() => toggleRole(user)}
                        >
                          {user.role === 'admin' ? 'Retirer admin' : 'Rendre admin'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={updating === user._id}
                          className={user.isActive ? 'text-destructive' : 'text-emerald-600'}
                          onClick={() => toggleActive(user)}
                        >
                          {user.isActive ? 'Désactiver' : 'Activer'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}