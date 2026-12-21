"use client";

import { CheckCircle2 } from "lucide-react";
import { CollapsibleListSection } from "./collapsible-list";

interface CreditTx {
  id: string;
  reason: string;
  category: string;
  amount: number;
  created_at: string;
}

export function CreditHistoryList({ transactions }: { transactions: CreditTx[] }) {
  if (!transactions || transactions.length === 0) {
    return (
      <p className="mt-3 text-[13px] text-[var(--text-muted)]">
        No credit transactions recorded yet. Pass a module quiz or get a project verified by an Expert Validator to start earning.
      </p>
    );
  }

  return (
    <div className="mt-4">
      <CollapsibleListSection
        items={transactions}
        limit={6}
        renderItems={(items) => (
          <div className="divide-y divide-[var(--border)]">
            {items.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <div>
                    <p className="text-[13px] font-medium">{tx.reason}</p>
                    <p className="font-mono text-[11px] text-[var(--text-faint)]">
                      {tx.category} · {new Date(tx.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[13px] font-semibold text-[#10B981]">
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      />
    </div>
  );
}
