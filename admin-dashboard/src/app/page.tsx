'use client';

import { useEffect, useState, useCallback } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Match, Group, Tab } from '@/lib/types';
import { matchesFromFirestoreField } from '@/lib/matchesFirestore';
import MatchCard from '@/components/MatchCard';
import AddMatchModal from '@/components/AddMatchModal';
import GroupEditor from '@/components/GroupEditor';
import LocalPrematchesKanban from '@/components/LocalPrematchesKanban';
import ImportActions from '@/components/ImportActions';
import FindMatchesByDate from '@/components/FindMatchesByDate';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('prematches');
  const [preMatches, setPreMatches] = useState<Match[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [groups, setGroups] = useState<Record<string, Group>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [preSnap, matchSnap, groupSnap] = await Promise.all([
        getDoc(doc(db, 'WCPreMatches', 'matches')),
        getDoc(doc(db, 'WCtournament', 'matches')),
        getDoc(doc(db, 'WCgroups', 'all_groups')),
      ]);
      if (preSnap.exists()) setPreMatches(matchesFromFirestoreField(preSnap.data().all_matches));
      if (matchSnap.exists()) setMatches(matchesFromFirestoreField(matchSnap.data().all_matches));
      if (groupSnap.exists()) setGroups(groupSnap.data() as Record<string, Group>);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'prematches', label: '⚽ Pre-Matches', count: preMatches.length },
    { id: 'matches', label: '🏆 Matches', count: matches.length },
    { id: 'groups', label: '📊 Grupos', count: Object.keys(groups).length },
  ];

  const currentMatches = activeTab === 'prematches' ? preMatches : matches;
  const filteredMatches = currentMatches.filter(m =>
    !searchQuery ||
    m.homeTeam.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.awayTeam.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.phase.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const byStatus = (status: 'live' | 'scheduled' | 'finished') =>
    filteredMatches.filter(m => m.status === status);

  return (
    <main className="min-h-screen bg-[#070b14] text-white">
      {/* Glowing background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-indigo-900/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-purple-900/20 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-blue-900/10 blur-[150px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
              WC26 Admin
            </h1>
            <p className="text-sm text-white/40 mt-1">Panel de administración de datos del Mundial 2026</p>
          </div>
          <button
            onClick={fetchAll}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 text-white/50 hover:border-white/30 hover:text-white/80 text-sm transition-all"
          >
            🔄 Refrescar
          </button>
        </div>

        <ImportActions onRefresh={fetchAll} />
        <FindMatchesByDate />

        {/* Tabs */}
        <div className="flex gap-2 mb-6 p-1 rounded-2xl bg-white/5 border border-white/10 w-fit">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === tab.id
                  ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                  : 'text-white/50 hover:text-white/80'
                }`}
            >
              {tab.label}
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-white/20' : 'bg-white/10'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            <p className="font-semibold">⚠️ Error de conexión a Firebase</p>
            <p className="text-xs mt-1 text-red-400/70">{error}</p>
            <p className="text-xs mt-2 text-red-400/50">Asegúrate de configurar las variables en <code>.env.local</code> con los datos de tu proyecto Firebase.</p>
          </div>
        )}

        {/* Groups Tab */}
        {activeTab === 'groups' && !loading && (
          <GroupEditor groups={groups} onUpdate={fetchAll} />
        )}

        {/* Matches Tabs */}
        {(activeTab === 'prematches' || activeTab === 'matches') && (
          <>
            {activeTab === 'prematches' && <LocalPrematchesKanban />}
            <div className="flex items-center gap-3 mb-5">
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="🔍 Buscar equipo o fase..."
                className="flex-1 max-w-sm bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white placeholder:text-white/30 outline-none focus:border-indigo-400/50"
              />
              <button
                onClick={() => setAddOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-500/20"
              >
                + Agregar Partido
              </button>
            </div>

            {loading ? (
              <div className="text-center py-20 text-white/30">
                <div className="text-4xl mb-3 animate-spin">⚙️</div>
                <p className="text-sm">Cargando datos de Firebase…</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Live */}
                {byStatus('live').length > 0 && (
                  <Section title="🔴 En Vivo" count={byStatus('live').length} color="red">
                    <Grid matches={byStatus('live')} collection={activeTab === 'prematches' ? 'WCPreMatches' : 'WCtournament'} docId="matches" allMatches={currentMatches} onUpdate={fetchAll} />
                  </Section>
                )}
                {/* Scheduled */}
                {byStatus('scheduled').length > 0 && (
                  <Section title="📅 Programados" count={byStatus('scheduled').length} color="blue">
                    <Grid matches={byStatus('scheduled')} collection={activeTab === 'prematches' ? 'WCPreMatches' : 'WCtournament'} docId="matches" allMatches={currentMatches} onUpdate={fetchAll} />
                  </Section>
                )}
                {/* Finished */}
                {byStatus('finished').length > 0 && (
                  <Section title="✅ Finalizados" count={byStatus('finished').length} color="green">
                    <Grid matches={byStatus('finished')} collection={activeTab === 'prematches' ? 'WCPreMatches' : 'WCtournament'} docId="matches" allMatches={currentMatches} onUpdate={fetchAll} />
                  </Section>
                )}
                {filteredMatches.length === 0 && (
                  <div className="text-center py-20 text-white/20 text-sm">No se encontraron partidos.</div>
                )}
              </div>
            )}

            <AddMatchModal
              open={addOpen}
              onClose={() => setAddOpen(false)}
              collection={activeTab === 'prematches' ? 'WCPreMatches' : 'WCtournament'}
              docId="matches"
              allMatches={currentMatches}
              onUpdate={fetchAll}
            />
          </>
        )}
      </div>
    </main>
  );
}

function Section({ title, count, children, color }: { title: string; count: number; children: React.ReactNode; color: 'red' | 'blue' | 'green' }) {
  const colors = { red: 'text-red-400', blue: 'text-blue-400', green: 'text-green-400' };
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <h2 className={`font-bold text-sm ${colors[color]}`}>{title}</h2>
        <span className="text-xs text-white/30">({count})</span>
      </div>
      {children}
    </div>
  );
}

function Grid({ matches, collection, docId, allMatches, onUpdate }: { matches: Match[]; collection: string; docId: string; allMatches: Match[]; onUpdate: () => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      {matches.map(match => (
        <MatchCard
          key={match.id}
          match={match}
          collection={collection}
          docId={docId}
          allMatches={allMatches}
          onUpdate={onUpdate}
        />
      ))}
    </div>
  );
}
