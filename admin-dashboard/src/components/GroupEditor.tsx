'use client';

import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Group, Team } from '@/lib/types';

interface GroupEditorProps {
    groups: Record<string, Group>;
    onUpdate: () => void;
}

export default function GroupEditor({ groups, onUpdate }: GroupEditorProps) {
    const [savingGroup, setSavingGroup] = useState<string | null>(null);
    const [localGroups, setLocalGroups] = useState(groups);

    const updateTeam = (groupId: string, teamIndex: number, field: keyof Team, value: string) => {
        setLocalGroups(prev => {
            const updated = { ...prev };
            const teams = [...updated[groupId].teams];
            teams[teamIndex] = { ...teams[teamIndex], [field]: field === 'name' || field === 'icon' ? value : parseInt(value) || 0 };
            updated[groupId] = { ...updated[groupId], teams };
            return updated;
        });
    };

    const saveGroup = async (groupId: string) => {
        setSavingGroup(groupId);
        await updateDoc(doc(db, 'WCgroups', 'all_groups'), {
            [groupId]: localGroups[groupId],
        });
        setSavingGroup(null);
        onUpdate();
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {Object.entries(localGroups).map(([groupId, group]) => (
                <div key={groupId} className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-white">{group.name}</h3>
                        <button
                            onClick={() => saveGroup(groupId)}
                            disabled={savingGroup === groupId}
                            className="text-xs px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/30 transition-all disabled:opacity-50"
                        >
                            {savingGroup === groupId ? '⏳' : '💾 Guardar'}
                        </button>
                    </div>

                    <table className="w-full text-xs">
                        <thead>
                            <tr className="text-white/30 border-b border-white/10">
                                <th className="text-left pb-1">Equipo</th>
                                <th className="pb-1">PJ</th>
                                <th className="pb-1">G</th>
                                <th className="pb-1">E</th>
                                <th className="pb-1">P</th>
                                <th className="pb-1 text-emerald-400">Pts</th>
                            </tr>
                        </thead>
                        <tbody>
                            {group.teams.map((team, idx) => (
                                <tr key={idx} className="border-b border-white/5 last:border-0">
                                    <td className="py-1.5">
                                        <input
                                            value={team.name}
                                            onChange={e => updateTeam(groupId, idx, 'name', e.target.value)}
                                            className="w-full bg-transparent text-white/80 outline-none focus:text-white text-xs"
                                        />
                                    </td>
                                    {(['played', 'won', 'drawn', 'lost', 'points'] as const).map(field => (
                                        <td key={field} className="py-1.5 text-center">
                                            <input
                                                type="number"
                                                value={team[field]}
                                                onChange={e => updateTeam(groupId, idx, field, e.target.value)}
                                                className={`w-7 bg-transparent text-center outline-none rounded focus:bg-white/10 ${field === 'points' ? 'text-emerald-400 font-bold' : 'text-white/60'}`}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ))}
        </div>
    );
}
