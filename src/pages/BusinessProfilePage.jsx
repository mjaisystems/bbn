import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  MapPin,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  Share2,
  Calendar,
  Building2,
  Check,
  ExternalLink,
  Megaphone,
  ShieldCheck,
  Briefcase,
  Clock,
} from 'lucide-react';
import {
  fetchBusinessById,
  fetchVacanciesForBusiness,
  toggleSponsoredBusiness,
  setBusinessVacancyAccess,
  isBusinessVacancyAccessActive,
} from '../services/backend';
import { useAuth } from '../context/AuthContext';
import { formatShortDate } from '../utils/dateFormat';

export default function BusinessProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [business, setBusiness] = useState(null);
  const [vacancies, setVacancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [inquiryNote, setInquiryNote] = useState('');
  const [savingSponsored, setSavingSponsored] = useState(false);
  const [sponsoredFeedback, setSponsoredFeedback] = useState('');
  const [vacancyDays, setVacancyDays] = useState(30);
  const [savingVacancyAccess, setSavingVacancyAccess] = useState(false);
  const [vacancyFeedback, setVacancyFeedback] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchBusinessById(id), fetchVacanciesForBusiness(id)])
      .then(([data, vacList]) => {
        if (active) {
          setBusiness(data);
          setVacancies(vacList || []);
          if (data?.vacanciesDurationDays) {
            setVacancyDays(data.vacanciesDurationDays);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/70" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#6B1D2F]">
          Business Profile Not Found
        </h1>
        <p className="mt-2 text-sm text-[#6B4E3D]">
          This listing may still be under vetting or has been removed.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6B1D2F] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Directory
        </Link>
      </div>
    );
  }

  const fullAddress = [business.address, business.area, business.city, business.state, business.pincode]
    .filter(Boolean)
    .join(', ');

  const mapQuery = encodeURIComponent(
    fullAddress || `${business.businessName} ${business.city || ''}`
  );
  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const mapOpenUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${business.businessName} | Bhudev Business Group`,
          text: business.tagline || business.category,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWhatsAppConnect = (e) => {
    e.preventDefault();
    if (!business.whatsapp) return;
    const message = inquiryNote.trim()
      ? `Namaste ${business.ownerName}, I found "${business.businessName}" on Bhudev Business Group.\n\nInquiry: ${inquiryNote.trim()}`
      : `Namaste ${business.ownerName}, I found "${business.businessName}" on Bhudev Business Group and would like to know more about your services.`;
    window.open(
      `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSponsoredChange = async (nextSponsored) => {
    if (!user?.isAdmin || !business || savingSponsored) return;
    setSavingSponsored(true);
    setSponsoredFeedback('');
    try {
      const updated = await toggleSponsoredBusiness(business.id, nextSponsored, user);
      setBusiness(updated);
      setSponsoredFeedback(
        nextSponsored
          ? 'Marked as Sponsored — now shown on the front screen & top of niche searches.'
          : 'Changed back to Standard listing.'
      );
    } catch (err) {
      setSponsoredFeedback(err.message || 'Could not update Sponsored status.');
    } finally {
      setSavingSponsored(false);
    }
  };

  const handleVacancyAccessChange = async (enabled, customDays = vacancyDays) => {
    if (!user?.isAdmin || !business || savingVacancyAccess) return;
    setSavingVacancyAccess(true);
    setVacancyFeedback('');
    try {
      const updated = await setBusinessVacancyAccess(
        business.id,
        enabled,
        customDays,
        user
      );
      setBusiness(updated);
      setVacancyFeedback(
        enabled
          ? `Vacancy posting unlocked for ${updated.vacanciesDurationDays} days.`
          : 'Vacancy posting disabled for this business.'
      );
    } catch (err) {
      setVacancyFeedback(err.message || 'Could not update vacancy access.');
    } finally {
      setSavingVacancyAccess(false);
    }
  };

  const isVacancyUnlocked = isBusinessVacancyAccessActive(business);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B1D2F] hover:text-[#D97706]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Smart Directory
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFC9A6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A2C22] hover:bg-[#FBF4E9]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
          {copied ? 'Link Copied!' : 'Share Profile'}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Main Content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Header Card */}
          <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <img
                src={business.logoUrl || '/images/brand-emblem.jpg'}
                alt={business.businessName}
                className="h-24 w-24 shrink-0 rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9] object-cover"
              />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {business.sponsored && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#6B1D2F] to-[#B45309] px-3 py-1 text-xs font-bold tracking-wide text-white uppercase shadow-2xs">
                      <Megaphone className="h-3.5 w-3.5" />
                      Sponsored
                    </span>
                  )}
                  <span className="rounded-lg bg-[#FBF4E9] px-3 py-1 text-xs font-semibold text-[#9A3412]">
                    {business.category}
                  </span>
                  {business.aadhaarVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <BadgeCheck className="h-4 w-4" />
                      Aadhaar-Verified Owner
                    </span>
                  )}
                </div>

                <h1 className="font-display mt-2 text-2xl font-extrabold text-[#6B1D2F] sm:text-3xl">
                  {business.businessName}
                </h1>

                {business.tagline && (
                  <p className="mt-1 text-sm font-medium text-[#4A2C22] sm:text-base">
                    {business.tagline}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#6B4E3D]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#2A1810]">
                    <Building2 className="h-4 w-4 text-[#D97706]" />
                    Owner: {business.ownerName}
                  </span>
                  {business.samajChapter && (
                    <span>Samaj / Chapter: {business.samajChapter}</span>
                  )}
                  {business.establishedYear && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#D97706]" />
                      Est. {business.establishedYear}
                    </span>
                  )}
                  {(business.approvedAt || business.createdAt) && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                      Listed {formatShortDate(business.approvedAt || business.createdAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* About Section */}
          <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
            <h2 className="font-display text-xl font-bold text-[#6B1D2F]">
              About This Business
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#3E2720]">
              {business.description || 'No detailed description provided yet.'}
            </p>

            {business.services?.length > 0 && (
              <div className="mt-6">
                <h3 className="text-xs font-bold tracking-wider text-[#8C6D5A] uppercase">
                  Services &amp; Specialties
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {business.services.map((srv, idx) => (
                    <span
                      key={idx}
                      className="rounded-xl border border-[#E8D7B9] bg-[#FFF8EC] px-3 py-1.5 text-xs font-semibold text-[#6B1D2F]"
                    >
                      {srv}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {business.keywords?.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-bold tracking-wider text-[#8C6D5A] uppercase">
                  Searchable Profile Keywords
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {business.keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-[#FAF5EE] px-2.5 py-1 text-xs text-[#6B4E3D]"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Open Vacancies at This Business */}
          {vacancies.length > 0 && (
            <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[#6B1D2F]">
                  <Briefcase className="h-5 w-5 text-[#D97706]" />
                  Open Vacancies ({vacancies.length})
                </h2>
                <Link
                  to="/vacancies"
                  className="text-xs font-semibold text-[#D97706] hover:underline"
                >
                  View All Vacancies &rarr;
                </Link>
              </div>
              <div className="space-y-3">
                {vacancies.map((vac) => {
                  const applyWa = vac.applyWhatsapp
                    ? `https://wa.me/${vac.applyWhatsapp}?text=${encodeURIComponent(
                        `Namaste, I saw the vacancy for "${vac.title}" at ${business.businessName} on Bhudev Business Group and would like to apply.`
                      )}`
                    : null;
                  return (
                    <div
                      key={vac.id}
                      className="rounded-xl border border-[#E8D7B9] bg-[#FFFDF9] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#6B1D2F]">
                          {vac.title}
                        </h3>
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded-full bg-[#FBF4E9] px-2.5 py-0.5 font-semibold text-[#9A3412]">
                            {vac.jobType}
                          </span>
                          <span className="rounded-full border border-[#E8D7B9] px-2.5 py-0.5 font-medium text-[#4A2C22]">
                            {vac.workMode}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-[#6B4E3D]">
                        {[vac.area, vac.city].filter(Boolean).join(', ')}
                        {vac.experience ? ` • Exp: ${vac.experience}` : ''}
                        {vac.salary ? ` • ${vac.salary}` : ''}
                      </p>
                      {vac.description && (
                        <p className="mt-2 text-xs leading-relaxed text-[#3E2720]">
                          {vac.description}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {applyWa && (
                          <a
                            href={applyWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Apply on WhatsApp
                          </a>
                        )}
                        {vac.applyEmail && (
                          <a
                            href={`mailto:${vac.applyEmail}?subject=${encodeURIComponent(
                              `Application for ${vac.title}`
                            )}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DFC9A6] px-3 py-1.5 text-xs font-semibold text-[#6B1D2F]"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Apply via Email
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Photo Gallery */}
          {business.galleryUrls?.length > 0 && (
            <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
              <h2 className="font-display mb-4 text-xl font-bold text-[#6B1D2F]">
                Gallery
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {business.galleryUrls.map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={`${business.businessName} photo ${idx + 1}`}
                    className="h-44 w-full rounded-xl border border-[#E8D7B9] object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Location & Map */}
          {fullAddress && (
            <div className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#6B1D2F]">
                  Location
                </h2>
                <a
                  href={mapOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] hover:underline"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="mb-4 flex items-start gap-2 text-sm text-[#4A2C22]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                <span>{fullAddress}</span>
              </p>
              <div className="overflow-hidden rounded-xl border border-[#E8D7B9]">
                <iframe
                  title={`Map for ${business.businessName}`}
                  src={mapEmbedUrl}
                  className="h-64 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Contact & Inquiry Sidebar */}
        <aside className="space-y-5">
          {user?.isAdmin && (
            <div className="rounded-2xl border-2 border-[#C89B3C]/70 bg-[#FFFBF2] p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-[#6B1D2F]">
                <ShieldCheck className="h-4 w-4 text-[#D97706]" />
                Admin Sponsored Control
              </div>
              <p className="mt-1 text-xs text-[#6B4E3D]">
                Visible only in your admin session. Sponsored listings appear on the front
                screen and at the top of niche searches.
              </p>

              <fieldset className="mt-3 space-y-2" disabled={savingSponsored}>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E8D7B9] bg-white px-3 py-2 text-xs font-semibold text-[#2A1810] hover:bg-[#FBF4E9]">
                  <input
                    type="radio"
                    name={`sponsored-profile-${business.id}`}
                    checked={!business.sponsored}
                    onChange={() => handleSponsoredChange(false)}
                    className="h-4 w-4 accent-[#6B1D2F]"
                  />
                  <span>Standard Listing</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#C89B3C] bg-amber-50/70 px-3 py-2 text-xs font-bold text-[#6B1D2F] hover:bg-amber-100/70">
                  <input
                    type="radio"
                    name={`sponsored-profile-${business.id}`}
                    checked={Boolean(business.sponsored)}
                    onChange={() => handleSponsoredChange(true)}
                    className="h-4 w-4 accent-[#D97706]"
                  />
                  <Megaphone className="h-3.5 w-3.5 text-[#D97706]" />
                  <span>Sponsored Listing (Front Screen + Niche Top)</span>
                </label>
              </fieldset>

              {sponsoredFeedback && (
                <p className="mt-2.5 text-[11px] font-semibold text-emerald-800">
                  {sponsoredFeedback}
                </p>
              )}

              {/* Admin Vacancy Posting Access Control */}
              <div className="mt-4 border-t border-[#E8D7B9] pt-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#6B1D2F]">
                  <Briefcase className="h-4 w-4 text-[#D97706]" />
                  Vacancy Posting Access
                </div>

                <fieldset className="mt-2 space-y-2" disabled={savingVacancyAccess}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8D7B9] bg-white px-3 py-2 text-xs font-semibold text-[#2A1810]">
                    <input
                      type="radio"
                      name={`vacancy-access-${business.id}`}
                      checked={!isVacancyUnlocked}
                      onChange={() => handleVacancyAccessChange(false)}
                      className="h-4 w-4 accent-[#6B1D2F]"
                    />
                    <span>Locked (Cannot Post Vacancies)</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#C89B3C] bg-amber-50/70 px-3 py-2 text-xs font-bold text-[#6B1D2F]">
                    <input
                      type="radio"
                      name={`vacancy-access-${business.id}`}
                      checked={isVacancyUnlocked}
                      onChange={() => handleVacancyAccessChange(true, vacancyDays)}
                      className="h-4 w-4 accent-[#D97706]"
                    />
                    <span>Unlocked for Configured Days</span>
                  </label>
                </fieldset>

                <div className="mt-2.5 flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={vacancyDays}
                    onChange={(e) => setVacancyDays(Number(e.target.value) || 30)}
                    className="w-20 rounded-lg border border-[#DFC9A6] bg-white px-2.5 py-1 text-xs font-semibold text-[#2A1810]"
                  />
                  <span className="text-xs text-[#6B4E3D]">days</span>
                  <button
                    type="button"
                    disabled={savingVacancyAccess}
                    onClick={() => handleVacancyAccessChange(true, vacancyDays)}
                    className="ml-auto rounded-lg bg-[#6B1D2F] px-3 py-1 text-xs font-semibold text-white hover:bg-[#4A111F]"
                  >
                    Apply
                  </button>
                </div>

                {business.vacanciesExpiresAt && isVacancyUnlocked && (
                  <p className="mt-1.5 text-[11px] text-[#6B4E3D]">
                    Active until{' '}
                    <strong>
                      {new Date(business.vacanciesExpiresAt).toLocaleDateString()}
                    </strong>
                  </p>
                )}

                {vacancyFeedback && (
                  <p className="mt-1.5 text-[11px] font-semibold text-emerald-800">
                    {vacancyFeedback}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="sticky top-24 rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-[#6B1D2F]">
              Connect with Owner
            </h2>
            <p className="mt-1 text-xs text-[#6B4E3D]">
              Reach out directly via WhatsApp, Phone, or Email.
            </p>

            {business.whatsapp && (
              <form onSubmit={handleWhatsAppConnect} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                    Quick WhatsApp Message (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={inquiryNote}
                    onChange={(e) => setInquiryNote(e.target.value)}
                    placeholder="e.g., Looking for batch timings / consultation fee..."
                    className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] p-3 text-xs text-[#2A1810] focus:border-[#D97706] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </button>
              </form>
            )}

            <div className="mt-4 space-y-2.5 border-t border-[#F3E7D3] pt-4 text-sm">
              {business.phone && (
                <a
                  href={`tel:${business.phone}`}
                  className="flex items-center gap-2.5 rounded-xl border border-[#E8D7B9] px-3.5 py-2.5 font-medium text-[#2A1810] transition hover:bg-[#FBF4E9]"
                >
                  <Phone className="h-4 w-4 text-[#D97706]" />
                  <span>{business.phone}</span>
                </a>
              )}

              {business.email && (
                <a
                  href={`mailto:${business.email}`}
                  className="flex items-center gap-2.5 rounded-xl border border-[#E8D7B9] px-3.5 py-2.5 font-medium text-[#2A1810] transition hover:bg-[#FBF4E9]"
                >
                  <Mail className="h-4 w-4 text-[#D97706]" />
                  <span className="truncate">{business.email}</span>
                </a>
              )}

              {business.website && (
                <a
                  href={
                    business.website.startsWith('http')
                      ? business.website
                      : `https://${business.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 rounded-xl border border-[#E8D7B9] px-3.5 py-2.5 font-medium text-[#2A1810] transition hover:bg-[#FBF4E9]"
                >
                  <Globe className="h-4 w-4 text-[#D97706]" />
                  <span className="truncate">{business.website}</span>
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
