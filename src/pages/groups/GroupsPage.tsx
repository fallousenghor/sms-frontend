import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit2, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { groupsApi } from '../../api';
import { Modal } from '../../components/ui/Modal';
import { Spinner, Empty, Confirm, Pagination } from '../../components/ui';
import { GROUP_COLORS, formatDate } from '../../utils';
import type { Group } from '../../types';

const groupSchema = z.object({
  name: z.string().min(1, 'Nom requis'),
  description: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Couleur invalide'),
});
type GroupForm = z.infer<typeof groupSchema>;

export function GroupsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [editGroup, setEditGroup] = useState<Group | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['groups', page],
    queryFn: () => groupsApi.getAll({ page, limit: 12 }).then(r => r.data),
    placeholderData: prev => prev,
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => groupsApi.delete(id),
    onSuccess: () => {
      toast.success('Groupe supprimé');
      qc.invalidateQueries({ queryKey: ['groups'] });
      qc.invalidateQueries({ queryKey: ['client-stats'] });
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  function invalidate() {
    qc.invalidateQueries({ queryKey: ['groups'] });
    qc.invalidateQueries({ queryKey: ['groups-list'] });
    qc.invalidateQueries({ queryKey: ['client-stats'] });
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Groupes</h1>
          <p className="text-surface-500 text-sm">{data?.meta.total ?? 0} groupe{(data?.meta.total ?? 0) > 1 ? 's' : ''}</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>
          <Plus size={15} /> Nouveau groupe
        </button>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card">
              <div className="skeleton h-5 w-2/3 mb-3" />
              <div className="skeleton h-3 w-full mb-2" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : !data?.data.length ? (
        <Empty
          message="Aucun groupe créé"
          action={
            <button className="btn-primary btn-sm" onClick={() => setShowAdd(true)}>
              <Plus size={13} /> Créer un groupe
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map(group => (
            <GroupCard
              key={group.id}
              group={group}
              onEdit={() => setEditGroup(group)}
              onDelete={() => setDeleteId(group.id)}
            />
          ))}
        </div>
      )}

      {data?.meta && <Pagination meta={data.meta} onPage={setPage} />}

      {/* Modals */}
      <GroupFormModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onSuccess={() => { invalidate(); setShowAdd(false); }}
      />

      {editGroup && (
        <GroupFormModal
          open={!!editGroup}
          onClose={() => setEditGroup(null)}
          group={editGroup}
          onSuccess={() => { invalidate(); setEditGroup(null); }}
        />
      )}

      <Confirm
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMut.mutate(deleteId)}
        title="Supprimer le groupe"
        message="Les clients du groupe ne seront pas supprimés. Seul le groupe sera retiré."
        confirmLabel="Supprimer"
        loading={deleteMut.isPending}
      />
    </div>
  );
}

// ── Group Card ────────────────────────────────────────────────────────────────
function GroupCard({
  group, onEdit, onDelete,
}: { group: Group; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="card-hover group relative overflow-hidden">
      {/* Color bar */}
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl" style={{ background: group.color }} />

      <div className="pl-3">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold"
              style={{ background: group.color }}
            >
              {group.name[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-surface-900 text-sm">{group.name}</p>
              <p className="text-xs text-surface-400">{formatDate(group.createdAt)}</p>
            </div>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button className="btn-ghost p-1.5 text-surface-500" onClick={onEdit}>
              <Edit2 size={13} />
            </button>
            <button className="btn-ghost p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50" onClick={onDelete}>
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {group.description && (
          <p className="text-xs text-surface-500 mb-3 line-clamp-2">{group.description}</p>
        )}

        <div className="flex items-center gap-1.5 mt-2">
          <Users size={13} className="text-surface-400" />
          <span className="text-xs font-semibold text-surface-700 num">
            {group._count?.clients ?? 0}
          </span>
          <span className="text-xs text-surface-400">
            client{(group._count?.clients ?? 0) > 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Group Form Modal ──────────────────────────────────────────────────────────
function GroupFormModal({
  open, onClose, onSuccess, group,
}: { open: boolean; onClose: () => void; onSuccess: () => void; group?: Group }) {
  const isEdit = !!group;
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: group?.name ?? '',
      description: group?.description ?? '',
      color: group?.color ?? GROUP_COLORS[0],
    },
  });

  const selectedColor = watch('color');

  async function onSubmit(data: GroupForm) {
    try {
      if (isEdit) {
        await groupsApi.update(group.id, data);
        toast.success('Groupe modifié');
      } else {
        await groupsApi.create(data);
        toast.success('Groupe créé');
      }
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
      title={isEdit ? 'Modifier le groupe' : 'Nouveau groupe'}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button form="group-form" type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting && <Spinner size={14} className="text-white" />}
            {isEdit ? 'Enregistrer' : 'Créer'}
          </button>
        </>
      }
    >
      <form id="group-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Nom du groupe *</label>
          <input className={errors.name ? 'input-error' : 'input'} placeholder="Ex: VIP, Newsletter…" {...register('name')} />
          {errors.name && <p className="error-msg">{errors.name.message}</p>}
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="Description optionnelle…"
            {...register('description')}
          />
        </div>

        <div>
          <label className="label">Couleur</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {GROUP_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setValue('color', c)}
                className="w-7 h-7 rounded-lg transition-all border-2"
                style={{
                  background: c,
                  borderColor: selectedColor === c ? '#0276c1' : 'transparent',
                  transform: selectedColor === c ? 'scale(1.1)' : 'scale(1)',
                }}
              />
            ))}
          </div>
          {/* Custom color input */}
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={selectedColor}
              onChange={e => setValue('color', e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border border-surface-200"
            />
            <input
              className="input flex-1"
              placeholder="#3B82F6"
              {...register('color')}
            />
          </div>
          {errors.color && <p className="error-msg">{errors.color.message}</p>}
        </div>

        {/* Preview */}
        <div className="bg-surface-50 rounded-xl p-3 flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold"
            style={{ background: selectedColor }}
          >
            {watch('name')?.[0]?.toUpperCase() || 'G'}
          </div>
          <div>
            <p className="text-sm font-semibold text-surface-900">{watch('name') || 'Nom du groupe'}</p>
            <p className="text-xs text-surface-400">{watch('description') || 'Description…'}</p>
          </div>
        </div>
      </form>
    </Modal>
  );
}
