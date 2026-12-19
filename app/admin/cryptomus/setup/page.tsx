"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Coins,
  Key,
  ShieldCheck,
  Save,
  Copy,
  Check,
  ExternalLink,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  RefreshCw,
  Globe,
  DollarSign,
  Percent,
  CheckCircle2,
  FileText,
  Lock,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch, clientCache } from "@/lib/client-cache";

export default function AdminCryptomusSetupPage() {
  const { toast } = useToast();

  // State
  const [merchantId, setMerchantId] = useState("");
  const [paymentKey, setPaymentKey] = useState("");
  const [payoutKey, setPayoutKey] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [returnUrl, setReturnUrl] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [rateUsd, setRateUsd] = useState<string | number>("16000");
  const [minDeposit, setMinDeposit] = useState<string | number>("5");
  const [maxDeposit, setMaxDeposit] = useState<string | number>("5000");
  const [feePercent, setFeePercent] = useState<string | number>("0");
  const [isActive, setIsActive] = useState(false);
  const [isTestMode, setIsTestMode] = useState(true);

  // UI state
  const [showPaymentKey, setShowPaymentKey] = useState(false);
  const [showPayoutKey, setShowPayoutKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedReturn, setCopiedReturn] = useState(false);

  // Fetch setup data
  const { data: cryptomusData, isLoading, refresh } = useCachedFetch<any>(
    "/api/admin/cryptomus/setup",
    {
      ttlMs: 60_000,
      onSuccess: (data) => {
        if (data) {
          populateForm(data);
        }
      },
    }
  );

  const populateForm = (data: any) => {
    if (data.merchant_id !== undefined) setMerchantId(data.merchant_id || "");
    if (data.payment_key !== undefined) setPaymentKey(data.payment_key || "");
    if (data.payout_key !== undefined) setPayoutKey(data.payout_key || "");
    if (data.webhook_url !== undefined) setWebhookUrl(data.webhook_url || "");
    if (data.return_url !== undefined) setReturnUrl(data.return_url || "");
    if (data.currency) setCurrency(data.currency);
    if (data.rate_usd !== undefined) setRateUsd(String(data.rate_usd));
    if (data.min_deposit !== undefined) setMinDeposit(String(data.min_deposit));
    if (data.max_deposit !== undefined) setMaxDeposit(String(data.max_deposit));
    if (data.fee_percent !== undefined) setFeePercent(String(data.fee_percent));
    if (data.is_active !== undefined) setIsActive(Boolean(data.is_active));
    if (data.is_test_mode !== undefined) setIsTestMode(Boolean(data.is_test_mode));
  };

  useEffect(() => {
    if (cryptomusData) {
      populateForm(cryptomusData);
    }
  }, [cryptomusData]);

  // Fallback defaults for URL based on current origin if empty
  useEffect(() => {
    if (typeof window !== "undefined") {
      const origin = window.location.origin;
      if (!webhookUrl) {
        setWebhookUrl(`${origin}/api/payment/cryptomus/webhook`);
      }
      if (!returnUrl) {
        setReturnUrl(`${origin}/member/history/deposit`);
      }
    }
  }, [webhookUrl, returnUrl]);

  const handleCopy = (text: string, type: "webhook" | "return") => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      if (type === "webhook") {
        setCopiedWebhook(true);
        setTimeout(() => setCopiedWebhook(false), 2000);
      } else {
        setCopiedReturn(true);
        setTimeout(() => setCopiedReturn(false), 2000);
      }
      toast.success("Berhasil Disalin", `${type === "webhook" ? "Webhook" : "Return"} URL disalin ke clipboard.`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/cryptomus/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          payment_key: paymentKey,
          payout_key: payoutKey,
          webhook_url: webhookUrl,
          return_url: returnUrl,
          currency,
          rate_usd: Number(rateUsd) || 16000,
          min_deposit: Number(minDeposit) || 1,
          max_deposit: Number(maxDeposit) || 10000,
          fee_percent: Number(feePercent) || 0,
          is_active: isActive,
          is_test_mode: isTestMode,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal menyimpan konfigurasi");
      }

      clientCache.invalidate("/api/admin/cryptomus/setup");
      toast.success("Berhasil Disimpan", "Pengaturan payment gateway Cryptomus berhasil diperbarui.");
    } catch (err) {
      console.error("Save Cryptomus error:", err);
      toast.error("Gagal Menyimpan", err instanceof Error ? err.message : "Terjadi kesalahan koneksi");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="adm-formpage">
      <div className="adm-pagehead">
        <div>
          <div className="adm-breadcrumb">
            <Link href="/admin/cryptomus/history">Cryptomus</Link>
            <span>/</span>
            <span className="adm-breadcrumb__current">Setup</span>
          </div>
          <h1 className="adm-pagehead__title">Kredensial Gateway</h1>
          <p className="adm-pagehead__sub">Atur koneksi payment gateway Cryptomus, webhook, kurs, dan batas deposit.</p>
        </div>
        <div className="adm-pagehead__actions">
          <span className={`adm-beacon${isActive ? "" : " adm-beacon--bad"}`}>
            {isActive ? "Gateway Aktif" : "Gateway Non-Aktif"}
          </span>
          <span className={`adm-beacon${isTestMode ? " adm-beacon--warn" : ""}`}>
            {isTestMode ? "Sandbox (Test)" : "Live (Production)"}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="adm-formcard">
          <div className="adm-loading">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p>Memuat konfigurasi Cryptomus...</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="adm-formpage">
          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><ShieldCheck /><span>Status &amp; Mode Operasional</span></h2>
                <p className="adm-formcard__sub">Kendalikan aktifnya pembayaran kripto dan lingkungan uji coba.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div className="adm-grid-2">
                <div className="adm-notice adm-notice--split">
                  <div>
                    <b>Aktifkan Pembayaran Cryptomus</b>
                    <span>Izinkan member melakukan deposit otomatis menggunakan mata uang kripto.</span>
                  </div>
                  <label className="adm-switch">
                    <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                    <span className="adm-switch__track"><span className="adm-switch__thumb" /></span>
                  </label>
                </div>
                <div className="adm-notice adm-notice--split">
                  <div>
                    <b>Mode Sandbox (Test Payment)</b>
                    <span>Gunakan lingkungan uji coba sebelum beralih ke transaksi nyata.</span>
                  </div>
                  <label className="adm-switch">
                    <input type="checkbox" checked={isTestMode} onChange={(e) => setIsTestMode(e.target.checked)} />
                    <span className="adm-switch__track"><span className="adm-switch__thumb" /></span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><Key /><span>Kredensial API Cryptomus</span></h2>
                <p className="adm-formcard__sub">Dapatkan Merchant ID dan API key dari dashboard Cryptomus &gt; Settings.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div>
                <label className="adm-label">Merchant ID (UUID)</label>
                <input
                  type="text"
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  placeholder="Contoh: a8f7c9e0-1234-5678-9abc-def012345678"
                  className="adm-input is-mono"
                />
                <p className="adm-hint">Didapat dari dashboard Cryptomus &gt; Settings.</p>
              </div>

              <div className="adm-grid-2">
                <div>
                  <label className="adm-label">Payment API Key</label>
                  <div className="adm-input-wrap">
                    <input
                      type={showPaymentKey ? "text" : "password"}
                      value={paymentKey}
                      onChange={(e) => setPaymentKey(e.target.value)}
                      placeholder="Masukkan kunci API Payment Cryptomus"
                      className="adm-input is-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPaymentKey(!showPaymentKey)}
                      className="adm-input-wrap__btn"
                      aria-label={showPaymentKey ? "Sembunyikan Payment API Key" : "Tampilkan Payment API Key"}
                    >
                      {showPaymentKey ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  <p className="adm-hint">Digunakan untuk membuat invoice &amp; verifikasi signature IPN.</p>
                </div>

                <div>
                  <label className="adm-label">Payout API Key (Opsional)</label>
                  <div className="adm-input-wrap">
                    <input
                      type={showPayoutKey ? "text" : "password"}
                      value={payoutKey}
                      onChange={(e) => setPayoutKey(e.target.value)}
                      placeholder="Masukkan kunci API Payout Cryptomus"
                      className="adm-input is-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPayoutKey(!showPayoutKey)}
                      className="adm-input-wrap__btn"
                      aria-label={showPayoutKey ? "Sembunyikan Payout API Key" : "Tampilkan Payout API Key"}
                    >
                      {showPayoutKey ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  <p className="adm-hint">Diperlukan jika mengaktifkan fitur penarikan/refund otomatis.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><Globe /><span>Integrasi Webhook Callback &amp; Pengalihan</span></h2>
                <p className="adm-formcard__sub">Daftarkan URL webhook di dashboard Cryptomus untuk notifikasi status pembayaran.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div>
                <div className="adm-label flex items-center justify-between gap-2">
                  <span>Webhook Callback URL (IPN)</span>
                  <span className="text-[11px] font-medium text-amber-700">Wajib didaftarkan di dashboard Cryptomus</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://domain.com/api/payment/cryptomus/webhook"
                    className="adm-input is-mono flex-1"
                  />
                  <button type="button" onClick={() => handleCopy(webhookUrl, "webhook")} className="adm-btn adm-btn--sm shrink-0">
                    {copiedWebhook ? <Check /> : <Copy />}
                    <span>{copiedWebhook ? "Tersalin" : "Salin"}</span>
                  </button>
                </div>
                <p className="adm-hint">Cryptomus akan mengirimkan notifikasi status pembayaran (paid, expired, failed) ke URL ini.</p>
              </div>

              <div>
                <label className="adm-label">Return / Success Redirect URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={returnUrl}
                    onChange={(e) => setReturnUrl(e.target.value)}
                    placeholder="https://domain.com/member/history/deposit"
                    className="adm-input is-mono flex-1"
                  />
                  <button type="button" onClick={() => handleCopy(returnUrl, "return")} className="adm-btn adm-btn--sm shrink-0">
                    {copiedReturn ? <Check /> : <Copy />}
                    <span>{copiedReturn ? "Tersalin" : "Salin"}</span>
                  </button>
                </div>
                <p className="adm-hint">Halaman tujuan member setelah menyelesaikan pembayaran di checkout Cryptomus.</p>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><DollarSign /><span>Mata Uang, Kurs Konversi &amp; Batasan Nominal</span></h2>
                <p className="adm-formcard__sub">Atur mata uang faktur, kurs saldo, batas deposit, dan biaya admin.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="adm-label">Mata Uang Faktur</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="adm-select">
                    <option value="USD">USD (United States Dollar)</option>
                    <option value="USDT">USDT (Tether USD)</option>
                    <option value="EUR">EUR (Euro)</option>
                  </select>
                </div>
                <div>
                  <label className="adm-label">Kurs Konversi (1 {currency} = Saldo)</label>
                  <input type="number" step="any" value={rateUsd} onChange={(e) => setRateUsd(e.target.value)} required placeholder="16000" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label">Minimal Deposit ({currency})</label>
                  <input type="number" step="any" value={minDeposit} onChange={(e) => setMinDeposit(e.target.value)} required placeholder="5" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label">Maksimal Deposit ({currency})</label>
                  <input type="number" step="any" value={maxDeposit} onChange={(e) => setMaxDeposit(e.target.value)} required placeholder="5000" className="adm-input" />
                </div>
              </div>

              <div className="adm-grid-2">
                <div>
                  <label className="adm-label flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5" />
                    <span>Biaya Admin / Fee Markup (%)</span>
                  </label>
                  <input type="number" step="0.01" value={feePercent} onChange={(e) => setFeePercent(e.target.value)} placeholder="0" className="adm-input" />
                  <p className="adm-hint">Masukkan nilai 0 jika tidak mengenakan biaya admin tambahan kepada pengguna.</p>
                </div>
                <div className="adm-notice adm-notice--info">
                  <div>
                    <b>Simulasi Deposit</b>
                    Deposit <strong>10 {currency}</strong> = Saldo Masuk:{" "}
                    <strong>Rp {(10 * Number(rateUsd || 16000)).toLocaleString("id-ID")}</strong>
                  </div>
                </div>
              </div>

              <div className="adm-formcard__foot">
                <button type="submit" disabled={isSaving} className="adm-btn adm-btn--primary">
                  {isSaving ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>Menyimpan...</span></>
                  ) : (
                    <><Save className="w-4 h-4" /><span>Simpan Konfigurasi</span></>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
