"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  Save,
  Globe,
  Key,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  Phone,
  Send,
  Share2,
  ImageIcon,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";
import { useCachedFetch, clientCache } from "@/lib/client-cache";

export default function AdminSettingPage() {
  const { toast } = useToast();
  const [siteName, setSiteName] = useState("Master SMM");
  const [logo, setLogo] = useState("/logo/logo.png");
  const [favicon, setFavicon] = useState("/logo/favicon.png");
  const [apiApp, setApiApp] = useState("smm_app_key_master_live_2026");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [telegram, setTelegram] = useState("");
  const [urlImageKit, setUrlImageKit] = useState("");
  const [imagekitApi, setImagekitApi] = useState("");
  const [imagekitSecret, setImagekitSecret] = useState("");
  const [geminiApi, setGeminiApi] = useState("");
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { data: settingData, isLoading } = useCachedFetch<any>("/api/admin/setting", {
    ttlMs: 120_000,
    onSuccess: (data) => {
      if (data) {
        if (data.site_name) setSiteName(data.site_name);
        if (data.logo) setLogo(data.logo);
        if (data.favicon) setFavicon(data.favicon);
        if (data.api_app) setApiApp(data.api_app);
        if (data.email) setEmail(data.email);
        if (data.whatsapp) setWhatsapp(data.whatsapp);
        if (data.instagram) setInstagram(data.instagram);
        if (data.facebook) setFacebook(data.facebook);
        if (data.tiktok) setTiktok(data.tiktok);
        if (data.telegram) setTelegram(data.telegram);
        if (data.url_image_kit) setUrlImageKit(data.url_image_kit);
        if (data.imagekit_api) setImagekitApi(data.imagekit_api);
        if (data.imagekit_secret) setImagekitSecret(data.imagekit_secret);
        if (data.gemini_api) setGeminiApi(data.gemini_api);
      }
    },
  });

  useEffect(() => {
    if (settingData) {
      if (settingData.site_name) setSiteName(settingData.site_name);
      if (settingData.logo) setLogo(settingData.logo);
      if (settingData.favicon) setFavicon(settingData.favicon);
      if (settingData.api_app) setApiApp(settingData.api_app);
      if (settingData.email) setEmail(settingData.email);
      if (settingData.whatsapp) setWhatsapp(settingData.whatsapp);
      if (settingData.instagram) setInstagram(settingData.instagram);
      if (settingData.facebook) setFacebook(settingData.facebook);
      if (settingData.tiktok) setTiktok(settingData.tiktok);
      if (settingData.telegram) setTelegram(settingData.telegram);
      if (settingData.url_image_kit) setUrlImageKit(settingData.url_image_kit);
      if (settingData.imagekit_api) setImagekitApi(settingData.imagekit_api);
      if (settingData.imagekit_secret) setImagekitSecret(settingData.imagekit_secret);
      if (settingData.gemini_api) setGeminiApi(settingData.gemini_api);
    }
  }, [settingData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch("/api/admin/setting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: siteName,
          logo,
          favicon,
          api_app: apiApp,
          email,
          whatsapp,
          instagram,
          facebook,
          tiktok,
          telegram,
          url_image_kit: urlImageKit,
          imagekit_api: imagekitApi,
          imagekit_secret: imagekitSecret,
          gemini_api: geminiApi,
        }),
      });

      const json = await res.json();
      if (json.success) {
        clientCache.set("/api/admin/setting", json.data || {
          site_name: siteName,
          logo,
          favicon,
          api_app: apiApp,
          email,
          whatsapp,
          instagram,
          facebook,
          tiktok,
          telegram,
          url_image_kit: urlImageKit,
          imagekit_api: imagekitApi,
          imagekit_secret: imagekitSecret,
          gemini_api: geminiApi,
        });
        toast.success("Pengaturan Disimpan", json.message || "Pengaturan website berhasil diperbarui.");
      } else {
        toast.error("Gagal Menyimpan", json.message || "Gagal menyimpan pengaturan.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Kesalahan Jaringan", "Terjadi kesalahan jaringan saat menyimpan pengaturan.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="adm-formpage adm-formpage--wide">
      <div className="adm-pagehead">
        <div>
          <div className="adm-breadcrumb">
            <span>Sistem</span>
            <span>/</span>
            <span className="adm-breadcrumb__current">Pengaturan</span>
          </div>
          <h1 className="adm-pagehead__title">Pengaturan Sistem</h1>
          <p className="adm-pagehead__sub">Kelola identitas website, kontak, integrasi CDN, dan API key layanan.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="adm-formcard">
          <div className="adm-loading">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p>Memuat pengaturan...</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="adm-formpage">
          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><Globe /><span>Identitas Website</span></h2>
                <p className="adm-formcard__sub">Nama situs, API key master, logo, dan favicon.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div className="adm-grid-2">
                <div>
                  <label className="adm-label">Nama Website</label>
                  <input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} required className="adm-input" />
                </div>
                <div>
                  <label className="adm-label">API Key Master</label>
                  <input type="text" value={apiApp} onChange={(e) => setApiApp(e.target.value)} required className="adm-input is-mono" />
                </div>
                <div>
                  <label className="adm-label">URL Logo</label>
                  <input type="text" value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="/logo.png" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label">URL Favicon</label>
                  <input type="text" value={favicon} onChange={(e) => setFavicon(e.target.value)} placeholder="/favicon.ico" className="adm-input" />
                </div>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><Share2 /><span>Kontak &amp; Media Sosial</span></h2>
                <p className="adm-formcard__sub">Kanal bantuan dan tautan sosial media yang ditampilkan ke pengguna.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div className="adm-grid-2">
                <div>
                  <label className="adm-label flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /><span>Email Support</span></label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="support@domain.com" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /><span>WhatsApp</span></label>
                  <input type="text" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+628123456789" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label flex items-center gap-1.5"><Share2 className="w-3.5 h-3.5" /><span>Instagram</span></label>
                  <input type="text" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/username" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /><span>Facebook</span></label>
                  <input type="text" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/username" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label flex items-center gap-1.5"><Share2 className="w-3.5 h-3.5" /><span>TikTok</span></label>
                  <input type="text" value={tiktok} onChange={(e) => setTiktok(e.target.value)} placeholder="https://tiktok.com/@username" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /><span>Telegram</span></label>
                  <input type="text" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="https://t.me/username" className="adm-input" />
                </div>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><ImageIcon /><span>Konfigurasi ImageKit (CDN &amp; Storage)</span></h2>
                <p className="adm-formcard__sub">Kredensial untuk upload dan pengelolaan media.</p>
              </div>
              <span className="adm-tag">Media Upload CDN</span>
            </div>
            <div className="adm-formcard__body">
              <div className="adm-grid-3">
                <div>
                  <label className="adm-label">URL Endpoint (url_image_kit)</label>
                  <input type="text" value={urlImageKit} onChange={(e) => setUrlImageKit(e.target.value)} placeholder="https://ik.imagekit.io/your_id" className="adm-input" />
                </div>
                <div>
                  <label className="adm-label">Public API Key (imagekit_api)</label>
                  <input type="text" value={imagekitApi} onChange={(e) => setImagekitApi(e.target.value)} placeholder="public_..." className="adm-input is-mono" />
                </div>
                <div>
                  <label className="adm-label">Private Key (imagekit_secret)</label>
                  <input type="password" value={imagekitSecret} onChange={(e) => setImagekitSecret(e.target.value)} placeholder="private_..." className="adm-input is-mono" />
                </div>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><Sparkles /><span>Google Gemini API</span></h2>
                <p className="adm-formcard__sub">Kunci API untuk fitur generate deskripsi layanan dengan AI.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div>
                <label className="adm-label">Gemini API Key (gemini_api)</label>
                <div className="adm-input-wrap">
                  <input
                    type={showGeminiKey ? "text" : "password"}
                    value={geminiApi}
                    onChange={(e) => setGeminiApi(e.target.value)}
                    placeholder="AIzaSy..."
                    className="adm-input is-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                    className="adm-input-wrap__btn"
                    title={showGeminiKey ? "Sembunyikan API Key" : "Tampilkan API Key"}
                    aria-label={showGeminiKey ? "Sembunyikan API Key" : "Tampilkan API Key"}
                  >
                    {showGeminiKey ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="adm-formcard">
            <div className="adm-formcard__head">
              <div>
                <h2 className="adm-formcard__title"><Shield /><span>Opsi Sistem</span></h2>
                <p className="adm-formcard__sub">Preferensi operasional dasar untuk situs.</p>
              </div>
            </div>
            <div className="adm-formcard__body">
              <div className="adm-notice adm-notice--split">
                <div>
                  <b>Registrasi Terbuka</b>
                  <span>Menerima pendaftaran pengguna baru di halaman registrasi.</span>
                </div>
                <input type="checkbox" defaultChecked className="adm-check" aria-label="Registrasi terbuka" />
              </div>
              <div className="adm-formcard__foot">
                <button type="submit" disabled={isSaving} className="adm-btn adm-btn--primary">
                  {isSaving ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>Menyimpan...</span></>
                  ) : (
                    <><Save className="w-4 h-4" /><span>Simpan Pengaturan</span></>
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
