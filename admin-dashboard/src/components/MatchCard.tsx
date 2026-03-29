'use client';

import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Match } from '@/lib/types';
import { matchesFieldForFirestore } from '@/lib/matchesFirestore';

interface MatchCardProps {
    match: Match;
    collection: string; // 'WCPreMatches' or 'WCtournament'
    docId: string;
    allMatches: Match[];
    onUpdate: () => void;
}

export default function MatchCard({ match, collection, docId, allMatches, onUpdate }: MatchCardProps) {
    const [editing, setEditing] = useState(false);
    const [homeScore, setHomeScore] = useState<string>(match.homeScore?.toString() ?? '');
    const [awayScore, setAwayScore] = useState<string>(match.awayScore?.toString() ?? '');
    const [status, setStatus] = useState(match.status);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const handleDelete = async () => {
        if (!window.confirm(`¿Eliminar el partido ${match.homeTeam} vs ${match.awayTeam}?`)) return;
        setDeleting(true);
        try {
            const updated = allMatches.filter(m => m.id !== match.id);
            await updateDoc(doc(db, collection, docId), matchesFieldForFirestore(updated));
            onUpdate();
        } catch (e) {
            window.alert((e as Error).message);
        } finally {
            setDeleting(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        const updated = allMatches.map(m =>
            m.id === match.id
                ? {
                    ...m,
                    homeScore: homeScore === '' ? null : parseInt(homeScore),
                    awayScore: awayScore === '' ? null : parseInt(awayScore),
                    status,
                }
                : m
        );
        await updateDoc(doc(db, collection, docId), matchesFieldForFirestore(updated));
        setSaving(false);
        setEditing(false);
        onUpdate();
    };

    const statusColor = {
        finished: 'bg-green-500/20 text-green-400 border-green-500/30',
        live: 'bg-red-500/20 text-red-400 border-red-500/30 animate-pulse',
        scheduled: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    }[status];

    return (
        <div className="group relative rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4 hover:border-white/20 hover:bg-white/8 transition-all duration-300 shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusColor}`}>
                    {status.toUpperCase()}
                </span>
                <span className="text-xs text-white/40">{match.phase} · {match.date}</span>
            </div>

            {/* Score row */}
            <div className="flex items-center justify-between gap-3">
                {/* Home Team */}
                <div className="flex-1 text-right">
                    <p className="text-sm font-semibold text-white/90 leading-tight">{match.homeTeam}</p>
                    <p className="text-xs text-white/40 uppercase tracking-wider">{match.homeIcon}</p>
                </div>

                {/* Score */}
                {editing ? (
                    <div className="flex items-center gap-2">
                        <input
                            type="number"
                            min={0}
                            value={homeScore}
                            onChange={e => setHomeScore(e.target.value)}
                            className="w-10 text-center bg-white/10 border border-white/20 rounded-lg py-1 text-white text-lg font-bold outline-none focus:border-indigo-400"
                        />
                        <span className="text-white/40 font-bold">–</span>
                        <input
                            type="number"
                            min={0}
                            value={awayScore}
                            onChange={e => setAwayScore(e.target.value)}
                            className="w-10 text-center bg-white/10 border border-white/20 rounded-lg py-1 text-white text-lg font-bold outline-none focus:border-indigo-400"
                        />
                    </div>
                ) : (
                    <div className="text-center">
                        <p className="text-2xl font-black text-white">
                            {match.homeScore ?? '–'} : {match.awayScore ?? '–'}
                        </p>
                        <p className="text-xs text-white/30">{match.time}</p>
                    </div>
                )}

                {/* Away Team */}
                <div className="flex-1 text-left">
                    <p className="text-sm font-semibold text-white/90 leading-tight">{match.awayTeam}</p>
                    <p className="text-xs text-white/40 uppercase tracking-wider">{match.awayIcon}</p>
                </div>
            </div>

            {/* Status selector when editing */}
            {editing && (
                <div className="mt-3 flex gap-2 justify-center">
                    {(['scheduled', 'live', 'finished'] as const).map(s => (
                        <button
                            key={s}
                            onClick={() => setStatus(s)}
                            className={`text-xs px-3 py-1 rounded-full border transition-all ${status === s
                                    ? 'bg-indigo-500 border-indigo-400 text-white'
                                    : 'border-white/20 text-white/50 hover:border-white/40'
                                }`}
                        >
                            {s}
                        </button>
                    ))}
                </div>
            )}

            {/* Venue */}
            <p className="mt-2 text-xs text-center text-white/30 truncate">{match.venue}</p>

            {/* Actions */}
            <div className="mt-3 flex gap-2">
                {editing ? (
                    <>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white transition-all disabled:opacity-50"
                        >
                            {saving ? 'Guardando…' : '✓ Guardar'}
                        </button>
                        <button
                            onClick={() => { setEditing(false); setHomeScore(match.homeScore?.toString() ?? ''); setAwayScore(match.awayScore?.toString() ?? ''); setStatus(match.status); }}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-white/20 text-white/60 hover:border-white/40 transition-all"
                        >
                            Cancelar
                        </button>
                    </>
                ) : (
                    <div className="flex gap-2 w-full">
                        <button
                            type="button"
                            onClick={() => setEditing(true)}
                            disabled={deleting}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-white/10 text-white/50 hover:border-indigo-400/50 hover:text-white/80 hover:bg-indigo-500/10 transition-all disabled:opacity-40"
                        >
                            ✏️ Editar
                        </button>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-red-500/30 text-red-400/80 hover:bg-red-500/15 hover:border-red-400/50 transition-all disabled:opacity-40"
                        >
                            {deleting ? '…' : '🗑 Eliminar'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
