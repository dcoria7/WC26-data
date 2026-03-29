'use client';

import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Match } from '@/lib/types';
import { matchesFieldForFirestore } from '@/lib/matchesFirestore';

interface AddMatchModalProps {
    open: boolean;
    onClose: () => void;
    collection: string;
    docId: string;
    allMatches: Match[];
    onUpdate: () => void;
}

const defaultMatch: Omit<Match, 'id'> = {
    homeTeam: '',
    homeIcon: '',
    awayTeam: '',
    awayIcon: '',
    homeScore: null,
    awayScore: null,
    status: 'scheduled',
    date: '',
    time: 'TBD',
    venue: 'TBD',
    phase: 'friendly',
    groupId: 'amistoso',
    matchday: null,
    qualifier: '',
};

export default function AddMatchModal({ open, onClose, collection, docId, allMatches, onUpdate }: AddMatchModalProps) {
    const [form, setForm] = useState<Omit<Match, 'id'>>(defaultMatch);
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (!form.homeTeam || !form.awayTeam) return;
        setSaving(true);
        const newId = `match_${Date.now()}`;
        const newMatch: Match = { id: newId, ...form };
        await updateDoc(doc(db, collection, docId), matchesFieldForFirestore([...allMatches, newMatch]));
        setSaving(false);
        setForm(defaultMatch);
        onUpdate();
        onClose();
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-gray-900/90 backdrop-blur-xl p-6 shadow-2xl">
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-bold text-white">➕ Agregar Partido</h2>
                    <button onClick={onClose} className="text-white/40 hover:text-white text-xl">✕</button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <Field label="Equipo Local" value={form.homeTeam} onChange={v => setForm(f => ({ ...f, homeTeam: v }))} />
                    <Field label="Icono Local (cc)" value={form.homeIcon} onChange={v => setForm(f => ({ ...f, homeIcon: v }))} placeholder="mx" />
                    <Field label="Equipo Visitante" value={form.awayTeam} onChange={v => setForm(f => ({ ...f, awayTeam: v }))} />
                    <Field label="Icono Visitante (cc)" value={form.awayIcon} onChange={v => setForm(f => ({ ...f, awayIcon: v }))} placeholder="us" />
                    <Field label="Fecha" value={form.date} onChange={v => setForm(f => ({ ...f, date: v }))} placeholder="15 de Marzo" />
                    <Field label="Hora" value={form.time} onChange={v => setForm(f => ({ ...f, time: v }))} placeholder="20:00" />
                    <Field label="Sede" value={form.venue} onChange={v => setForm(f => ({ ...f, venue: v }))} placeholder="Estadio..." />
                    <Field label="Phase" value={form.phase} onChange={v => setForm(f => ({ ...f, phase: v }))} placeholder="friendly | qualifiers" />
                    <Field label="Group ID" value={form.groupId} onChange={v => setForm(f => ({ ...f, groupId: v }))} placeholder="conmebol | uefa..." />
                    <Field label="Qualifier" value={form.qualifier ?? ''} onChange={v => setForm(f => ({ ...f, qualifier: v }))} placeholder="Copa Mundial 2026" />
                </div>

                <div className="mt-3 flex gap-2">
                    <div className="flex-1">
                        <label className="text-xs text-white/40 mb-1 block">Estado</label>
                        <select
                            value={form.status}
                            onChange={e => setForm(f => ({ ...f, status: e.target.value as Match['status'] }))}
                            className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-white text-sm outline-none"
                        >
                            <option value="scheduled">Scheduled</option>
                            <option value="live">Live</option>
                            <option value="finished">Finished</option>
                        </select>
                    </div>
                </div>

                <div className="mt-5 flex gap-3">
                    <button
                        onClick={handleSave}
                        disabled={saving || !form.homeTeam || !form.awayTeam}
                        className="flex-1 py-2.5 text-sm font-bold rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white transition-all disabled:opacity-40"
                    >
                        {saving ? 'Guardando…' : '✓ Agregar'}
                    </button>
                    <button
                        onClick={onClose}
                        className="flex-1 py-2.5 text-sm font-semibold rounded-xl border border-white/20 text-white/60 hover:border-white/40 transition-all"
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
    return (
        <div>
            <label className="text-xs text-white/40 mb-1 block">{label}</label>
            <input
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-white text-sm outline-none focus:border-indigo-400 placeholder:text-white/20"
            />
        </div>
    );
}
