"use client";

import { useCallback, useEffect, useState } from "react";
import type { CustomerDetailDTO, CustomerSummary } from "@/types/customer";
import { CustomerList } from "@/components/khata/CustomerList";
import { CustomerDetail } from "@/components/khata/CustomerDetail";
import { VoiceStatusBanner } from "@/components/shared/VoiceStatusBanner";
import { CACHE_KEYS, readCache, writeCache } from "@/lib/state/indexedDbCache";
import { speakConfirmation } from "@/lib/tts/speak";
import { useCalculatorStore } from "@/lib/state/calculatorStore";

export default function KhataPage() {
  const ttsEnabled = useCalculatorStore((s) => s.ttsEnabled);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDetailDTO | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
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
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers(search);
  }, [loadCustomers, search]);

  async function openCustomer(id: string) {
    const res = await fetch(`/api/customers/${id}`);
    if (!res.ok) return;
    const data = (await res.json()) as { customer: CustomerDetailDTO };
    setSelectedCustomer(data.customer);
    setBanner(null);
  }

  async function handleRepaymentSuccess(newBalance: number, amount: number) {
    if (!selectedCustomer) return;
    const msg = `${amount} rupaye ${selectedCustomer.name} ke khate mein jama ho gaye, naya balance ${newBalance}.`;
    setBanner(msg);
    speakConfirmation(msg, ttsEnabled);
    await openCustomer(selectedCustomer.id);
    await loadCustomers(search);
  }

  return (
    <section className="flex-1 p-3 bg-slate-100/70 space-y-3">
      <VoiceStatusBanner
        usingCachedData={usingCache}
        statusMessage={banner ? { type: "success", text: banner } : null}
      />

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading Udhaar Khata...</p>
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
