import { useQuery } from '@tanstack/react-query';
import { Users, Send, CheckCircle, TrendingUp, Clock, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { clientsApi, smsApi } from '../../api';
import { StatCard, Spinner, Empty } from '../../components/ui';
import { campaignStatusConfig, formatDateTime, getDeliveryRate } from '../../utils';
import { Badge } from '../../components/ui';
import type { CampaignStatus } from '../../types';

export function DashboardPage() {
  const { data: clientStats, isLoading: loadingClients } = useQuery({
    queryKey: ['client-stats'],
    queryFn: () => clientsApi.getStats().then(r => r.data.data),
  });

  const { data: smsStats, isLoading: loadingSms } = useQuery({
    queryKey: ['sms-stats'],
    queryFn: () => smsApi.getStats().then(r => r.data.data),
  });

  const loading = loadingClients || loadingSms;

  // Build chart data from byStatus
  const statusData = smsStats?.byStatus.map(s => ({
    name: campaignStatusConfig[s.status as CampaignStatus]?.label ?? s.status,
    value: s._count.status,
    sent: s._sum.sentCount ?? 0,
  })) ?? [];

  const pieColors = ['#0e95e2', '#10b981', '#f59e0b', '#ef4444', '#6b7280'];

  const totalSent = smsStats?.byStatus.reduce((a, s) => a + (s._sum.sentCount ?? 0), 0) ?? 0;
  const totalFailed = smsStats?.byStatus.reduce((a, s) => a + (s._sum.failedCount ?? 0), 0) ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Tableau de bord</h1>
        <p className="text-surface-500 text-sm mt-1">Vue d'ensemble de votre activité SMS</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Clients actifs"
          value={clientStats?.active ?? 0}
          icon={<Users size={20} className="text-brand-600" />}
          sub={`${clientStats?.total ?? 0} total`}
        />
        <StatCard
          label="Campagnes"
          value={smsStats?.total ?? 0}
          icon={<Send size={20} className="text-purple-600" />}
          iconBg="bg-purple-50"
          sub="toutes campagnes"
        />
        <StatCard
          label="SMS envoyés"
          value={totalSent.toLocaleString('fr-FR')}
          icon={<CheckCircle size={20} className="text-emerald-600" />}
          iconBg="bg-emerald-50"
          sub={`${totalFailed} échoués`}
        />
        <StatCard
          label="Taux de livraison"
          value={`${getDeliveryRate(totalSent, totalSent + totalFailed)}%`}
          icon={<TrendingUp size={20} className="text-amber-600" />}
          iconBg="bg-amber-50"
          sub="succès moyen"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bar chart — campagnes par statut */}
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-surface-900 mb-4 text-sm">SMS envoyés par statut de campagne</h2>
          {statusData.length === 0 ? (
            <Empty message="Aucune campagne pour l'instant" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={statusData} barSize={28}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  cursor={{ fill: '#f0f4f8' }}
                />
                <Bar dataKey="sent" name="SMS envoyés" fill="#0e95e2" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie chart — répartition clients par groupe */}
        <div className="card">
          <h2 className="font-semibold text-surface-900 mb-4 text-sm">Clients par groupe</h2>
          {!clientStats?.byGroup.length ? (
            <Empty message="Aucun groupe créé" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie
                    data={clientStats.byGroup}
                    dataKey="_count.clients"
                    nameKey="name"
                    cx="50%" cy="50%"
                    innerRadius={40} outerRadius={65}
                    paddingAngle={3}
                  >
                    {clientStats.byGroup.map((g, i) => (
                      <Cell key={g.id} fill={g.color || pieColors[i % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                    formatter={(v) => [`${Number(v)} clients`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {clientStats.byGroup.slice(0, 4).map((g, i) => (
                  <div key={g.id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: g.color || pieColors[i % pieColors.length] }} />
                      <span className="text-surface-600 truncate max-w-[100px]">{g.name}</span>
                    </div>
                    <span className="num font-semibold text-surface-800">{g._count.clients}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent campaigns */}
      <div className="card">
        <h2 className="font-semibold text-surface-900 mb-4 text-sm">Campagnes récentes</h2>
        {!smsStats?.recent.length ? (
          <Empty message="Aucune campagne récente" />
        ) : (
          <div className="space-y-2">
            {smsStats.recent.map(c => {
              const sc = campaignStatusConfig[c.status as CampaignStatus];
              const rate = getDeliveryRate(c.sentCount, c.totalCount);
              return (
                <div key={c.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-surface-50 transition-colors">
                  <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
                    {c.status === 'COMPLETED' ? <CheckCircle size={16} className="text-emerald-600" />
                      : c.status === 'RUNNING' ? <Send size={16} className="text-brand-600" />
                      : c.status === 'FAILED' ? <XCircle size={16} className="text-red-500" />
                      : <Clock size={16} className="text-amber-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-900 truncate">{c.name}</p>
                    <p className="text-xs text-surface-400">{formatDateTime(c.createdAt)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge className={sc.classes} dot={sc.dot}>{sc.label}</Badge>
                    <p className="text-xs text-surface-400 mt-1 num">
                      {c.sentCount}/{c.totalCount} · {rate}%
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
