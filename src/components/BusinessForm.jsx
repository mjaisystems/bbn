import { useState } from 'react';
import {
  Upload,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Trash2,
  Sparkles,
  Image as ImageIcon,
  FileCheck2,
} from 'lucide-react';
import { BUSINESS_CATEGORIES } from '../data/seedBusinesses';
import { compressImageFile } from '../utils/imageCompressor';
import { verifyAadhaarImage } from '../services/aadhaarOcr';
import { isFirebaseConfigured } from '../services/firebaseClient';

function createSampleTestAadhaarFile(ownerName) {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header saffron & green strip
  ctx.fillStyle = '#FF9933';
  ctx.fillRect(0, 0, canvas.width, 22);
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, 438, canvas.width, 22);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('GOVERNMENT OF INDIA', 180, 70);

  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = '#374151';
  ctx.fillText('UNIQUE IDENTIFICATION AUTHORITY OF INDIA', 135, 102);

  ctx.strokeStyle = '#D1D5DB';
  ctx.strokeRect(40, 140, 150, 180);
  ctx.fillStyle = '#6B7280';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('PHOTO', 85, 235);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(ownerName || 'Ramesh Sharma', 225, 195);

  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('DOB: 15/08/1988', 225, 240);
  ctx.fillText('MALE', 225, 280);

  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('XXXX  XXXX  4821', 210, 385);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(new File([blob], 'sample-masked-aadhaar.png', { type: 'image/png' }));
      },
      'image/png'
    );
  });
}

export default function BusinessForm({
  initialData = null,
  approvalMode = 'auto',
  onSubmit,
  submitLabel = 'Submit Business',
  isEditMode = false,
}) {
  const [form, setForm] = useState({
    businessName: initialData?.businessName || '',
    ownerName: initialData?.ownerName || '',
    tagline: initialData?.tagline || '',
    category: initialData?.category || BUSINESS_CATEGORIES[0],
    services: Array.isArray(initialData?.services)
      ? initialData.services.join(', ')
      : initialData?.services || '',
    keywords: Array.isArray(initialData?.keywords)
      ? initialData.keywords.join(', ')
      : initialData?.keywords || '',
    description: initialData?.description || '',
    city: initialData?.city || '',
    area: initialData?.area || '',
    state: initialData?.state || '',
    pincode: initialData?.pincode || '',
    address: initialData?.address || '',
    whatsapp: initialData?.whatsapp || '',
    phone: initialData?.phone || '',
    email: initialData?.email || '',
    website: initialData?.website || '',
    establishedYear: initialData?.establishedYear || '',
    samajChapter: initialData?.samajChapter || '',
    logoUrl: initialData?.logoUrl || '',
    galleryUrls: initialData?.galleryUrls || [],
  });

  const [aadhaarResult, setAadhaarResult] = useState(
    initialData?.aadhaarVerified ? initialData.aadhaarVerification : null
  );
  const [aadhaarPreviewImg, setAadhaarPreviewImg] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [verifyingOcr, setVerifyingOcr] = useState(false);
  const [allowManualFallback, setAllowManualFallback] = useState(false);

  const [uploadingImages, setUploadingImages] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const ownerNameChanged =
    isEditMode &&
    form.ownerName.trim().toLowerCase() !==
      (initialData?.ownerName || '').trim().toLowerCase();

  const needsAadhaarCheck = !isEditMode || !initialData?.aadhaarVerified || ownerNameChanged;

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'ownerName' && aadhaarResult?.verified && !isEditMode) {
      // Reset Aadhaar check if owner name changes after verification
      setAadhaarResult(null);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingImages(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 420,
        maxHeight: 420,
        quality: 0.8,
      });
      setForm((prev) => ({ ...prev, logoUrl: compressed }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingImages(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError('');
    setUploadingImages(true);
    try {
      const remaining = 3 - form.galleryUrls.length;
      const toProcess = files.slice(0, remaining);
      const compressedList = [];
      for (const f of toProcess) {
        const compressed = await compressImageFile(f, {
          maxWidth: 900,
          maxHeight: 700,
          quality: 0.76,
        });
        compressedList.push(compressed);
      }
      setForm((prev) => ({
        ...prev,
        galleryUrls: [...prev.galleryUrls, ...compressedList].slice(0, 3),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingImages(false);
    }
  };

  const runAadhaarVerification = async (file) => {
    if (!form.ownerName.trim()) {
      setError('Please enter your Owner Full Name first before uploading your Aadhaar card.');
      return;
    }
    setError('');
    setVerifyingOcr(true);
    setAllowManualFallback(false);
    setOcrProgress(5);
    setOcrStatusText('Preparing Aadhaar verification...');

    try {
      const compressedPreview = await compressImageFile(file, {
        maxWidth: 800,
        maxHeight: 600,
        quality: 0.75,
      });
      setAadhaarPreviewImg(compressedPreview);

      const res = await verifyAadhaarImage(file, form.ownerName, (pct, label) => {
        setOcrProgress(pct);
        setOcrStatusText(label);
      });
      setAadhaarResult(res);
    } catch (err) {
      setError(err.message || 'Could not scan Aadhaar image.');
    } finally {
      setVerifyingOcr(false);
    }
  };

  const handleAadhaarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) runAadhaarVerification(file);
  };

  const handleTestSampleAadhaar = async () => {
    if (!form.ownerName.trim()) {
      setError('Type an Owner Full Name above first, then click Test OCR.');
      return;
    }
    const sampleFile = await createSampleTestAadhaarFile(form.ownerName.trim());
    await runAadhaarVerification(sampleFile);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (needsAadhaarCheck) {
      if (!aadhaarResult?.verified && !(approvalMode === 'manual' && allowManualFallback)) {
        setError(
          approvalMode === 'auto'
            ? 'Auto-Vetting Required: Please upload your Aadhaar card and verify that your Owner Name matches before publishing.'
            : 'Please complete Aadhaar Owner-Name verification (or check the manual admin review option below if OCR could not read your photo).'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit(form, aadhaarResult, allowManualFallback ? aadhaarPreviewImg : '');
    } catch (err) {
      setError(err.message || 'Failed to save business.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* Mode Info Banner */}
      <div
        className={`rounded-2xl border p-4 text-xs sm:text-sm ${
          approvalMode === 'auto'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        <div className="flex items-center gap-2 font-bold">
          <Sparkles className="h-4 w-4 shrink-0" />
          {approvalMode === 'auto'
            ? 'Auto-Approve Mode Is Active'
            : 'Admin Approval Mode Is Active'}
        </div>
        <p className="mt-1 text-xs opacity-90">
          {approvalMode === 'auto'
            ? 'Once your Owner Name passes Aadhaar auto-vetting below, your business goes live immediately and you can make unlimited edits anytime.'
            : isEditMode
            ? 'Your edits will be reviewed by an admin before updating the live directory (your current live profile stays visible in the meantime).'
            : 'After Aadhaar auto-vetting, your registration will be reviewed by an admin before appearing live.'}
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Business & Owner Identity */}
      <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#6B1D2F]">
          1. Business &amp; Owner Identity
        </h2>
        <p className="mt-1 text-xs text-[#6B4E3D]">
          Your business name can be anything, while your Owner Full Name must match your Aadhaar card.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Business Name *
            </label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => updateField('businessName', e.target.value)}
              placeholder="e.g. Nritya Kalashala Academy"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Owner Full Name (Must match Aadhaar) *
            </label>
            <input
              type="text"
              required
              value={form.ownerName}
              onChange={(e) => updateField('ownerName', e.target.value)}
              placeholder="e.g. Devika Sharma"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            >
              {BUSINESS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Samaj / Gotra / Chapter (Optional)
            </label>
            <input
              type="text"
              value={form.samajChapter}
              onChange={(e) => updateField('samajChapter', e.target.value)}
              placeholder="e.g. Audichya Brahmin / Kashyap Gotra"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Short Tagline *
            </label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              placeholder="e.g. Classical Kathak & Bharatanatyam Dance Teacher in Ahmedabad"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Smart Search Profile */}
      <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#6B1D2F]">
          2. Searchable Profile &amp; Keywords
        </h2>
        <p className="mt-1 text-xs text-[#6B4E3D]">
          Our Smart Filter searches across <strong>every word</strong> you write below—so include
          your services, specialties, and local keywords.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Services Offered (Comma-separated) *
            </label>
            <input
              type="text"
              required
              value={form.services}
              onChange={(e) => updateField('services', e.target.value)}
              placeholder="e.g. Dance Teacher, Kathak Classes, Wedding Choreography"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Extra Search Keywords / Tags (Comma-separated)
            </label>
            <input
              type="text"
              value={form.keywords}
              onChange={(e) => updateField('keywords', e.target.value)}
              placeholder="e.g. dance, classical teacher, satellite, sangeet, online classes"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Detailed Business Description *
            </label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Describe your experience, qualifications, timings, and what makes your service special..."
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Location & Contact */}
      <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#6B1D2F]">
          3. Location &amp; Contact Details
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              City *
            </label>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => updateField('city', e.target.value)}
              placeholder="e.g. Ahmedabad"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Area / Locality *
            </label>
            <input
              type="text"
              required
              value={form.area}
              onChange={(e) => updateField('area', e.target.value)}
              placeholder="e.g. Satellite"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              State
            </label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => updateField('state', e.target.value)}
              placeholder="e.g. Gujarat"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Pincode
            </label>
            <input
              type="text"
              value={form.pincode}
              onChange={(e) => updateField('pincode', e.target.value)}
              placeholder="e.g. 380015"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Full Address (for Google Maps pin)
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Shop/Office No., Building, Landmark, Area, City"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              WhatsApp Number (with country code, e.g. 919825011223) *
            </label>
            <input
              type="tel"
              required
              value={form.whatsapp}
              onChange={(e) => updateField('whatsapp', e.target.value)}
              placeholder="919825011223"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              placeholder="+91 98250 11223"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Business Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="contact@yourbusiness.in"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Website / Instagram Link (Optional)
            </label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => updateField('website', e.target.value)}
              placeholder="https://yourwebsite.in"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Year Established (Optional)
            </label>
            <input
              type="text"
              value={form.establishedYear}
              onChange={(e) => updateField('establishedYear', e.target.value)}
              placeholder="e.g. 2018"
              className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 4: Autonomous Logo & Gallery Upload */}
      <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#6B1D2F]">
          4. Business Logo &amp; Photos (Self-Service Upload)
        </h2>
        <p className="mt-1 text-xs text-[#6B4E3D]">
          Images are automatically optimized in your browser and published immediately—no manual
          approval or external upload needed.
        </p>

        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {/* Logo upload */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#4A2C22]">
              Business Logo (Square recommended)
            </label>
            <div className="flex items-center gap-4">
              <img
                src={form.logoUrl || '/images/brand-emblem.jpg'}
                alt="Logo preview"
                className="h-16 w-16 rounded-xl border border-[#E8D7B9] bg-[#FBF4E9] object-cover"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DFC9A6] bg-[#FBF4E9] px-4 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#F3E5CE]">
                <Upload className="h-4 w-4" />
                {uploadingImages ? 'Optimizing...' : 'Upload Logo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => updateField('logoUrl', '')}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                  title="Remove logo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Gallery upload */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#4A2C22]">
              Work / Studio Photos (Up to 3 photos)
            </label>
            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DFC9A6] bg-[#FBF4E9] px-4 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#F3E5CE] ${
                form.galleryUrls.length >= 3 ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              Add Gallery Photos ({form.galleryUrls.length}/3)
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={form.galleryUrls.length >= 3}
                onChange={handleGalleryUpload}
                className="hidden"
              />
            </label>

            {form.galleryUrls.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {form.galleryUrls.map((url, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={url}
                      alt={`Gallery ${idx + 1}`}
                      className="h-16 w-20 rounded-lg border border-[#E8D7B9] object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute -top-1.5 -right-1.5 rounded-full bg-red-600 p-0.5 text-white shadow"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 5: Aadhaar Owner-Name Auto-Vetting */}
      <div className="rounded-2xl border-2 border-[#C89B3C]/60 bg-[#FFFBF2] p-6 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#6B1D2F]">
              <ShieldCheck className="h-5 w-5 text-[#D97706]" />
              5. Aadhaar Card Auto-Vetting (Owner Name Match)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5C3D2E]">
              Upload the front side of your Aadhaar card. Our built-in OCR runs{' '}
              <strong>100% locally in your browser</strong> to confirm your entered{' '}
              <strong>Owner Full Name</strong> matches the name on your Aadhaar card. You may
              mask the first 8 Aadhaar digits—for your privacy, the raw card image is never saved
              after auto-verification.
            </p>
          </div>
        </div>

        {!needsAadhaarCheck && aadhaarResult?.verified ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Owner Name &ldquo;{form.ownerName}&rdquo; is already Aadhaar-verified.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#6B1D2F] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4A111F]">
                <FileCheck2 className="h-4 w-4" />
                {verifyingOcr ? 'Scanning Aadhaar...' : 'Upload Aadhaar Card & Auto-Verify'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={verifyingOcr}
                  onChange={handleAadhaarFileChange}
                  className="hidden"
                />
              </label>

              {!isFirebaseConfigured && (
                <button
                  type="button"
                  disabled={verifyingOcr}
                  onClick={handleTestSampleAadhaar}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFC9A6] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9] disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  Test OCR with Sample Masked Card
                </button>
              )}
            </div>

            {verifyingOcr && (
              <div className="rounded-xl border border-[#E8D7B9] bg-white p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#6B1D2F]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#D97706]" />
                  <span>{ocrStatusText || 'Verifying...'}</span>
                  <span className="ml-auto">{ocrProgress}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3E7D3]">
                  <div
                    className="h-full bg-[#D97706] transition-all duration-200"
                    style={{ width: `${ocrProgress}%` }}
                  />
                </div>
              </div>
            )}

            {aadhaarResult && !verifyingOcr && (
              <div
                className={`rounded-xl border p-4 text-xs ${
                  aadhaarResult.verified
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2">
                  {aadhaarResult.verified ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <div className="flex-1">
                    <p className="font-bold">
                      {aadhaarResult.verified
                        ? 'Aadhaar Owner-Name Verified'
                        : 'Verification Did Not Match'}
                    </p>
                    <p className="mt-1 leading-relaxed">{aadhaarResult.reason}</p>
                    {aadhaarResult.last4Digits && (
                      <p className="mt-1 font-medium">
                        Detected Aadhaar ending in: <strong>XXXX-XXXX-{aadhaarResult.last4Digits}</strong>
                      </p>
                    )}

                    {!aadhaarResult.verified && approvalMode === 'manual' && (
                      <label className="mt-3 flex items-center gap-2 font-semibold text-[#6B1D2F]">
                        <input
                          type="checkbox"
                          checked={allowManualFallback}
                          onChange={(e) => setAllowManualFallback(e.target.checked)}
                          className="h-4 w-4 accent-[#6B1D2F]"
                        />
                        Photo is blurry/regional script — submit this card privately for manual
                        admin verification instead.
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting || verifyingOcr || uploadingImages}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6B1D2F] to-[#8C263E] px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
