import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Plus, Search, Download, Upload, Trash2, Edit2,
  Phone, Mail, Tag, ChevronDown, X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { clientsApi, groupsApi } from '../../api';
import { Modal } from '../../components/ui/Modal';
import {
  Spinner, Pagination, Empty, SkeletonRows, Confirm,
} from '../../components/ui';
import { formatDate, formatPhone, getInitials, downloadBlob } from '../../utils';
import type { Client, Group } from '../../types';

// ── Schemas ───────────────────────────────────────────────────────────────────
const clientSchema = z.object({
  firstName: z.string().min(1, 'Prénom requis'),
  lastName: z.string().min(1, 'Nom requis'),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/, 'Format invalide ex: +221771234567'),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  tags: z.string().optional(),
  groupId: z.string().optional(),
});
type ClientForm = z.infer<typeof clientSchema>;

// ── Main Page ─────────────────────────────────────────────────────────────────
export function ClientsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['clients', page, search, groupFilter],
    queryFn: () => clientsApi.getAll({
      page, limit: 15,
      search: search || undefined,
      groupId: groupFilter || undefined,
    }).then(r => r.data),
    placeholderData: prev => prev,
  });

  const { data: groups } = useQuery({
    queryKey: ['groups-list'],
    queryFn: () => groupsApi.getAll({ limit: 100 }).then(r => r.data.data),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => clientsApi.delete(id),
    onSuccess: () => {
      toast.success('Client supprimé');
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['client-stats'] });
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  async function handleExport() {
    const t = toast.loading('Export en cours...');
    try {
      const res = await clientsApi.exportExcel();
      downloadBlob(res.data as Blob, `clients_${new Date().toISOString().split('T')[0]}.xlsx`);
      toast.success('Export réussi', { id: t });
    } catch {
      toast.error('Erreur export', { id: t });
    }
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Clients</h1>
          <p className="text-surface-500 text-sm">
            {data?.meta.total ?? 0} client{(data?.meta.total ?? 0) > 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button className="btn-secondary btn-sm" onClick={() => setShowImport(true)}>
            <Upload size={14} /> Importer Excel
          </button>
          <button className="btn-secondary btn-sm" onClick={handleExport}>
            <Download size={14} /> Exporter
          </button>
          <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>
            <Plus size={14} /> Nouveau client
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" />
          <input
            className="input pl-9"
            placeholder="Rechercher nom, téléphone, email…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600">
              <X size={13} />
            </button>
          )}
        </div>
        <div className="relative">
          <select
            className="input pr-8 appearance-none min-w-[160px]"
            value={groupFilter}
            onChange={e => { setGroupFilter(e.target.value); setPage(1); }}
          >
            <option value="">Tous les groupes</option>
            {groups?.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Téléphone</th>
              <th className="hidden md:table-cell">Groupes</th>
              <th className="hidden lg:table-cell">Tags</th>
              <th className="hidden lg:table-cell">Inscrit le</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows rows={8} cols={6} />
            ) : !data?.data.length ? (
              <tr><td colSpan={6}><Empty message="Aucun client trouvé" action={
                <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>
                  <Plus size={13} /> Ajouter un client
                </button>
              } /></td></tr>
            ) : data.data.map(client => (
              <tr key={client.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold shrink-0">
                      {getInitials(client.firstName, client.lastName)}
                    </div>
                    <div>
                      <p className="font-medium text-surface-900">{client.firstName} {client.lastName}</p>
                      {client.email && (
                        <p className="text-xs text-surface-400 flex items-center gap-1">
                          <Mail size={10} /> {client.email}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <span className="num text-xs flex items-center gap-1.5 text-surface-700">
                    <Phone size={11} className="text-surface-400" />
                    {formatPhone(client.phone)}
                  </span>
                </td>
                <td className="hidden md:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {client.groups.length === 0 ? (
                      <span className="text-xs text-surface-400 italic">Aucun groupe</span>
                    ) : (
                      <>
                        {client.groups.slice(0, 2).map(cg => (
                          <span key={cg.groupId} className="badge bg-surface-100 text-surface-600" style={{ borderLeft: `3px solid ${cg.group?.color || '#3B82F6'}` }}>
                            {cg.group?.name}
                          </span>
                        ))}
                        {client.groups.length > 2 && (
                          <span className="badge bg-surface-100 text-surface-500">+{client.groups.length - 2}</span>
                        )}
                      </>
                    )}
                  </div>
                </td>
                <td className="hidden lg:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {client.tags.slice(0, 3).map(tag => (
                      <span key={tag} className="badge bg-brand-50 text-brand-700">
                        <Tag size={9} />{tag}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="hidden lg:table-cell text-surface-500 text-xs">{formatDate(client.createdAt)}</td>
                <td>
                  <div className="flex items-center justify-end gap-1">
                    <button
                      className="btn-ghost p-1.5 text-surface-500"
                      onClick={() => setEditClient(client)}
                      title="Modifier"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      className="btn-ghost p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50"
                      onClick={() => setDeleteId(client.id)}
                      title="Supprimer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data?.meta && <Pagination meta={data.meta} onPage={setPage} />}

      {/* Modals */}
      <ClientFormModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        groups={groups ?? []}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ['clients'] });
          qc.invalidateQueries({ queryKey: ['client-stats'] });
          setShowAdd(false);
        }}
      />

      {editClient && (
        <ClientFormModal
          open={!!editClient}
          onClose={() => setEditClient(null)}
          groups={groups ?? []}
          client={editClient}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ['clients'] });
            setEditClient(null);
          }}
        />
      )}

      <Confirm
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMut.mutate(deleteId)}
        title="Supprimer le client"
        message="Cette action est irréversible. Le client sera définitivement supprimé."
        confirmLabel="Supprimer"
        loading={deleteMut.isPending}
      />

      <ImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        groups={groups ?? []}
        fileRef={fileRef}
        onSuccess={() => {
          qc.invalidateQueries({ queryKey: ['clients'] });
          qc.invalidateQueries({ queryKey: ['client-stats'] });
          setShowImport(false);
        }}
      />
    </div>
  );
}

// ── Client Form Modal ─────────────────────────────────────────────────────────
function ClientFormModal({
  open, onClose, onSuccess, groups, client,
}: {
  open: boolean; onClose: () => void; onSuccess: () => void;
  groups: Group[]; client?: Client;
}) {
  const isEdit = !!client;
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ClientForm>({
    resolver: zodResolver(clientSchema),
    defaultValues: client ? {
      firstName: client.firstName,
      lastName: client.lastName,
      phone: client.phone,
      email: client.email ?? '',
      tags: client.tags.join(', '),
      groupId: client.groups[0]?.groupId ?? '',
    } : {},
  });

  async function onSubmit(data: ClientForm) {
    try {
      const { groupId, ...rest } = data;
      const payload = {
        ...rest,
        email: data.email || undefined,
        tags: data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        groupIds: data.groupId ? [data.groupId] : [],
      };
      if (isEdit) {
        await clientsApi.update(client.id, payload);
        toast.success('Client modifié');
      } else {
        await clientsApi.create(payload);
        toast.success('Client créé');
      }
      reset();
      onSuccess();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Erreur';
      toast.error(msg);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Modifier le client' : 'Nouveau client'}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button form="client-form" type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Spinner size={14} className="text-white" />}
            {isEdit ? 'Enregistrer' : 'Créer le client'}
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Prénom *</label>
            <input className={errors.firstName ? 'input-error' : 'input'} placeholder="Jean" {...register('firstName')} />
            {errors.firstName && <p className="error-msg">{errors.firstName.message}</p>}
          </div>
          <div>
            <label className="label">Nom *</label>
            <input className={errors.lastName ? 'input-error' : 'input'} placeholder="Dupont" {...register('lastName')} />
            {errors.lastName && <p className="error-msg">{errors.lastName.message}</p>}
          </div>
        </div>
        <div>
          <label className="label">Téléphone *</label>
          <input className={errors.phone ? 'input-error' : 'input'} placeholder="+221771234567" {...register('phone')} />
          {errors.phone && <p className="error-msg">{errors.phone.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className={errors.email ? 'input-error' : 'input'} placeholder="jean@example.com" {...register('email')} />
          {errors.email && <p className="error-msg">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Tags <span className="normal-case font-normal">(séparés par virgule)</span></label>
          <input className="input" placeholder="vip, newsletter, promo" {...register('tags')} />
        </div>
        {groups.length > 0 && (
          <div>
            <label className="label">Groupe (optionnel)</label>
            <select className="input" {...register('groupId')}>
              <option value="">Aucun groupe</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        )}
      </form>
    </Modal>
  );
}

// ── Import Modal ──────────────────────────────────────────────────────────────
function ImportModal({
  open, onClose, onSuccess, groups, fileRef,
}: {
  open: boolean; onClose: () => void; onSuccess: () => void;
  groups: Group[]; fileRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [groupId, setGroupId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number; errors: { row: number; phone: string; error: string }[] } | null>(null);

  async function handleImport() {
    if (!file) return;
    setLoading(true);
    try {
      const res = await clientsApi.importExcel(file, groupId || undefined);
      setResult(res.data.data);
      if (res.data.data.success > 0) {
        toast.success(`${res.data.data.success} clients importés`);
        onSuccess();
      }
    } catch {
      toast.error("Erreur lors de l'import");
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    setFile(null);
    setResult(null);
    setGroupId('');
    onClose();
  }

  return (
    <Modal open={open} onClose={handleClose} title="Importer des clients" size="lg"
      footer={
        !result ? (
          <>
            <button className="btn-secondary" onClick={handleClose}>Annuler</button>
            <button className="btn-primary" onClick={handleImport} disabled={!file || loading}>
              {loading && <Spinner size={14} className="text-white" />}
              Importer
            </button>
          </>
        ) : (
          <button className="btn-primary" onClick={handleClose}>Fermer</button>
        )
      }
    >
      {!result ? (
        <div className="space-y-4">
          {/* Drop zone */}
          <div
            className="border-2 border-dashed border-surface-300 rounded-xl p-8 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={28} className="mx-auto text-surface-400 mb-2" />
            <p className="font-medium text-surface-700">{file ? file.name : 'Cliquez ou glissez un fichier Excel'}</p>
            <p className="text-xs text-surface-400 mt-1">.xlsx uniquement, max 10 Mo</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={e => setFile(e.target.files?.[0] ?? null)}
          />

          {/* Group assignment */}
          {groups.length > 0 && (
            <div>
              <label className="label">Assigner au groupe (optionnel)</label>
              <select className="input" value={groupId} onChange={e => setGroupId(e.target.value)}>
                <option value="">Aucun groupe</option>
                {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
          )}

          {/* Format hint */}
          <div className="bg-surface-50 rounded-xl p-4 text-xs text-surface-600 space-y-1">
            <p className="font-semibold text-surface-800 mb-2">Format attendu des colonnes :</p>
            <p>• <code className="bg-white px-1 rounded">firstName</code> / <code className="bg-white px-1 rounded">Prénom</code> — <strong>obligatoire</strong></p>
            <p>• <code className="bg-white px-1 rounded">phone</code> / <code className="bg-white px-1 rounded">telephone</code> — <strong>obligatoire</strong></p>
            <p>• <code className="bg-white px-1 rounded">lastName</code>, <code className="bg-white px-1 rounded">email</code> — optionnel</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-emerald-50 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-emerald-700 num">{result.success}</p>
              <p className="text-xs text-emerald-600 font-medium mt-1">Importés avec succès</p>
            </div>
            <div className="bg-red-50 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-red-600 num">{result.failed}</p>
              <p className="text-xs text-red-500 font-medium mt-1">Échecs</p>
            </div>
          </div>
          {result.errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              <p className="text-xs font-semibold text-surface-700 mb-2">Erreurs :</p>
              {result.errors.map((e, i) => (
                <div key={i} className="bg-red-50 rounded-lg px-3 py-2 text-xs text-red-700 flex gap-2">
                  <span className="num font-medium shrink-0">Ligne {e.row}</span>
                  <span className="text-surface-500">({e.phone})</span>
                  <span>{e.error}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
