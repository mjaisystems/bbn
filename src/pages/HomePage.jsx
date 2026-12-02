import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  X,
  SlidersHorizontal,
  Sparkles,
  PlusCircle,
  MapPin,
  ShieldCheck,
  Megaphone,
} from 'lucide-react';
import { fetchPublicDirectory } from '../services/backend';
import { filterAndRankBusinesses, tokenizeQuery } from '../services/searchEngine';
import { BUSINESS_CATEGORIES } from '../data/seedBusinesses';
import BusinessCard from '../components/BusinessCard';
import { isFirebaseConfigured } from '../services/firebaseClient';

const QUICK_EXAMPLES = [
  'dance',
  'dance teacher',
  'dance teacher ahmedabad',
  'ca surat',
  'satvik catering',
  'vastu jaipur',
];

export default function HomePage() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicDirectory()
      .then((list) => {
        if (active) setBusinesses(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableCities = useMemo(() => {
    const cities = new Set();
    businesses.forEach((b) => {
      if (b.city) cities.add(b.city.trim());
    });
    return ['All', ...[...cities].sort()];
  }, [businesses]);

  const activeTokens = useMemo(() => tokenizeQuery(queryText), [queryText]);

  const filteredResults = useMemo(
    () =>
      filterAndRankBusinesses(
        businesses,
        queryText,
        selectedCategory,
        selectedCity
      ),
    [businesses, queryText, selectedCategory, selectedCity]
  );

  const isUnfilteredFrontView =
    !queryText.trim() && selectedCategory === 'All' && selectedCity === 'All';

  const sponsoredFrontItems = useMemo(() => {
    if (!isUnfilteredFrontView) return [];
    return filteredResults.filter((item) => Boolean(item.business.sponsored));
  }, [filteredResults, isUnfilteredFrontView]);

  const regularGridItems = useMemo(() => {
    if (!isUnfilteredFrontView || sponsoredFrontItems.length === 0) {
      return filteredResults;
    }
    return filteredResults.filter((item) => !item.business.sponsored);
  }, [filteredResults, isUnfilteredFrontView, sponsoredFrontItems.length]);

  const clearAllFilters = () => {
    setQueryText('');
    setSelectedCategory('All');
    setSelectedCity('All');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E8D7B9] bg-gradient-to-br from-[#FFF8EC] via-[#FFFDF9] to-[#F9EBD4]">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#D97706]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#6B1D2F]/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DFC9A6] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#6B1D2F] shadow-2xs">
              <ShieldCheck className="h-4 w-4 text-[#D97706]" />
              Trusted Brahmin Business Networking Directory • 100% Free Listing
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#6B1D2F] sm:text-5xl">
              Discover Verified Bhudev Businesses Across Every City
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#5C3D2E] sm:text-base">
              Search across entire business profiles—services, skills, owner names,
              descriptions, and cities. Keep typing to narrow results instantly.
            </p>

            {/* Smart Progressive Search Box */}
            <div className="mt-7 rounded-2xl border-2 border-[#D97706]/40 bg-white p-2 shadow-lg transition focus-within:border-[#6B1D2F]">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute top-3.5 left-3.5 h-5 w-5 text-[#D97706]" />
                  <input
                    type="text"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder='Try typing "dance", then "dance teacher", then "dance teacher ahmedabad"...'
                    aria-label="Smart full-profile business search"
                    className="w-full rounded-xl bg-transparent py-3 pr-9 pl-11 text-sm text-[#2A1810] placeholder:text-[#9C8272] focus:outline-none sm:text-base"
                  />
                  {queryText && (
                    <button
                      type="button"
                      onClick={() => setQueryText('')}
                      className="absolute top-3 right-2.5 rounded-md p-1 text-[#8C6D5A] hover:bg-[#FBF4E9] hover:text-[#6B1D2F]"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* City quick select */}
                <div className="flex items-center gap-2 border-t border-[#F3E7D3] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                  <MapPin className="ml-1 h-4 w-4 shrink-0 text-[#6B1D2F]" />
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    aria-label="Filter by city"
                    className="w-full rounded-xl bg-[#FBF4E9] px-3 py-2.5 text-sm font-medium text-[#4A2C22] focus:outline-none sm:w-40"
                  >
                    {availableCities.map((city) => (
                      <option key={city} value={city}>
                        {city === 'All' ? 'All Cities' : city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Active Progressive Token Bar */}
              {activeTokens.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[#F3E7D3] px-2 pt-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#6B1D2F]">
                    <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                    Matching ALL keywords in full profile:
                  </span>
                  {activeTokens.map((tok) => (
                    <span
                      key={tok}
                      className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-[#6B1D2F]"
                    >
                      {tok}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Progressive Try-It Examples */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-medium text-[#6B4E3D]">Try progressive search:</span>
              {QUICK_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setQueryText(example)}
                  className={`rounded-full border px-3 py-1 font-medium transition ${
                    queryText.toLowerCase() === example
                      ? 'border-[#6B1D2F] bg-[#6B1D2F] text-white'
                      : 'border-[#DFC9A6] bg-white/80 text-[#4A2C22] hover:border-[#D97706] hover:bg-[#FBF4E9]'
                  }`}
                >
                  &ldquo;{example}&rdquo;
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Local Preview Info Strip (only if Firebase keys are not configured yet) */}
      {!isFirebaseConfigured && (
        <div className="border-b border-amber-200 bg-amber-50/80 px-4 py-2 text-center text-xs text-amber-900">
          <strong>Local Preview Mode:</strong> Pre-loaded with sample businesses so you can test
          live progressive search, Aadhaar auto-vetting, and Admin approval modes right away. Add
          your free Firebase keys to <code className="rounded bg-amber-100 px-1">.env</code> when
          deploying live.
        </div>
      )}

      {/* Main Directory Area */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Category Pills */}
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2">
          <SlidersHorizontal className="mr-1 h-4 w-4 shrink-0 text-[#6B1D2F]" />
          {['All', ...BUSINESS_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-[#6B1D2F] text-white shadow-xs'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22] hover:bg-[#FBF4E9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Sponsored Showcase on Front Screen (when unfiltered) */}
        {!loading && isUnfilteredFrontView && sponsoredFrontItems.length > 0 && (
          <div className="mb-8 rounded-2xl border-2 border-[#C89B3C]/60 bg-gradient-to-br from-[#FFF8E8] via-[#FFFDF9] to-[#FBF2DE] p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-[#6B1D2F] to-[#B45309] text-white shadow-2xs">
                  <Megaphone className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#6B1D2F] sm:text-xl">
                    Sponsored Businesses
                  </h2>
                  <p className="text-xs text-[#6B4E3D]">
                    Featured community partners highlighted on the front screen &amp; top of niche searches
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#C89B3C] bg-white px-3 py-1 text-[11px] font-bold text-[#6B1D2F]">
                {sponsoredFrontItems.length} Sponsored
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sponsoredFrontItems.map((item) => (
                <BusinessCard key={item.business.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Results Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#6B1D2F] sm:text-2xl">
              {queryText || selectedCategory !== 'All' || selectedCity !== 'All'
                ? 'Filtered Business Profiles'
                : sponsoredFrontItems.length > 0
                ? 'More Verified Businesses'
                : 'Live Verified Businesses'}
            </h2>
            <p className="text-xs text-[#6B4E3D]">
              Showing <strong>{filteredResults.length}</strong>{' '}
              {filteredResults.length === 1 ? 'business' : 'businesses'}
              {queryText ? ` matching every keyword in "${queryText}"` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(queryText || selectedCategory !== 'All' || selectedCity !== 'All') && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
              >
                Reset Filters
              </button>
            )}
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#B45309]"
            >
              <PlusCircle className="h-4 w-4" />
              Add Your Business Free
            </Link>
          </div>
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/60"
              />
            ))}
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center">
            <Search className="mx-auto h-10 w-10 text-[#D97706]" />
            <h3 className="font-display mt-3 text-lg font-bold text-[#6B1D2F]">
              No matching businesses found
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#6B4E3D]">
              No live profile matched all words in{' '}
              {queryText ? `"${queryText}"` : 'your current filters'}. Try removing a
              keyword, switching city to &ldquo;All Cities&rdquo;, or register your
              own business for free.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-xl border border-[#DFC9A6] px-4 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
              >
                Show All Live Businesses
              </button>
              <Link
                to="/register"
                className="rounded-xl bg-[#6B1D2F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4A111F]"
              >
                Register Your Business
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {regularGridItems.map((item) => (
              <BusinessCard key={item.business.id} item={item} />
            ))}
          </div>
        )}

        {/* Promotional Note for Sponsored & Vacancies */}
        <div className="mt-10 rounded-2xl border border-[#DFC9A6] bg-[#FFF8EC] p-5 text-center">
          <p className="text-xs leading-relaxed text-[#4A2C22] sm:text-sm">
            <strong>Grow with Bhudev Business Group:</strong> Registered businesses can{' '}
            <Link to="/support" className="font-bold text-[#6B1D2F] underline hover:text-[#D97706]">
              Contact Support
            </Link>{' '}
            to list their business as a <strong>Sponsored Business</strong> on the front screen or
            to unlock <strong>Vacancy Posting</strong> under the{' '}
            <Link to="/vacancies" className="font-bold text-[#6B1D2F] underline hover:text-[#D97706]">
              Vacancies
            </Link>{' '}
            tab.
          </p>
        </div>
      </section>
    </div>
  );
}
