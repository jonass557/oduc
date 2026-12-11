import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Briefcase, Eye, Search, X } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function AdminServices() {
  const toast = useToast();
  const confirm = useConfirm();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [viewingService, setViewingService] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/services');
      setServices(res.data.data.services || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!query.trim()) return services;
    const q = query.trim().toLowerCase();
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.shortDescription || '').toLowerCase().includes(q) ||
        (s.slug || '').toLowerCase().includes(q)
    );
  }, [services, query]);

  const handleDelete = async (service) => {
    try {
      await api.delete(`/services/${service._id}`);
      setServices((prev) => prev.filter((s) => s._id !== service._id));
      if (viewingService?._id === service._id) setViewingService(null);
      toast.success('Service supprimé', service.name);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  const formatServicePrice = (service) =>
    service.isPriceOnRequest
      ? 'Sur devis'
      : service.price > 0
        ? formatPrice(service.price)
        : 'Gratuit';

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Briefcase}
        title="Gestion des Services"
        description="Ajoutez, visualisez, modifiez ou supprimez les prestations et leurs visuels."
        actions={
          <Button asChild>
            <Link to="/admin/services/new">
              <Plus className="h-4 w-4" /> Nouveau service
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un service…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {!loading && !error ? (
          <p className="text-sm text-muted-foreground">
            <span className="font-bold text-foreground">{filtered.length}</span>{' '}
            {filtered.length > 1 ? 'services' : 'service'}
          </p>
        ) : null}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={query ? 'Aucun service trouvé' : 'Aucun service pour le moment'}
          description={
            query
              ? `Aucun service ne correspond à « ${query} ».`
              : 'Créez votre première prestation pour qu’elle apparaisse sur le site.'
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => setQuery('')}>
                Réinitialiser
              </Button>
            ) : (
              <Button asChild>
                <Link to="/admin/services/new">
                  <Plus className="h-4 w-4" /> Créer un service
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service, index) => (
            <Reveal
              key={service._id}
              delay={Math.min(index, 8) * 45}
              className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                {service.image ? (
                  <img
                    src={assetUrl(service.image)}
                    alt={service.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center bg-gradient-to-br from-brand-100 to-accent/30">
                    <Briefcase className="h-10 w-10 text-primary" />
                  </div>
                )}

                <Badge variant="mint" className="absolute left-3 top-3 shadow-sm">
                  {formatServicePrice(service)}
                </Badge>

                <Badge
                  variant={service.isActive ? 'success' : 'secondary'}
                  className="absolute right-3 top-3 shadow-sm"
                >
                  {service.isActive ? 'Actif' : 'Inactif'}
                </Badge>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-extrabold leading-snug">{service.name}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                  {service.shortDescription || service.description}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setViewingService(service)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Voir
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/admin/services/${service._id}/edit`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Modifier
                    </Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="destructive"
                    className="ml-auto h-8 w-8"
                    aria-label="Supprimer"
                    onClick={() =>
                      confirm.request({
                        title: 'Supprimer ce service ?',
                        description: `« ${service.name} » sera définitivement retiré du catalogue.`,
                        confirmLabel: 'Supprimer',
                        onConfirm: () => handleDelete(service),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {viewingService ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setViewingService(null)}
          />
          <div className="animate-scale-in relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card shadow-2xl">
            <button
              type="button"
              onClick={() => setViewingService(null)}
              aria-label="Fermer"
              className="absolute right-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full bg-background/80 text-muted-foreground shadow-sm hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
              {viewingService.image ? (
                <img
                  src={assetUrl(viewingService.image)}
                  alt={viewingService.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full place-items-center">
                  <Briefcase className="h-12 w-12 text-primary" />
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="mint">{formatServicePrice(viewingService)}</Badge>
                <Badge variant={viewingService.isActive ? 'success' : 'secondary'}>
                  {viewingService.isActive ? 'Actif sur le site' : 'Masqué'}
                </Badge>
              </div>
              <h2 className="mt-3 text-2xl font-black">{viewingService.name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">/{viewingService.slug}</p>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {viewingService.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
                <Button asChild variant="outline">
                  <Link to={`/admin/services/${viewingService._id}/edit`}>
                    <Pencil className="h-4 w-4" /> Modifier
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  className="ml-auto"
                  onClick={() =>
                    confirm.request({
                      title: 'Supprimer ce service ?',
                      description: `« ${viewingService.name} » sera définitivement retiré du catalogue.`,
                      confirmLabel: 'Supprimer',
                      onConfirm: () => handleDelete(viewingService),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" /> Supprimer
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
