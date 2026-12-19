"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
  Coins,
  CheckCircle2,
  User,
  Hash,
  Globe,
  Clock,
  ExternalLink,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { isCryptomusEditDisabled } from "@/lib/cryptomus-status";

export default function EditCryptomusTransactionPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { toast } = useToast();

  const [orderId, setOrderId] = useState("");
  const [userId, setUserId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [currency, setCurrency] = useState("USD");
  const [cryptoAmount, setCryptoAmount] = useState<string>("");
  const [cryptoCurrency, setCryptoCurrency] = useState<string>("");
  const [originalStatus, setOriginalStatus] = useState<string>("");
  const [paymentStatus, setPaymentStatus] = useState("pending");
  const [txid, setTxid] = useState<string>("");
  const [invoiceUrl, setInvoiceUrl] = useState<string>("");
  const [creditBalance, setCreditBalance] = useState(true);

  const [userInfo, setUserInfo] = useState<{
    id: number;
    username: string;
    email: string;
    balance: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLocked = isCryptomusEditDisabled(originalStatus);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/admin/cryptomus/history/${id}`);
        const json = await res.json();

        if (json.success && json.data) {
          const t = json.data;
          setOrderId(t.order_id || "");
          setUserId(t.user_id ? String(t.user_id) : "");
          setAmount(String(t.amount || "0"));
          setCurrency(t.currency || "USD");
          setCryptoAmount(t.crypto_amount ? String(t.crypto_amount) : "");
          setCryptoCurrency(t.crypto_currency || "");
          setPaymentStatus(t.payment_status || "pending");
          setOriginalStatus(t.payment_status || "pending");
          setTxid(t.txid || "");
          setInvoiceUrl(t.invoice_url || "");
          if (t.user) {
            setUserInfo(t.user);
          }
        } else {
          setError(json.message || "Gagal memuat transaksi");
          toast.error("Error", json.message || "Gagal memuat transaksi");
        }
      } catch (err) {
        console.error(err);
        setError("Gagal menghubungi server");
        toast.error("Error", "Gagal menghubungi server");
      } finally {
        setIsLoading(false);
      }
    }

    if (id) {
      loadData();
    }
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isLocked) {
      toast.error(
        "Edit Dinonaktifkan",
        `Transaksi dengan status "${originalStatus}" sudah final dan tidak dapat diubah.`
      );
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Nominal harus berupa angka valid di atas 0.");
      toast.error("Validasi Gagal", "Nominal harus di atas 0");
      return;
    }

    setIsSaving(true);

    try {
      const res = await fetch(`/api/admin/cryptomus/history/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parsedAmount,
          currency: currency.trim().toUpperCase(),
          crypto_amount: cryptoAmount.trim() ? parseFloat(cryptoAmount) : null,
          crypto_currency: cryptoCurrency.trim().toUpperCase() || null,
          payment_status: paymentStatus,
          txid: txid.trim() || null,
          invoice_url: invoiceUrl.trim() || null,
          user_id: userId.trim() ? parseInt(userId, 10) : null,
          credit_balance: creditBalance,
        }),
      });

      const json = await res.json();

      if (json.success) {
        toast.success("Berhasil Disimpan", json.message || "Transaksi berhasil diperbarui");
        router.push("/admin/cryptomus/history");
      } else {
        setError(json.message || "Gagal memperbarui transaksi");
        toast.error("Gagal", json.message);
      }
    } catch (err) {
      console.error(err);
      setError("Kesalahan jaringan saat menyimpan");
      toast.error("Gagal", "Kesalahan jaringan");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="adm-formpage adm-formpage--narrow">
        <div className="adm-formcard">
          <div className="adm-loading">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p>Memuat formulir edit transaksi...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-formpage adm-formpage--narrow">
      <div className="adm-pagehead">
        <div className="adm-pagehead__main">
          <Link href="/admin/cryptomus/history" className="adm-backbtn" aria-label="Kembali ke riwayat transaksi">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="adm-breadcrumb">
              <Link href="/admin/cryptomus/history">Cryptomus</Link>
              <span>/</span>
              <Link href={`/admin/cryptomus/history/${id}`}>{orderId}</Link>
              <span>/</span>
              <span className="adm-breadcrumb__current">Edit</span>
            </div>
            <h1 className="adm-pagehead__title">Edit Transaksi #{orderId}</h1>
            <p className="adm-pagehead__sub">Perbarui status pembayaran, nominal, dan keterkaitan pengguna.</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="adm-notice adm-notice--danger">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLocked && (
        <div className="adm-notice adm-notice--warning">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <div>
            <b>Transaksi Terkunci (Edit Dinonaktifkan)</b>
            <span>
              Status transaksi ini adalah <strong className="font-mono">{originalStatus.toUpperCase()}</strong>.
              Transaksi dengan status final seperti cancel, error / fail, selesai / paid, dan finish tidak dapat diubah kembali demi menjaga integritas data keuangan dan saldo.
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="adm-formpage">
        <div className="adm-formcard">
          <div className="adm-formcard__head">
            <div>
              <h2 className="adm-formcard__title"><Coins /><span>Detail Transaksi &amp; Gateway</span></h2>
              <p className="adm-formcard__sub">Informasi faktur, status, nominal fiat, dan aset kripto.</p>
            </div>
          </div>
          <div className="adm-formcard__body">
            <div className="adm-grid-2">
              <div>
                <label className="adm-label">Order ID Faktur</label>
                <input type="text" value={orderId} disabled className="adm-input is-mono" />
              </div>
              <div>
                <label className="adm-label">Status Pembayaran <span className="adm-label__req">*</span></label>
                <select
                  value={paymentStatus}
                  disabled={isLocked || isSaving}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="adm-select"
                >
                  <option value="pending">Menunggu Pembayaran (Pending)</option>
                  <option value="check">Pengecekan Blockchain (Check)</option>
                  <option value="process">Sedang Diproses (Process)</option>
                  <option value="confirm_check">Konfirmasi Blok (Confirm Check)</option>
                  <option value="paid">Lunas (Paid)</option>
                  <option value="paid_over">Kelebihan Bayar (Paid Over)</option>
                  <option value="cancel">Dibatalkan (Cancel)</option>
                  <option value="fail">Gagal (Fail)</option>
                  <option value="expired">Kedaluwarsa (Expired)</option>
                  <option value="wrong_amount">Nominal Salah (Wrong Amount)</option>
                </select>
              </div>
              <div>
                <label className="adm-label">Nominal Fiat <span className="adm-label__req">*</span></label>
                <input
                  type="number"
                  step="0.01"
                  required
                  disabled={isLocked || isSaving}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Contoh: 10.00"
                  className="adm-input is-mono"
                />
              </div>
              <div>
                <label className="adm-label">Mata Uang Fiat</label>
                <input
                  type="text"
                  disabled={isLocked || isSaving}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  placeholder="USD"
                  className="adm-input uppercase"
                />
              </div>
              <div>
                <label className="adm-label">Nominal Kripto (Opsional)</label>
                <input
                  type="text"
                  disabled={isLocked || isSaving}
                  value={cryptoAmount}
                  onChange={(e) => setCryptoAmount(e.target.value)}
                  placeholder="Contoh: 9.95"
                  className="adm-input is-mono"
                />
              </div>
              <div>
                <label className="adm-label">Koin / Simbol Kripto</label>
                <input
                  type="text"
                  disabled={isLocked || isSaving}
                  value={cryptoCurrency}
                  onChange={(e) => setCryptoCurrency(e.target.value.toUpperCase())}
                  placeholder="USDT / BTC / ETH / TRX"
                  className="adm-input uppercase"
                />
              </div>
            </div>

            <div>
              <label className="adm-label">Blockchain TXID / Transaction Hash</label>
              <input
                type="text"
                disabled={isLocked || isSaving}
                value={txid}
                onChange={(e) => setTxid(e.target.value)}
                placeholder="Contoh: 0x938abc4810283f..."
                className="adm-input is-mono"
              />
            </div>

            <div>
              <label className="adm-label">URL Halaman Faktur Cryptomus</label>
              <input
                type="url"
                disabled={isLocked || isSaving}
                value={invoiceUrl}
                onChange={(e) => setInvoiceUrl(e.target.value)}
                placeholder="https://pay.cryptomus.com/pay/..."
                className="adm-input is-mono"
              />
            </div>
          </div>
        </div>

        <div className="adm-formcard">
          <div className="adm-formcard__head">
            <div>
              <h2 className="adm-formcard__title"><User /><span>Kaitan Pengguna (User ID)</span></h2>
              <p className="adm-formcard__sub">Hubungkan transaksi dengan pemilik deposit dan opsi penambahan saldo.</p>
            </div>
          </div>
          <div className="adm-formcard__body">
            <div className="adm-grid-2 items-center">
              <div>
                <label className="adm-label">User ID Pemilik Deposit</label>
                <input
                  type="number"
                  disabled={isLocked || isSaving}
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="ID User (misal: 1)"
                  className="adm-input"
                />
              </div>
              {userInfo && (
                <div className="adm-notice adm-notice--info">
                  <div>
                    <b>User Terkait: {userInfo.username} (#{userInfo.id})</b>
                    <span>{userInfo.email}</span>
                    <span className="block font-mono font-semibold text-emerald-700">Saldo Saat Ini: ${userInfo.balance.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            <label className={`flex items-start gap-2.5 select-none ${isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
              <input
                type="checkbox"
                disabled={isLocked || isSaving}
                checked={creditBalance}
                onChange={(e) => setCreditBalance(e.target.checked)}
                className="adm-check mt-0.5"
              />
              <span className="text-xs text-[#52525b]">
                <strong className="text-[#09090b]">Otomatis tambahkan saldo ke akun pengguna</strong> jika status transaksi diubah menjadi <strong className="text-[#09090b]">Lunas (Paid / Paid Over)</strong>.
              </span>
            </label>

            <div className="adm-formcard__foot">
              <Link href={`/admin/cryptomus/history/${id}`} className="adm-btn">
                {isLocked ? "Kembali ke Detail" : "Batal"}
              </Link>
              {isLocked ? (
                <button type="button" disabled className="adm-btn adm-btn--primary">
                  <AlertCircle className="w-4 h-4" />
                  <span>Edit Terkunci ({originalStatus})</span>
                </button>
              ) : (
                <button type="submit" disabled={isSaving} className="adm-btn adm-btn--primary">
                  {isSaving ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>Menyimpan...</span></>
                  ) : (
                    <><Save className="w-4 h-4" /><span>Simpan Perubahan</span></>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
