import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Send, Users, UserCheck, Hash, Calendar, Zap, Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { smsApi, clientsApi, groupsApi } from '../../api';
import { Spinner, Badge } from '../../components/ui';
import { cn, formatPhone } from '../../utils';

type TargetMode = 'all' | 'group' | 'clients';

const smsSchema = z.object({
  message: z.string().min(1, 'Message requis').max(1600, 'Max 1600 caractères'),
  campaignName: z.string().optional(),
  scheduledAt: z.string().optional(),
});
type SmsForm = z.infer<typeof smsSchema>;

export function SmsPage() {
  const qc = useQueryClient();
  const [targetMode, setTargetMode] = useState<TargetMode>('all');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedClientIds, setSelectedClientIds] = useState<Set<string>>(new Set());
  const [clientSearch, setClientSearch] = useState('');
  const [sent, setSent] = useState<{ campaignId: string; dispatched: boolean } | null>(null);

  const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm<SmsForm>({
    resolver: zodResolver(smsSchema),
  });

  const message = watch('message') ?? '';
  const charCount = message.length;
  const smsCount = Math.ceil(charCount / 160) || 1;

  // Data
  const { data: groups } = useQuery({
    queryKey: ['groups-list'],
    queryFn: () => groupsApi.getAll({ limit: 100 }).then(r => r.data.data),
  });

  const { data: clientsData } = useQuery({
    queryKey: ['clients-picker', clientSearch],
    queryFn: () => clientsApi.getAll({ limit: 20, isActive: true, search: clientSearch || undefined }).then(r => r.data),
    enabled: targetMode === 'clients',
  });

  const { data: stats } = useQuery({
    queryKey: ['client-stats'],
    queryFn: () => clientsApi.getStats().then(r => r.data.data),
  });

  // Estimate recipient count
  const recipientCount = targetMode === 'all'
    ? stats?.active ?? 0
    : targetMode === 'group'
    ? groups?.find(g => g.id === selectedGroupId)?._count?.clients ?? 0
    : selectedClientIds.size;

  const createMut = useMutation({
    mutationFn: (data: SmsForm) => smsApi.createCampaign({
      message: data.message,
      campaignName: data.campaignName || undefined,
      scheduledAt: data.scheduledAt || undefined,
      sendToAll: targetMode === 'all' ? true : undefined,
      groupId: targetMode === 'group' ? selectedGroupId : undefined,
      clientIds: targetMode === 'clients' ? Array.from(selectedClientIds) : undefined,
    }),
    onSuccess: (res) => {
      const { campaign, dispatched } = res.data.data;
      setSent({ campaignId: campaign.id, dispatched });
      toast.success(dispatched ? 'Campagne lancée !' : 'Campagne planifiée !');
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      qc.invalidateQueries({ queryKey: ['sms-stats'] });
      reset();
      setSelectedClientIds(new Set());
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Erreur';
      toast.error(msg);
    },
  });

  function toggleClient(id: string) {
    setSelectedClientIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (sent) {
    return (
      <div className="max-w-lg mx-auto text-center py-20 animate-slide-up">
        <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5">
          <Send size={32} className="text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold text-surface-900 mb-2">
          {sent.dispatched ? 'Campagne lancée !' : 'Campagne planifiée !'}
        </h2>
        <p className="text-surface-500 mb-8">
          {sent.dispatched
            ? "Vos SMS sont en cours d'envoi. Suivez l'avancement dans Campagnes."
            : "Votre campagne a été planifiée et sera envoyée à la date prévue."}
        </p>
        <div className="flex justify-center gap-3">
          <button className="btn-secondary" onClick={() => setSent(null)}>
            Envoyer un autre
          </button>
          <a href="/campaigns" className="btn-primary">
            Voir les campagnes
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Envoyer un SMS</h1>
        <p className="text-surface-500 text-sm">Composez et envoyez votre campagne</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left — Form */}
        <form
          onSubmit={handleSubmit(d => createMut.mutate(d))}
          className="lg:col-span-3 space-y-5"
        >
          {/* Campaign name */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-surface-900 text-sm flex items-center gap-2">
              <Info size={15} className="text-brand-500" /> Informations
            </h2>
            <div>
              <label className="label">Nom de la campagne (optionnel)</label>
              <input
                className="input"
                placeholder="Promo Noël, Rappel RDV…"
                {...register('campaignName')}
              />
            </div>
            <div>
              <label className="label">Planifier (optionnel)</label>
              <input
                type="datetime-local"
                className="input"
                {...register('scheduledAt')}
              />
              <p className="text-xs text-surface-400 mt-1">Laissez vide pour envoyer immédiatement</p>
            </div>
          </div>

          {/* Target */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-surface-900 text-sm flex items-center gap-2">
              <Users size={15} className="text-brand-500" /> Destinataires
            </h2>

            <div className="grid grid-cols-3 gap-2">
              {([
                { mode: 'all',     icon: Users,      label: 'Tous les clients', count: stats?.active ?? 0 },
                { mode: 'group',   icon: UserCheck,  label: 'Par groupe',        count: groups?.length ?? 0 },
                { mode: 'clients', icon: Hash,       label: 'Sélection',         count: null },
              ] as const).map(({ mode, icon: Icon, label, count }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTargetMode(mode)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center',
                    targetMode === mode
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-surface-200 hover:border-surface-300'
                  )}
                >
                  <Icon size={18} className={targetMode === mode ? 'text-brand-600' : 'text-surface-400'} />
                  <span className={cn('text-xs font-medium', targetMode === mode ? 'text-brand-700' : 'text-surface-600')}>{label}</span>
                  {count !== null && (
                    <span className="num text-xs text-surface-400">{count}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Group picker */}
            {targetMode === 'group' && (
              <div>
                <label className="label">Choisir un groupe</label>
                <div className="grid grid-cols-2 gap-2">
                  {groups?.map(g => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGroupId(g.id)}
                      className={cn(
                        'flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-left transition-all',
                        selectedGroupId === g.id ? 'border-brand-500 bg-brand-50' : 'border-surface-200 hover:border-surface-300'
                      )}
                    >
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ background: g.color }} />
                      <span className="text-xs font-medium text-surface-800 flex-1 truncate">{g.name}</span>
                      <span className="text-xs text-surface-400 num">{g._count?.clients ?? 0}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Client picker */}
            {targetMode === 'clients' && (
              <div className="space-y-2">
                <input
                  className="input"
                  placeholder="Rechercher un client…"
                  value={clientSearch}
                  onChange={e => setClientSearch(e.target.value)}
                />
                <div className="max-h-48 overflow-y-auto space-y-1 border border-surface-200 rounded-xl p-2">
                  {clientsData?.data.map(c => (
                    <label
                      key={c.id}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors',
                        selectedClientIds.has(c.id) ? 'bg-brand-50' : 'hover:bg-surface-50'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={selectedClientIds.has(c.id)}
                        onChange={() => toggleClient(c.id)}
                        className="accent-brand-600"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-surface-900">{c.firstName} {c.lastName}</p>
                        <p className="text-xs text-surface-400 num">{formatPhone(c.phone)}</p>
                      </div>
                    </label>
                  ))}
                </div>
                {selectedClientIds.size > 0 && (
                  <p className="text-xs text-brand-600 font-medium">
                    {selectedClientIds.size} client{selectedClientIds.size > 1 ? 's' : ''} sélectionné{selectedClientIds.size > 1 ? 's' : ''}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Message */}
          <div className="card space-y-3">
            <h2 className="font-semibold text-surface-900 text-sm flex items-center gap-2">
              <Zap size={15} className="text-brand-500" /> Message
            </h2>
            <div>
              <textarea
                className={cn('input resize-none', errors.message && 'input-error')}
                rows={5}
                placeholder="Rédigez votre message SMS ici…"
                {...register('message')}
              />
              <div className="flex justify-between mt-1.5">
                {errors.message ? (
                  <p className="error-msg">{errors.message.message}</p>
                ) : <span />}
                <span className={cn('text-xs num', charCount > 1440 ? 'text-red-500' : 'text-surface-400')}>
                  {charCount}/1600 · {smsCount} SMS
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary w-full py-3 justify-center text-base"
            disabled={isSubmitting || createMut.isPending}
          >
            {(isSubmitting || createMut.isPending) ? <Spinner size={18} className="text-white" /> : <Send size={18} />}
            {watch('scheduledAt') ? 'Planifier la campagne' : `Envoyer à ${recipientCount} client${recipientCount > 1 ? 's' : ''}`}
          </button>
        </form>

        {/* Right — Preview */}
        <div className="lg:col-span-2 space-y-4">
          {/* Phone preview */}
          <div className="card">
            <h2 className="font-semibold text-surface-900 text-sm mb-4">Aperçu du SMS</h2>
            <div className="bg-surface-900 rounded-2xl p-4 max-w-[220px] mx-auto">
              <div className="bg-surface-800 rounded-xl p-3 mb-3">
                <p className="text-[10px] text-surface-400 mb-1.5">SMS Bulk</p>
                <div className="bg-white rounded-xl rounded-tl-none px-3 py-2">
                  <p className="text-xs text-surface-900 leading-relaxed">
                    {message || 'Votre message apparaîtra ici…'}
                  </p>
                </div>
              </div>
              <div className="flex justify-between text-[9px] text-surface-500">
                <span>{charCount} car.</span>
                <span>{smsCount} SMS</span>
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="card space-y-3">
            <h2 className="font-semibold text-surface-900 text-sm">Récapitulatif</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-surface-500">Destinataires</span>
                <span className="font-semibold num">{recipientCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-500">SMS / message</span>
                <span className="font-semibold num">{smsCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-500">Total SMS</span>
                <span className="font-semibold num text-brand-600">{recipientCount * smsCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-500">Cible</span>
                <Badge className="bg-brand-50 text-brand-700">
                  {targetMode === 'all' ? 'Tous' : targetMode === 'group' ? 'Groupe' : 'Sélection'}
                </Badge>
              </div>
              {watch('scheduledAt') && (
                <div className="flex justify-between items-center">
                  <span className="text-surface-500">Planifié</span>
                  <span className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                    <Calendar size={11} />
                    {new Date(watch('scheduledAt')!).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
