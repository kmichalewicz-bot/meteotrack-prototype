'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { callUpdateUserProfile, callRequestAccountDeletion, callCancelAccountDeletion, callExecuteAccountAnonymization } from '@/lib/firebase-callable';
import { EmailChangeModal } from './email-change-modal';
import { PhoneChangeModal } from './phone-change-modal';

const USER_TYPE_LABELS: Record<string, string> = {
  farmer: 'Rolnik',
  advisor: 'Doradca',
  company: 'Firma',
  partner: 'Partner',
  staff: 'Pracownik',
  family: 'Rodzina',
};

export function ProfileTab() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [deletionStep, setDeletionStep] = useState<'idle' | 'confirm-deactivate' | 'confirm-anonymize'>('idle');
  const [deletionLoading, setDeletionLoading] = useState(false);
  const [deletionError, setDeletionError] = useState('');
  const [currentEmail, setCurrentEmail] = useState(user?.email ?? '');
  const [currentPhone, setCurrentPhone] = useState(user?.phone ?? '');

  const handleSaveProfile = async () => {
    if (!displayName.trim()) return;
    setIsSaving(true);
    setSaveError('');
    setSaveSuccess(false);
    try {
      await callUpdateUserProfile({ display_name: displayName.trim() });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      setSaveError('Nie udalo sie zapisac. Sprobuj ponownie.');
    } finally {
      setIsSaving(false);
    }
  };

  const hasNameChanged = displayName.trim() !== (user?.display_name ?? '');

  return (
    <div className="flex flex-col gap-6 animate-fade-in-up">
      {/* Display name */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-display text-base text-soil-900 mb-4">Nazwa wyswietlana</h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={displayName}
            onChange={(e) => { setDisplayName(e.target.value); setSaveSuccess(false); setSaveError(''); }}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent transition-all font-body"
            placeholder="Twoja nazwa"
          />
          <button
            onClick={handleSaveProfile}
            disabled={!hasNameChanged || isSaving}
            className="min-h-[48px] px-6 bg-field-700 hover:bg-field-800 text-white font-medium rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body"
          >
            {isSaving ? '...' : 'Zapisz'}
          </button>
        </div>
        {saveSuccess && <p className="text-field-700 text-sm mt-2 font-body">Zapisano pomyslnie</p>}
        {saveError && <p className="text-red-600 text-sm mt-2 font-body">{saveError}</p>}
      </div>

      {/* Email */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-display text-base text-soil-900 mb-1">Email</h3>
        <p className="text-soil-500 text-xs font-body mb-3">Zmiana wymaga weryfikacji nowego adresu</p>
        <div className="flex items-center justify-between">
          <span className="text-soil-800 font-body">{currentEmail}</span>
          <button
            onClick={() => setShowEmailModal(true)}
            className="text-sm text-field-700 hover:text-field-800 font-medium font-body underline underline-offset-2"
          >
            Zmien
          </button>
        </div>
      </div>

      {/* Phone */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-display text-base text-soil-900 mb-1">Telefon</h3>
        <p className="text-soil-500 text-xs font-body mb-3">Zmiana wymaga weryfikacji SMS</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-soil-800 font-body">{currentPhone || 'Nie podano'}</span>
            {currentPhone && user?.phone_verified && (
              <span className="text-[10px] font-medium bg-field-100 text-field-800 px-1.5 py-0.5 rounded-full font-body">Zweryfikowany</span>
            )}
          </div>
          <button
            onClick={() => setShowPhoneModal(true)}
            className="text-sm text-field-700 hover:text-field-800 font-medium font-body underline underline-offset-2"
          >
            Zmien
          </button>
        </div>
      </div>

      {/* Account info - readonly */}
      <div className="bg-white rounded-card shadow-card p-5">
        <h3 className="font-display text-base text-soil-900 mb-4">Informacje o koncie</h3>
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <span className="text-soil-500 text-sm font-body">Typ konta</span>
            <span className="text-sm font-medium text-soil-800 bg-soil-100 px-2.5 py-1 rounded-md font-body">
              {USER_TYPE_LABELS[user?.user_type ?? ''] ?? user?.user_type ?? '-'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-soil-500 text-sm font-body">Poziom weryfikacji</span>
            <span className={`text-sm font-medium px-2.5 py-1 rounded-md font-body ${
              user?.verification_level === 'full' ? 'bg-field-100 text-field-800' : 'bg-harvest-100 text-harvest-700'
            }`}>
              {user?.verification_level === 'full' ? 'Pelna' : 'Podstawowa'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-soil-500 text-sm font-body">Metoda logowania</span>
            <span className="text-sm text-soil-800 font-body">
              {user?.auth_method === 'magic_link' ? 'Magic Link' : user?.auth_method === 'sso' ? 'SSO' : user?.auth_method ?? '-'}
            </span>
          </div>
        </div>
      </div>

      {/* Account deletion — danger zone */}
      <div className="bg-white rounded-card shadow-card p-5 border border-red-200">
        <h3 className="font-display text-base text-red-700 mb-1">Usuwanie konta</h3>

        {user?.account_status === 'pending_deletion' ? (
          <>
            <p className="text-soil-500 text-xs font-body mb-4">
              Konto jest oznaczone do usuniecia. Mozesz cofnac te decyzje lub przejsc do nieodwracalnej anonimizacji danych.
            </p>
            <div className="flex flex-col gap-3">
              {deletionStep !== 'confirm-anonymize' ? (
                <div className="flex gap-3">
                  <button
                    onClick={async () => {
                      setDeletionLoading(true); setDeletionError('');
                      try { await callCancelAccountDeletion(); window.location.reload(); }
                      catch { setDeletionError('Nie udalo sie cofnac. Sprobuj ponownie.'); }
                      finally { setDeletionLoading(false); }
                    }}
                    disabled={deletionLoading}
                    className="flex-1 min-h-[44px] px-4 bg-field-700 hover:bg-field-800 text-white font-medium rounded-button transition-colors disabled:opacity-40 font-body text-sm"
                  >
                    Przywroc konto
                  </button>
                  <button
                    onClick={() => setDeletionStep('confirm-anonymize')}
                    disabled={deletionLoading}
                    className="flex-1 min-h-[44px] px-4 bg-red-600 hover:bg-red-700 text-white font-medium rounded-button transition-colors disabled:opacity-40 font-body text-sm"
                  >
                    Anonimizuj dane
                  </button>
                </div>
              ) : (
                <div className="bg-red-50 rounded-lg p-4">
                  <p className="text-red-800 text-sm font-body font-medium mb-2">
                    Ta operacja jest NIEODWRACALNA
                  </p>
                  <p className="text-red-700 text-xs font-body mb-3">
                    Twoje dane osobowe (imie, email, telefon) zostana trwale usuniete. Historyczne wpisy (zabiegi, plany) zostana zachowane jako &quot;Usuniety uzytkownik&quot; zgodnie z wymogami prawnymi. Nie bedziesz mogl sie wiecej zalogowac.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setDeletionStep('idle')}
                      className="flex-1 min-h-[40px] px-4 border border-soil-300 text-soil-700 font-medium rounded-button transition-colors font-body text-sm"
                    >
                      Anuluj
                    </button>
                    <button
                      onClick={async () => {
                        setDeletionLoading(true); setDeletionError('');
                        try { await callExecuteAccountAnonymization(); window.location.href = '/login'; }
                        catch { setDeletionError('Nie udalo sie zanonimizowac danych. Sprobuj ponownie.'); }
                        finally { setDeletionLoading(false); }
                      }}
                      disabled={deletionLoading}
                      className="flex-1 min-h-[40px] px-4 bg-red-700 hover:bg-red-800 text-white font-medium rounded-button transition-colors disabled:opacity-40 font-body text-sm"
                    >
                      {deletionLoading ? 'Usuwanie...' : 'Potwierdzam — usun moje dane'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-soil-500 text-xs font-body mb-4">
              Dezaktywacja konta zablokuje logowanie. Mozesz cofnac te decyzje przed anonimizacja danych.
            </p>
            {deletionStep !== 'confirm-deactivate' ? (
              <button
                onClick={() => { setDeletionStep('confirm-deactivate'); setDeletionError(''); }}
                className="text-sm text-red-600 hover:text-red-700 font-medium font-body underline underline-offset-2"
              >
                Usun konto...
              </button>
            ) : (
              <div className="bg-red-50 rounded-lg p-4">
                <p className="text-red-800 text-sm font-body mb-3">
                  Czy na pewno chcesz dezaktywowac konto? Nie bedziesz mogl sie logowac do momentu przywrocenia.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setDeletionStep('idle')}
                    className="flex-1 min-h-[40px] px-4 border border-soil-300 text-soil-700 font-medium rounded-button transition-colors font-body text-sm"
                  >
                    Anuluj
                  </button>
                  <button
                    onClick={async () => {
                      setDeletionLoading(true); setDeletionError('');
                      try { await callRequestAccountDeletion(); window.location.reload(); }
                      catch { setDeletionError('Nie udalo sie dezaktywowac konta.'); }
                      finally { setDeletionLoading(false); }
                    }}
                    disabled={deletionLoading}
                    className="flex-1 min-h-[40px] px-4 bg-red-600 hover:bg-red-700 text-white font-medium rounded-button transition-colors disabled:opacity-40 font-body text-sm"
                  >
                    {deletionLoading ? 'Dezaktywacja...' : 'Dezaktywuj konto'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {deletionError && <p className="text-red-600 text-sm mt-2 font-body">{deletionError}</p>}
      </div>

      {showEmailModal && (
        <EmailChangeModal
          currentEmail={currentEmail}
          onClose={() => setShowEmailModal(false)}
          onSuccess={(newEmail) => { setCurrentEmail(newEmail); setShowEmailModal(false); }}
        />
      )}

      {showPhoneModal && (
        <PhoneChangeModal
          currentPhone={currentPhone}
          onClose={() => setShowPhoneModal(false)}
          onSuccess={(newPhone) => { setCurrentPhone(newPhone); setShowPhoneModal(false); }}
        />
      )}
    </div>
  );
}
