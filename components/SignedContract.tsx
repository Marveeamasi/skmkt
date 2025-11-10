'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/context/UserContext';
import { MdPayment, MdAssignmentTurnedIn, MdReport } from 'react-icons/md';
import type { Toast } from '@/types/index';
import { logError } from '@/utils/logError';

type Step = 'buy' | 'offered' | 'bought' | 'report';

interface SignedContractBtnProps {
  itemId: string;
  itemType: 'offer' | 'need';
  itemTitle: string;
  price: number;
  currency: string;
  otherUserId: string;
  setToast: (toast: Toast | null) => void;
  onStepUpdate?: () => void;
}

export default function SignedContractBtn({
  itemId,
  itemType,
  itemTitle,
  price,
  currency,
  otherUserId,
  setToast,
  onStepUpdate,
}: SignedContractBtnProps) {
  const { user } = useUser();
  const currentUserId = user?.id;
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStep, setSelectedStep] = useState<Step | null>(null);
  const [complaint, setComplaint] = useState('');
  const [contractId, setContractId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Determine roles
  const isBuyer = itemType === 'offer' ? currentUserId !== otherUserId : currentUserId === otherUserId;
  const buyerId = isBuyer ? currentUserId : otherUserId;
  const sellerId = isBuyer ? otherUserId : currentUserId;

  // Fetch existing contract ID
  useEffect(() => {
    if (!currentUserId) return;

    const fetchContract = async () => {
      const { data } = await supabase
        .from('signed_contracts')
        .select('contract_id')
        .eq('item_id', itemId)
        .eq('buyer_id', buyerId)
        .eq('seller_id', sellerId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (data?.[0]?.contract_id) {
        setContractId(data[0].contract_id);
      }
    };

    fetchContract();
  }, [itemId, buyerId, sellerId, currentUserId]);

  const handleSubmit = async () => {
    if (!selectedStep || !currentUserId) return;
    setIsLoading(true);

    try {
      // Check balance only for 'buy'
      if (selectedStep === 'buy') {
        const { data: wallet } = await supabase
          .from('wallets')
          .select('balance')
          .eq('user_id', currentUserId)
          .single();

        if (!wallet || wallet.balance < price) {
          setToast({ message: 'Insufficient balance. Top up your wallet.', type: 'error' });
          return;
        }
      }

      const newContractId = contractId || crypto.randomUUID();

      const { error } = await supabase.rpc('escrow_transaction', {
        p_contract_id: newContractId,
        p_item_id: itemId,
        p_item_type: itemType,
        p_buyer_id: buyerId,
        p_seller_id: sellerId,
        p_amount: price,
        p_currency: currency,
        p_step: selectedStep,
      });

      if (error) throw error;

      if (!contractId) setContractId(newContractId);

      // Save complaint if reporting
      if (selectedStep === 'report' && complaint.trim()) {
        await supabase.from('signed_contracts').insert({
          contract_id: newContractId,
          item_id: itemId,
          item_type: itemType,
          buyer_id: buyerId,
          seller_id: sellerId,
          step: 'report',
          amount: 0,
          currency,
          complaint: complaint.trim(),
        });
      }

      setToast({ message: `Step "${selectedStep}" recorded.`, type: 'success' });
      setIsOpen(false);
      setSelectedStep(null);
      setComplaint('');
      onStepUpdate?.();
    } catch (err) {
      setToast({ message: 'Action failed.', type: 'error' });
      logError(err, {context: 'handle submit signed contracted'});
    } finally {
      setIsLoading(false);
    }
  };

  // Define steps with **exact Step type**
  const stepConfig: ReadonlyArray<{
    value: Step;
    label: string;
    icon: React.ReactNode;
    disabled: boolean;
  }> = [
    {
      value: 'buy',
      label: 'Pay to Escrow (Safe Buy)',
      icon: <MdPayment className="text-[var(--primary)]" />,
      disabled: !isBuyer || !!contractId,
    },
    {
      value: 'offered',
      label: 'Mark as Delivered',
      icon: <MdAssignmentTurnedIn className="text-[var(--primary)]" />,
      disabled: isBuyer || !contractId,
    },
    {
      value: 'bought',
      label: 'Confirm Receipt',
      icon: <MdAssignmentTurnedIn className="text-[var(--primary)]" />,
      disabled: !isBuyer || !contractId,
    },
    {
      value: 'report',
      label: 'Report Issue',
      icon: <MdReport className="text-[var(--danger)]" />,
      disabled: false,
    },
  ];

  // Filter UI based on state
  const availableSteps = contractId
    ? stepConfig
    : stepConfig.filter((s) => s.value === 'buy' || s.value === 'report');

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 bg-[var(--black)] text-[var(--white)] px-4 py-2 rounded-full text-sm font-medium  transition"
      >
        <MdAssignmentTurnedIn size={18} />
        Sign Contract
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-[#88888823] backdrop-blur-[1px] z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--white)] shadow-sm rounded-xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-[var(--primary)] mb-3">Escrow Contract</h3>
            <p className="text-sm text-[var(--dark)] mb-4">
              <strong>{itemTitle}</strong> — {price} {currency}
            </p>

            {selectedStep === 'buy' && !contractId && (
              <div className="bg-green-50 p-3 rounded-lg mb-4 text-sm text-[var(--primary)]">
                Payment held in escrow. Released only when you confirm receipt.
              </div>
            )}

            <div className="space-y-2">
              {availableSteps.map((step) => (
                <label
                  key={step.value}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition cursor-pointer
                    ${step.disabled ? 'opacity-50 cursor-not-allowed border-[var(--light)]' : ''}
                    ${selectedStep === step.value ? 'border-[var(--primary)] bg-[var(--secondary)]' : 'border-[var(--light)] hover:border-[var(--primary)]'}
                  `}
                >
                  <input
                    type="radio"
                    name="step"
                    value={step.value}
                    checked={selectedStep === step.value}
                    onChange={() => !step.disabled && setSelectedStep(step.value)}
                    disabled={step.disabled}
                    className="sr-only"
                  />
                  {step.icon}
                  <span className="flex-1 text-sm">{step.label}</span>
                </label>
              ))}
            </div>

            {selectedStep === 'report' && (
              <textarea
                placeholder="Describe the issue..."
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                className="w-full mt-4 p-3 border border-[var(--light)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                rows={3}
              />
            )}

            <div className="flex gap-3 mt-5">
              <button
                onClick={() => {
                  setIsOpen(false);
                  setSelectedStep(null);
                  setComplaint('');
                }}
                className="flex-1 py-2 border border-[var(--light)] rounded-full text-[var(--dark)] hover:bg-[var(--light)] transition text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={
                  !selectedStep ||
                  isLoading ||
                  (selectedStep === 'report' && !complaint.trim())
                }
                className="flex-1 py-2 bg-[var(--primary)] text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition text-sm"
              >
                {isLoading ? 'Processing…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}