'use client';

import React, { useState, useEffect, useRef } from 'react';
import { VerifiedInitiativeWithStats } from '@/lib/services/communityService';
import { useProfile } from '../profile/ProfileContext';
import { 
  Users, 
  PlusCircle, 
  MapPin, 
  ShieldCheck, 
  Calendar,
  X
} from 'lucide-react';

interface CommunitySectionProps {
  onAskAIWithPrompt?: (prompt: string) => void;
}

export function CommunitySection({ onAskAIWithPrompt }: CommunitySectionProps) {
  const { user } = useProfile();
  const [initiatives, setInitiatives] = useState<VerifiedInitiativeWithStats[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [filterTag, setFilterTag] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const createTriggerRef = useRef<HTMLButtonElement>(null);
  const createDialogRef = useRef<HTMLDivElement>(null);
  const wasCreateModalOpenRef = useRef(false);

  useEffect(() => {
    if (!showCreateModal) {
      if (wasCreateModalOpenRef.current) {
        createTriggerRef.current?.focus();
      }
      wasCreateModalOpenRef.current = false;
      return;
    }
    wasCreateModalOpenRef.current = true;
    createDialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCreateModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreateModal]);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [locationArea, setLocationArea] = useState('New Delhi');
  const [organizerName, setOrganizerName] = useState('Citizen Science Volunteer');
  const [category, setCategory] = useState<'clean_air' | 'carpool' | 'tree_planting' | 'education'>('clean_air');

  const refreshData = async () => {
    const response = await fetch('/api/community/initiatives');
    if (!response.ok) return;
    const data = await response.json();
    const list = (data.initiatives || []) as VerifiedInitiativeWithStats[];
    setInitiatives(list);
    setJoinedIds(list.filter((init) => init.isUserMember).map((init) => init.id));
  };

  useEffect(() => {
    void refreshData();
  }, [user?.id]);

  const handleToggleJoin = async (initId: string) => {
    setActionError(null);
    if (!user) {
      setActionError('Sign in from the Profile tab to join or leave community initiatives.');
      return;
    }
    try {
      const response = await fetch(
        joinedIds.includes(initId)
          ? `/api/community/membership?initiativeId=${encodeURIComponent(initId)}`
          : '/api/community/membership',
        {
          method: joinedIds.includes(initId) ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: joinedIds.includes(initId) ? undefined : JSON.stringify({ initiativeId: initId }),
        }
      );
      if (response.ok) {
        await refreshData();
      } else {
        const errData = await response.json().catch(() => null);
        setActionError(errData?.error || 'Could not update initiative membership.');
      }
    } catch {
      setActionError('Network error while updating initiative membership.');
    }
  };

  const handleCreateInitiative = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (!user) {
      setActionError('Sign in from the Profile tab to register a new initiative.');
      return;
    }
    if (!name.trim() || !description.trim() || !locationArea.trim()) {
      setActionError('Please fill in the initiative name, description, and area.');
      return;
    }

    try {
      const response = await fetch('/api/community/initiatives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          locationArea,
          category,
          organizerName: organizerName || 'Local Resident Working Group',
          dateTime: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
        }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        setActionError(errData?.error || 'Failed to register initiative.');
        return;
      }
      await refreshData();
      setShowCreateModal(false);
      setName('');
      setDescription('');
    } catch {
      setActionError('Network error while registering initiative.');
    }
  };

  const filtered = initiatives.filter((init) => {
    if (filterTag === 'all') return true;
    if (filterTag === 'joined') return joinedIds.includes(init.id);
    return init.category === filterTag;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300 text-white max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="bg-[#0e1633]/85 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 font-mono">
                Grassroots Collective Action
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold font-sans text-white">
                Community Intelligence & Initiatives
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Join verified local actions, low-emission school carpools, and open citizen air sensor grids.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              ref={createTriggerRef}
              type="button"
              onClick={() => setShowCreateModal(true)}
              disabled={!user}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-500/30"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Register New Initiative</span>
            </button>
          </div>
        </div>

        {/* Verification Guarantee */}
        <div className="mt-5 p-4 rounded-2xl bg-[#121c40]/80 border border-blue-500/20 text-xs text-slate-300 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Community Provenance:</strong> Initiatives without independent verification are labelled community-proposed. Membership and participation records require a signed-in account.
          </p>
        </div>
        {actionError && (
          <div role="alert" className="mt-3 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
            {actionError}
          </div>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
        {[
          { id: 'all', label: `All Initiatives (${initiatives.length})` },
          { id: 'joined', label: `My Joined (${joinedIds.length})` },
          { id: 'clean_air', label: 'Clean Air & Sensor Grids' },
          { id: 'carpool', label: 'Carpooling & School Runs' },
          { id: 'tree_planting', label: 'Urban Green Canopies' },
          { id: 'education', label: 'Sanctuary Workshops' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterTag(f.id)}
            className={`px-4 py-2 rounded-2xl font-semibold transition whitespace-nowrap ${
              filterTag === f.id
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-[#121c40] text-slate-300 hover:bg-[#182658] border border-white/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Initiatives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((init) => {
          const isJoined = joinedIds.includes(init.id);
          const isOrganizer = String(init.createdByUserId) === String(user?.id);
          const handleDeleteOrganizerInitiative = async () => {
            if (!isOrganizer) return;
            const response = await fetch(`/api/community/initiatives/${encodeURIComponent(init.id)}`, {
              method: 'DELETE',
            });
            if (response.ok) await refreshData();
          };

          return (
            <div
              key={init.id}
              className={`rounded-3xl border p-6 flex flex-col justify-between transition-all shadow-2xl ${
                isJoined
                  ? 'bg-[#121c40]/90 border-blue-500/60 shadow-blue-500/20'
                  : 'bg-[#0e1633]/85 border-white/10 hover:border-blue-500/30'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-950/70 text-blue-300 border border-blue-800">
                    {init.category.replace('_', ' ')}
                  </span>
                  {init.isVerified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-white font-sans">
                    {init.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {init.description}
                  </p>
                </div>

                <div className="space-y-1 text-xs text-slate-400 font-mono">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-400" />
                    <span>{init.locationArea}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-400" />
                    <span>{init.participantCount} community members active</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Organizer: <strong className="text-white">{init.organizerName}</strong>
                </span>
                <div className="flex items-center gap-2">
                  {isOrganizer && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteOrganizerInitiative()}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-300 border border-rose-800/40"
                    >
                      Delete
                    </button>
                  )}
                  <button
                  type="button"
                  onClick={() => handleToggleJoin(init.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                    isJoined
                      ? 'bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-800'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/30'
                  }`}
                >
                  {isJoined ? 'Leave' : 'Join Initiative'}
                </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-initiative-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            ref={createDialogRef}
            tabIndex={-1}
            className="w-full max-w-lg rounded-3xl bg-[#0b122c] border border-blue-500/30 p-6 shadow-2xl space-y-4 text-white animate-in zoom-in-95 outline-none"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 id="create-initiative-title" className="font-bold text-base font-sans">Register New Community Initiative</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInitiative} className="space-y-3.5 text-xs">
              {actionError && (
                <div role="alert" className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                  {actionError}
                </div>
              )}
              <div>
                <label htmlFor="initiative-name" className="block text-slate-300 mb-1">Initiative Name</label>
                <input
                  id="initiative-name"
                  type="text"
                  required
                  placeholder="e.g. South Extension School Carpool Cluster"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white"
                />
              </div>

              <div>
                <label htmlFor="initiative-description" className="block text-slate-300 mb-1">Description & Cadence</label>
                <textarea
                  id="initiative-description"
                  required
                  placeholder="Describe the initiative, meeting cadence, or shared route..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white h-20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="initiative-category" className="block text-slate-300 mb-1">Category</label>
                  <select
                    id="initiative-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as 'clean_air' | 'carpool' | 'tree_planting' | 'education')}
                    className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white"
                  >
                    <option value="clean_air">Clean Air Project</option>
                    <option value="carpool">Carpool Group</option>
                    <option value="tree_planting">Urban Greenery</option>
                    <option value="education">Public Workshop</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="initiative-location" className="block text-slate-300 mb-1">Location / District</label>
                  <input
                    id="initiative-location"
                    type="text"
                    required
                    placeholder="e.g. South Delhi Sector 14"
                    value={locationArea}
                    onChange={(e) => setLocationArea(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="initiative-organizer" className="block text-slate-300 mb-1">Organizer / Working Group Name</label>
                <input
                  id="initiative-organizer"
                  type="text"
                  required
                  placeholder="e.g. Resident Welfare Air Quality Working Group"
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#121c40] border border-white/10 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 font-semibold text-white shadow-md shadow-blue-500/30"
                >
                  Publish Initiative
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
