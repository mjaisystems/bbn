import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Search,
  MapPin,
  Clock,
  MessageCircle,
  Mail,
  Megaphone,
  Building2,
  X,
  LifeBuoy,
  Sparkles,
  IndianRupee,
} from 'lucide-react';
import { fetchPublicVacancies } from '../services/backend';
import { filterAndRankVacancies, tokenizeQuery } from '../services/searchEngine';
import HighlightedText from '../components/HighlightedText';

const JOB_TYPES = ['All', 'Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODES = ['All', 'On-site', 'Hybrid', 'Remote'];

function formatDaysLeft(expiresAt) {
  if (!expiresAt) return null;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  const days = Math.ceil(diffMs / 86400000);
  if (days <= 0) return null;
  return days === 1 ? '1 day left' : `${days} days left`;
}

export default function VacanciesPage() {
  const [vacancies, setVacancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');
  const [jobType, setJobType] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [city, setCity] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicVacancies()
      .then((list) => {
        if (active) setVacancies(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableCities = useMemo(() => {
    const set = new Set();
    vacancies.forEach((v) => {
      if (v.city) set.add(v.city.trim());
    });
    return ['All', ...[...set].sort()];
  }, [vacancies]);

  const activeTokens = useMemo(() => tokenizeQuery(queryText), [queryText]);

  const filtered = useMemo(
    () => filterAndRankVacancies(vacancies, queryText, jobType, workMode, city),
    [vacancies, queryText, jobType, workMode, city]
  );

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[#E8D7B9] bg-gradient-to-br from-[#FFF8EC] via-[#FFFDF9] to-[#F9EBD4] py-10 sm:py-12">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DFC9A6] bg-white px-3.5 py-1 text-xs font-semibold text-[#6B1D2F]">
            <Briefcase className="h-3.5 w-3.5 text-[#D97706]" />
            Community Job &amp; Vacancy Board
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#6B1D2F] sm:text-4xl">
            Open Vacancies Across Bhudev Businesses
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-[#5C3D2E]">
            Search across job titles, required skills, companies, and cities. Apply directly with
            verified community business owners via WhatsApp or Email.
          </p>

          {/* Search & Quick Filters */}
          <div className="mx-auto mt-6 max-w-3xl rounded-2xl border-2 border-[#D97706]/40 bg-white p-2 shadow-md">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute top-3.5 left-3.5 h-5 w-5 text-[#D97706]" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder='Search role, skill, company, or city (e.g. "developer ahmedabad", "accountant")...'
                  className="w-full rounded-xl bg-transparent py-3 pr-9 pl-11 text-sm text-[#2A1810] placeholder:text-[#9C8272] focus:outline-none"
                />
                {queryText && (
                  <button
                    type="button"
                    onClick={() => setQueryText('')}
                    className="absolute top-3 right-2.5 rounded-md p-1 text-[#8C6D5A] hover:bg-[#FBF4E9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 border-t border-[#F3E7D3] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                <MapPin className="ml-1 h-4 w-4 shrink-0 text-[#6B1D2F]" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl bg-[#FBF4E9] px-3 py-2.5 text-sm font-medium text-[#4A2C22] focus:outline-none sm:w-40"
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All Cities' : c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeTokens.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#F3E7D3] px-2 pt-2 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                <span className="font-semibold text-[#6B1D2F]">Matching:</span>
                {activeTokens.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-[#6B1D2F]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Filter Pills */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {JOB_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setJobType(type)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  jobType === type
                    ? 'bg-[#6B1D2F] text-white'
                    : 'border border-[#E8D7B9] bg-white text-[#4A2C22] hover:bg-[#FBF4E9]'
                }`}
              >
                {type === 'All' ? 'All Job Types' : type}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {WORK_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setWorkMode(mode)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  workMode === mode
                    ? 'bg-[#D97706] text-white'
                    : 'border border-[#E8D7B9] bg-white text-[#4A2C22] hover:bg-[#FBF4E9]'
                }`}
              >
                {mode === 'All' ? 'Any Mode' : mode}
              </button>
            ))}
          </div>
        </div>

        {/* Result Count */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#6B4E3D]">
            Showing <strong>{filtered.length}</strong> open{' '}
            {filtered.length === 1 ? 'vacancy' : 'vacancies'}
          </p>
          <Link
            to="/my-business"
            className="text-xs font-semibold text-[#6B1D2F] hover:text-[#D97706] hover:underline"
          >
            Business Owner? Post a vacancy in My Business &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/60"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-[#D97706]" />
            <h2 className="font-display mt-3 text-lg font-bold text-[#6B1D2F]">
              No open vacancies match right now
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#6B4E3D]">
              Try clearing your filters, or if you are a registered business looking to hire,
              contact support to unlock vacancy posting.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {(queryText || jobType !== 'All' || workMode !== 'All' || city !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryText('');
                    setJobType('All');
                    setWorkMode('All');
                    setCity('All');
                  }}
                  className="rounded-xl border border-[#DFC9A6] px-4 py-2 text-xs font-semibold text-[#6B1D2F]"
                >
                  Reset Filters
                </button>
              )}
              <Link
                to="/support"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B1D2F] px-4 py-2 text-xs font-semibold text-white"
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                Contact Support to Post Vacancies
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map(({ vacancy: vac, tokens }) => {
              const daysLeft = formatDaysLeft(vac.expiresAt);
              const applyWaUrl = vac.applyWhatsapp
                ? `https://wa.me/${vac.applyWhatsapp}?text=${encodeURIComponent(
                    `Namaste, I saw the vacancy for "${vac.title}" at ${vac.businessName} on Bhudev Business Group and would like to apply.`
                  )}`
                : null;

              return (
                <article
                  key={vac.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition hover:shadow-md ${
                    vac.businessSponsored
                      ? 'border-[#C89B3C] bg-gradient-to-b from-[#FFFBF0] to-white'
                      : 'border-[#E8D7B9] bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <img
                        src={vac.businessLogoUrl || '/images/brand-emblem.jpg'}
                        alt={vac.businessName}
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#E8D7B9] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {vac.businessSponsored && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#6B1D2F] to-[#B45309] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                              <Megaphone className="h-3 w-3" />
                              Sponsored
                            </span>
                          )}
                          <span className="rounded-full bg-[#FBF4E9] px-2.5 py-0.5 text-[10px] font-bold text-[#9A3412]">
                            {vac.jobType}
                          </span>
                          <span className="rounded-full border border-[#E8D7B9] px-2.5 py-0.5 text-[10px] font-semibold text-[#4A2C22]">
                            {vac.workMode}
                          </span>
                          {daysLeft && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <Clock className="h-3 w-3" />
                              {daysLeft}
                            </span>
                          )}
                        </div>

                        <h2 className="font-display mt-1.5 text-lg font-bold text-[#6B1D2F]">
                          <HighlightedText text={vac.title} tokens={tokens} />
                        </h2>

                        <Link
                          to={`/business/${vac.businessId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          <HighlightedText text={vac.businessName} tokens={tokens} />
                        </Link>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#5C3D2E]">
                      {(vac.city || vac.area) && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                          <HighlightedText
                            text={[vac.area, vac.city].filter(Boolean).join(', ')}
                            tokens={tokens}
                          />
                        </span>
                      )}
                      {vac.experience && <span>Exp: {vac.experience}</span>}
                      {vac.salary && (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-[#2A1810]">
                          <IndianRupee className="h-3 w-3 text-[#D97706]" />
                          {vac.salary}
                        </span>
                      )}
                    </div>

                    {vac.description && (
                      <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#4A2C22]">
                        <HighlightedText text={vac.description} tokens={tokens} />
                      </p>
                    )}

                    {vac.skills?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {vac.skills.map((s, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-[#FAF5EE] px-2 py-0.5 text-[11px] font-medium text-[#5C3D2E]"
                          >
                            <HighlightedText text={s} tokens={tokens} />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F3E7D3] pt-3.5">
                    {applyWaUrl && (
                      <a
                        href={applyWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Apply on WhatsApp
                      </a>
                    )}
                    {vac.applyEmail && (
                      <a
                        href={`mailto:${vac.applyEmail}?subject=${encodeURIComponent(
                          `Application for ${vac.title} — ${vac.businessName}`
                        )}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </a>
                    )}
                    <Link
                      to={`/business/${vac.businessId}`}
                      className="inline-flex items-center justify-center rounded-xl border border-[#E8D7B9] px-3 py-2 text-xs font-semibold text-[#4A2C22] hover:bg-[#FBF4E9]"
                    >
                      View Company
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Info Banner */}
        <div className="mt-10 rounded-2xl border border-[#DFC9A6] bg-[#FFF8EC] p-5 text-center">
          <p className="text-xs leading-relaxed text-[#4A2C22] sm:text-sm">
            <strong>Want to post job vacancies or feature as a Sponsored Business?</strong>{' '}
            Registered businesses can{' '}
            <Link to="/support" className="font-bold text-[#6B1D2F] underline hover:text-[#D97706]">
              Contact Support
            </Link>{' '}
            to unlock Vacancy Posting or enable a Sponsored Listing.
          </p>
        </div>
      </section>
    </div>
  );
}
