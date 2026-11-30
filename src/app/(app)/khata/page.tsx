"use client";

import { useCallback, useEffect, useState } from "react";
import type { CustomerDetailDTO, CustomerSummary } from "@/types/customer";
import type { StatusMessage } from "@/lib/state/calculatorStore";
import { CustomerList } from "@/components/khata/CustomerList";
import { CustomerDetail } from "@/components/khata/CustomerDetail";
import { VoiceStatusBanner } from "@/components/shared/VoiceStatusBanner";
import { CACHE_KEYS, readCache, writeCache } from "@/lib/state/indexedDbCache";
import { speakConfirmation } from "@/lib/tts/speak";
import { useCalculatorStore } from "@/lib/state/calculatorStore";
import { formatINR } from "@/lib/format/currency";

export default function KhataPage() {
  const ttsEnabled = useCalculatorStore((s) => s.ttsEnabled);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDetailDTO | null>(null);
  const [banner, setBanner] = useState<StatusMessage | null>(null);
  const [usingCache, setUsingCache] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadCustomers = useCallback(async (query: string) => {
    try {
      const url = query.trim()
        ? `/api/customers?search=${encodeURIComponent(query.trim())}`
        : "/api/customers";
      const res = await fetch(url);
      if (!res.ok) throw new Error("fetch failed");
      const data = (await res.json()) as { customers: CustomerSummary[] };
      setCustomers(data.customers);
      setUsingCache(false);
      if (!query.trim()) {
        await writeCache(CACHE_KEYS.CUSTOMERS, data.customers);
      }
    } catch {
      const cached = await readCache<CustomerSummary[]>(CACHE_KEYS.CUSTOMERS);
      if (cached) {
        const q = query.trim().toLowerCase();
        setCustomers(q ? cached.filter((c) => c.name.toLowerCase().includes(q)) : cached);
        setUsingCache(true);
      } else {
        setBanner({
          type: "error",
          text: "Could not load customers. Check your internet connection.",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers(search);
  }, [loadCustomers, search]);

  async function openCustomer(id: string) {
    try {
      const res = await fetch(`/api/customers/${id}`);
      if (!res.ok) {
        setBanner({ type: "error", text: "Could not load customer khata details." });
        return;
      }
      const data = (await res.json()) as { customer: CustomerDetailDTO };
      setSelectedCustomer(data.customer);
      setBanner(null);
    } catch {
      setBanner({
        type: "error",
        text: "Offline or network error — customer history requires internet.",
      });
    }
  }

  async function handleRepaymentSuccess(newBalance: number, amount: number) {
    if (!selectedCustomer) return;
    const msg = `${formatINR(amount)} ${selectedCustomer.name} ke khate mein jama ho gaye, naya balance ${formatINR(newBalance)}.`;
    setBanner({ type: "success", text: msg });
    speakConfirmation(msg, ttsEnabled);
    await openCustomer(selectedCustomer.id);
    await loadCustomers(search);
  }

  return (
    <section className="flex-1 p-3 bg-slate-100/70 space-y-3">
      <VoiceStatusBanner usingCachedData={usingCache} statusMessage={banner} />

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-600">Loading Udhaar Khata...</p>
      ) : selectedCustomer ? (
        <CustomerDetail
          customer={selectedCustomer}
          onBack={() => setSelectedCustomer(null)}
          onRepaymentSuccess={(bal, amt) => void handleRepaymentSuccess(bal, amt)}
        />
      ) : (
        <CustomerList
          customers={customers}
          search={search}
          onSearchChange={setSearch}
          onSelectCustomer={(id) => void openCustomer(id)}
        />
      )}
    </section>
  );
}
