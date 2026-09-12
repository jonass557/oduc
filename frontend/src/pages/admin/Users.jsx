import { useCallback, useEffect, useMemo, useState } from 'react';
import { Users as UsersIcon, Search, X, ShieldCheck, ShieldOff, UserCheck, UserX, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import DataPanel from '@/components/admin/DataPanel';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';
import { cn, formatDate } from '@/lib/utils';

export default function AdminUsers() {
  const toast = useToast();
  const confirm = useConfirm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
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

  const stats = useMemo(
    () => ({
      total: users.length,
      admins: users.filter((u) => u.role === 'admin').length,
      active: users.filter((u) => u.isActive).length,
    }),
    [users]
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return users;
    const q = query.trim().toLowerCase();
    return users.filter(
      (u) =>
        `${u.firstName ?? ''} ${u.lastName ?? ''}`.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').includes(q)
    );
  }, [users, query]);

  const toggleRole = async (user) => {
    setUpdating(user._id);
    try {
      const nextRole = user.role === 'admin' ? 'user' : 'admin';
      await api.put(`/auth/users/${user._id}`, { role: nextRole });
      toast.success(
        nextRole === 'admin' ? 'Droits administrateur accordés' : 'Droits administrateur retirés',
        `${user.firstName} ${user.lastName}`
      );
      load();
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdating(null);
    }
  };

  const setActive = async (user, isActive) => {
    setUpdating(user._id);
    try {
      await api.put(`/auth/users/${user._id}`, { isActive });
      toast.success(isActive ? 'Utilisateur activé' : 'Utilisateur désactivé', `${user.firstName} ${user.lastName}`);
      load();
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdating(null);
    }
  };

  const summary = [
    { label: 'Comptes', value: stats.total, icon: UsersIcon },
    { label: 'Administrateurs', value: stats.admins, icon: ShieldCheck },
    { label: 'Comptes actifs', value: stats.active, icon: UserCheck },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={UsersIcon}
        title="Utilisateurs"
        description="Gérez les comptes clients et les accès administrateur."
      />

      {!loading && !error && users.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {summary.map((item, index) => (
            <Reveal
              key={item.label}
              delay={index * 70}
              className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-soft"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
                <item.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-2xl font-black leading-none">{item.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      ) : null}

      <div className="relative w-full max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Rechercher un utilisateur…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-10"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Effacer la recherche"
            className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={query ? 'Aucun résultat' : 'Aucun utilisateur'}
          description={
            query ? `Aucun compte ne correspond à « ${query} ».` : 'Les comptes créés apparaîtront ici.'
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => setQuery('')}>
                Réinitialiser la recherche
              </Button>
            ) : null
          }
        />
      ) : (
        <Reveal>
          <DataPanel>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Utilisateur</th>
                    <th className="px-4 py-3 font-semibold">Téléphone</th>
                    <th className="px-4 py-3 font-semibold">Rôle</th>
                    <th className="px-4 py-3 font-semibold">Inscrit le</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((user) => {
                    const busy = updating === user._id;
                    const isAdmin = user.role === 'admin';

                    return (
                      <tr
                        key={user._id}
                        className={cn(
                          'group transition-colors hover:bg-primary/5',
                          busy && 'opacity-60'
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold uppercase text-white shadow-brand transition-transform duration-300 group-hover:scale-105">
                              {user.firstName?.[0] || '?'}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {user.firstName} {user.lastName}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{user.phone || '—'}</td>
                        <td className="px-4 py-3">
                          <Badge variant={isAdmin ? 'default' : 'secondary'}>
                            {isAdmin ? (
                              <>
                                <ShieldCheck className="h-3 w-3" /> Admin
                              </>
                            ) : (
                              'Utilisateur'
                            )}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {formatDate(user.createdAt)}
                        </td>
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
                              disabled={busy}
                              onClick={() =>
                                confirm.request({
                                  title: isAdmin
                                    ? 'Retirer les droits administrateur ?'
                                    : 'Accorder les droits administrateur ?',
                                  description: isAdmin
                                    ? `${user.firstName} ${user.lastName} n’aura plus accès à l’espace d’administration.`
                                    : `${user.firstName} ${user.lastName} pourra gérer l’ensemble du contenu et des commandes.`,
                                  confirmLabel: isAdmin ? 'Retirer' : 'Accorder',
                                  destructive: isAdmin,
                                  onConfirm: () => toggleRole(user),
                                })
                              }
                            >
                              {busy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : isAdmin ? (
                                <ShieldOff className="h-3.5 w-3.5" />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5" />
                              )}
                              {isAdmin ? 'Retirer admin' : 'Rendre admin'}
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy}
                              className={cn(
                                user.isActive
                                  ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
                                  : 'text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700'
                              )}
                              onClick={() =>
                                user.isActive
                                  ? confirm.request({
                                      title: 'Désactiver ce compte ?',
                                      description: `${user.firstName} ${user.lastName} ne pourra plus se connecter tant que le compte reste désactivé.`,
                                      confirmLabel: 'Désactiver',
                                      onConfirm: () => setActive(user, false),
                                    })
                                  : setActive(user, true)
                              }
                            >
                              {user.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" /> Désactiver
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" /> Activer
                                </>
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </DataPanel>
        </Reveal>
      )}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
