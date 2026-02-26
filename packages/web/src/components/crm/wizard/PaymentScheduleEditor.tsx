'use client';

import { useState } from 'react';
import { useOfferWizardStore } from '@/stores/offer-wizard-store';
import { fmtPLN } from '@/stores/offer-wizard-calculations';

interface PaymentScheduleEditorProps {
  totalGross: number;
}

export function PaymentScheduleEditor({ totalGross }: PaymentScheduleEditorProps) {
  const { paymentSchedule, addPaymentInstallment, removePaymentInstallment } = useOfferWizardStore();
  const [name, setName] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [amount, setAmount] = useState(0);

  const scheduledTotal = paymentSchedule.reduce((sum, p) => sum + p.amount, 0);
  const remaining = totalGross - scheduledTotal;

  function handleAdd() {
    if (!name.trim() || !dueDate || amount <= 0) return;
    addPaymentInstallment({ name: name.trim(), dueDate, amount });
    setName('');
    setDueDate('');
    setAmount(0);
  }

  function handleAutoFill() {
    if (remaining > 0) {
      setAmount(Math.round(remaining * 100) / 100);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-body font-semibold text-soil-800">Harmonogram platnosci</h3>
        <span className={`text-xs font-mono ${Math.abs(remaining) < 0.02 ? 'text-field-600' : 'text-harvest-600'}`}>
          Pozostalo: {fmtPLN(remaining)} PLN
        </span>
      </div>

      {paymentSchedule.length > 0 && (
        <div className="space-y-1">
          {paymentSchedule.map((p, idx) => (
            <div key={idx} className="flex items-center justify-between bg-soil-50 rounded-lg px-3 py-2">
              <div className="text-sm font-body">
                <span className="text-soil-800">{p.name}</span>
                <span className="text-soil-500 ml-2">{p.dueDate}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm text-soil-800">{fmtPLN(p.amount)} PLN</span>
                <button
                  onClick={() => removePaymentInstallment(idx)}
                  className="text-xs text-harvest-600 hover:text-harvest-800 font-body"
                >
                  Usun
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label className="text-xs text-soil-500 font-body block mb-0.5">Nazwa raty</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="np. Rata 1"
            className="w-full px-2 py-1.5 border border-soil-200 rounded text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>
        <div className="w-36">
          <label className="text-xs text-soil-500 font-body block mb-0.5">Termin</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-2 py-1.5 border border-soil-200 rounded text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>
        <div className="w-32">
          <label className="text-xs text-soil-500 font-body block mb-0.5">
            Kwota{' '}
            <button onClick={handleAutoFill} className="text-field-600 hover:text-field-800">
              (auto)
            </button>
          </label>
          <input
            type="number"
            min={0}
            step={0.01}
            value={amount || ''}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
            className="w-full px-2 py-1.5 border border-soil-200 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>
        <button
          onClick={handleAdd}
          disabled={!name.trim() || !dueDate || amount <= 0}
          className="px-3 py-1.5 bg-field-600 text-white rounded text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50"
        >
          Dodaj
        </button>
      </div>
    </div>
  );
}
