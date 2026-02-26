'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { InviteMemberModal } from './invite-member-modal';
import {
  callListFarms,
  callListFarmMembers,
  callInviteFarmMember,
  callRemoveFarmMember,
  callChangeFarmMemberRole,
  callCancelFarmInvitation,
  type FarmMemberDto,
  type FarmInvitationDto,
} from '@/lib/firebase-callable';
import type { FarmRole } from '@meteotrack/shared';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROLE_LABELS: Record<string, string> = {
  owner: 'Właściciel',
  manager: 'Zarządca',
  worker: 'Pracownik',
  viewer: 'Obserwator',
};

const ROLE_BADGE_VARIANT: Record<string, 'success' | 'info' | 'neutral' | 'warning'> = {
  owner: 'success',
  manager: 'info',
  worker: 'neutral',
  viewer: 'neutral',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatDate(ts: { seconds: number; nanoseconds: number }): string {
  if (!ts?.seconds) return '';
  const d = new Date(ts.seconds * 1000);
  return d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FarmOption {
  id: string;
  name: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TeamTab() {
  const [farms, setFarms] = useState<FarmOption[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);
  const [members, setMembers] = useState<FarmMemberDto[]>([]);
  const [invitations, setInvitations] = useState<FarmInvitationDto[]>([]);
  const [isLoadingFarms, setIsLoadingFarms] = useState(true);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [error, setError] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [changingRole, setChangingRole] = useState<string | null>(null);

  // Load farms list
  useEffect(() => {
    (async () => {
      try {
        const res = await callListFarms();
        const farmList = res.data.farms.map((f) => ({ id: f.id, name: f.name }));
        setFarms(farmList);
        if (farmList.length > 0) {
          setSelectedFarmId(farmList[0].id);
        }
      } catch {
        setError('Nie udało się załadować gospodarstw.');
      } finally {
        setIsLoadingFarms(false);
      }
    })();
  }, []);

  const farmId = selectedFarmId;

  const loadMembers = useCallback(async () => {
    if (!farmId) return;
    setIsLoadingMembers(true);
    setError('');
    try {
      const res = await callListFarmMembers({ farm_id: farmId });
      setMembers(res.data.members);
      setInvitations(res.data.invitations);
    } catch {
      setError('Nie udało się załadować zespołu. Spróbuj ponownie.');
    } finally {
      setIsLoadingMembers(false);
    }
  }, [farmId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleInvite = async (email: string, role: FarmRole) => {
    if (!farmId) return;
    const res = await callInviteFarmMember({ farm_id: farmId, email, role });
    if (res.data.invitation_id) {
      await loadMembers();
    }
  };

  const handleRemove = async (userId: string) => {
    if (!farmId) return;
    setConfirmRemoveId(null);
    try {
      await callRemoveFarmMember({ farm_id: farmId, user_id: userId });
      await loadMembers();
    } catch {
      setError('Nie udało się usunąć członka zespołu.');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!farmId) return;
    setChangingRole(userId);
    try {
      await callChangeFarmMemberRole({ farm_id: farmId, user_id: userId, new_role: newRole });
      await loadMembers();
    } catch {
      setError('Nie udało się zmienić roli.');
    } finally {
      setChangingRole(null);
    }
  };

  const handleCancelInvitation = async (invitationId: string) => {
    if (!farmId) return;
    try {
      await callCancelFarmInvitation({ farm_id: farmId, invitation_id: invitationId });
      await loadMembers();
    } catch {
      setError('Nie udało się anulować zaproszenia.');
    }
  };

  // Loading farms
  if (isLoadingFarms) {
    return (
      <div className="flex flex-col gap-4 animate-fade-in-up">
        <div className="h-10 bg-soil-100 rounded-lg animate-pulse" />
        <div className="bg-white rounded-card shadow-card overflow-hidden">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 p-4 border-b border-soil-100 last:border-b-0">
              <div className="w-10 h-10 rounded-full bg-soil-100 animate-pulse" />
              <div className="flex-1">
                <div className="h-4 bg-soil-100 rounded w-1/3 mb-1 animate-pulse" />
                <div className="h-3 bg-soil-100 rounded w-1/4 animate-pulse" />
              </div>
              <div className="h-6 w-20 bg-soil-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // No farms at all
  if (farms.length === 0) {
    return (
      <div className="bg-white rounded-card shadow-card p-8 text-center animate-fade-in-up">
        <p className="text-soil-700 text-sm font-body font-medium mb-1">
          Brak gospodarstw
        </p>
        <p className="text-soil-500 text-xs font-body">
          Przejdź do zakładki Gospodarstwa, aby dodać gospodarstwo.
        </p>
      </div>
    );
  }

  // Loading members
  if (isLoadingMembers) {
    return (
      <div className="flex flex-col gap-4 animate-fade-in-up">
        {farms.length > 1 && (
          <select
            value={farmId ?? ''}
            onChange={(e) => setSelectedFarmId(e.target.value)}
            className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        )}
        <div className="bg-white rounded-card shadow-card overflow-hidden">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 p-4 border-b border-soil-100 last:border-b-0">
              <div className="w-10 h-10 rounded-full bg-soil-100 animate-pulse" />
              <div className="flex-1">
                <div className="h-4 bg-soil-100 rounded w-1/3 mb-1 animate-pulse" />
                <div className="h-3 bg-soil-100 rounded w-1/4 animate-pulse" />
              </div>
              <div className="h-6 w-20 bg-soil-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const memberCount = members.length;
  const pluralized = memberCount === 1 ? 'osoba' : memberCount < 5 ? 'osoby' : 'osób';

  return (
    <div className="flex flex-col gap-6 animate-fade-in-up">
      {/* Farm selector (if multiple farms) */}
      {farms.length > 1 && (
        <select
          value={farmId ?? ''}
          onChange={(e) => setSelectedFarmId(e.target.value)}
          className="w-full min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
        >
          {farms.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base text-soil-900">
            Członkowie zespołu
          </h3>
          <p className="text-soil-500 text-xs font-body mt-0.5">
            {memberCount} {pluralized} w zespole
          </p>
        </div>
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-field-700 hover:bg-field-800 text-white text-sm font-medium rounded-button transition-colors font-body"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Zaproś
        </button>
      </div>

      {error && (
        <p className="text-red-600 text-sm font-body bg-red-50 rounded-lg px-4 py-2">
          {error}
        </p>
      )}

      {/* Member list */}
      {memberCount > 0 && (
        <div className="bg-white rounded-card shadow-card overflow-hidden">
          {members.map((member) => {
            const isOwner = member.role === 'owner';
            return (
              <div
                key={member.uid}
                className="flex items-center gap-3 p-4 border-b border-soil-100 last:border-b-0"
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-field-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-field-700 font-body">
                    {getInitials(member.display_name || member.email)}
                  </span>
                </div>

                {/* Name + email */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-soil-900 truncate font-body">
                    {member.display_name || member.email}
                  </p>
                  <p className="text-xs text-soil-500 truncate font-body">
                    {member.email}
                  </p>
                </div>

                {/* Role badge or select */}
                {!isOwner ? (
                  <select
                    value={member.role}
                    onChange={(e) => handleRoleChange(member.uid, e.target.value)}
                    disabled={changingRole === member.uid}
                    className="text-xs border border-soil-200 rounded-md px-2 py-1.5 font-body text-soil-700 focus:outline-none focus:ring-2 focus:ring-field-500/40 disabled:opacity-50"
                  >
                    <option value="manager">Zarządca</option>
                    <option value="worker">Pracownik</option>
                    <option value="viewer">Obserwator</option>
                  </select>
                ) : (
                  <Badge variant={ROLE_BADGE_VARIANT[member.role] ?? 'neutral'}>
                    {ROLE_LABELS[member.role] ?? member.role}
                  </Badge>
                )}

                {/* Joined date */}
                <span className="text-xs text-soil-400 font-body hidden sm:block whitespace-nowrap">
                  {formatDate(member.joined_at)}
                </span>

                {/* Remove button */}
                {!isOwner && (
                  <>
                    {confirmRemoveId === member.uid ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-red-600 font-body">Usunąć?</span>
                        <button
                          onClick={() => handleRemove(member.uid)}
                          className="text-xs text-red-600 font-semibold font-body hover:underline"
                        >
                          Tak
                        </button>
                        <button
                          onClick={() => setConfirmRemoveId(null)}
                          className="text-xs text-soil-500 font-body hover:underline"
                        >
                          Nie
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRemoveId(member.uid)}
                        className="p-1.5 text-soil-400 hover:text-red-600 transition-colors"
                        title="Usuń z zespołu"
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M1.75 3.5h10.5M5.25 3.5V2.333c0-.644.522-1.166 1.167-1.166h1.166c.645 0 1.167.522 1.167 1.166V3.5m1.75 0v8.167c0 .644-.522 1.166-1.167 1.166H4.667c-.645 0-1.167-.522-1.167-1.166V3.5h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pending invitations */}
      {invitations.length > 0 && (
        <div className="bg-white rounded-card shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-soil-100">
            <h4 className="text-sm font-medium text-soil-700 font-body">
              Oczekujące zaproszenia
            </h4>
          </div>
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center gap-3 p-4 border-b border-soil-100 last:border-b-0"
            >
              {/* Mail avatar */}
              <div className="w-10 h-10 rounded-full bg-harvest-100 flex items-center justify-center flex-shrink-0">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-harvest-600">
                  <path d="M2 4l6 4 6-4M2 4v8h12V4H2z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              {/* Email + date */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-soil-800 truncate font-body">
                  {inv.email}
                </p>
                <p className="text-xs text-soil-400 font-body">
                  Wysłano {formatDate(inv.created_at)}
                </p>
              </div>

              {/* Role badge */}
              <Badge variant="warning">
                {ROLE_LABELS[inv.role] ?? inv.role}
              </Badge>

              {/* Status */}
              <Badge variant="neutral" size="sm">Oczekujące</Badge>

              {/* Cancel */}
              <button
                onClick={() => handleCancelInvitation(inv.id)}
                className="text-xs text-soil-500 hover:text-red-600 font-body underline underline-offset-2 transition-colors"
              >
                Anuluj
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {memberCount <= 1 && invitations.length === 0 && (
        <div className="bg-white rounded-card shadow-card p-8 text-center">
          <div className="w-12 h-12 mx-auto mb-3 bg-field-100 rounded-full flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-field-600">
              <path d="M14 16v-1a3 3 0 00-3-3H7a3 3 0 00-3 3v1M9 9a3 3 0 100-6 3 3 0 000 6zM17 16v-1a3 3 0 00-2-2.83M13 3.17a3 3 0 010 5.66" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-soil-700 text-sm font-body font-medium mb-1">
            Tylko Ty w zespole
          </p>
          <p className="text-soil-500 text-xs font-body">
            Zaproś współpracowników, aby mogli zarządzać gospodarstwem razem z Tobą.
          </p>
        </div>
      )}

      {/* Invite modal */}
      {showInviteModal && (
        <InviteMemberModal
          onClose={() => setShowInviteModal(false)}
          onInvite={handleInvite}
        />
      )}
    </div>
  );
}
