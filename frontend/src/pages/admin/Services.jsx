import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Briefcase } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import DataPanel from '@/components/admin/DataPanel';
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

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/services');
      setServices(res.data.data.services);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (service) => {
    try {
      await api.delete(`/services/${service._id}`);
      toast.success('Service supprimé', service.name);
      load();
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Briefcase}
        title="Services"
        description="Gérez les prestations présentées sur le site public."
        actions={
          <Button asChild>
            <Link to="/admin/services/new">
              <Plus className="h-4 w-4" /> Nouveau service
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
      ) : services.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Aucun service pour le moment"
          description="Créez votre première prestation pour qu’elle apparaisse sur le site."
          action={
            <Button asChild>
              <Link to="/admin/services/new">
                <Plus className="h-4 w-4" /> Créer un service
              </Link>
            </Button>
          }
        />
      ) : (
        <Reveal>
          <DataPanel>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Service</th>
                    <th className="px-4 py-3 font-semibold">Prix</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {services.map((service) => (
                    <tr
                      key={service._id}
                      className="group transition-colors hover:bg-primary/5"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted ring-1 ring-border transition-transform duration-300 group-hover:scale-105">
                            {service.image ? (
                              <img src={assetUrl(service.image)} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Briefcase className="h-4 w-4 text-primary" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{service.name}</p>
                            <p className="truncate text-xs text-muted-foreground">/{service.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {service.isPriceOnRequest
                          ? 'Sur devis'
                          : service.price > 0
                            ? formatPrice(service.price)
                            : 'Gratuit'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={service.isActive ? 'success' : 'secondary'}>
                          {service.isActive ? 'Actif' : 'Inactif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                          <Button asChild variant="ghost" size="icon" aria-label="Modifier">
                            <Link to={`/admin/services/${service._id}/edit`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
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
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
