import { Link } from 'react-router-dom';
import {
  MapPin,
  BadgeCheck,
  MessageCircle,
  ArrowUpRight,
  Star,
  Sparkles,
  Megaphone,
} from 'lucide-react';
import HighlightedText from './HighlightedText';

export default function BusinessCard({ item }) {
  const { business, matchedIn, snippet, tokens } = item;
  const isSponsored = Boolean(business.sponsored);

  const whatsappUrl = business.whatsapp
    ? `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(
        `Namaste ${business.ownerName}, I found "${business.businessName}" on Bhudev Business Group and would like to connect.`
      )}`
    : null;

  return (
    <article
      className={`group flex flex-col justify-between rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isSponsored
          ? 'border-[#C89B3C] bg-gradient-to-b from-[#FFFBF0] to-white shadow-sm hover:border-[#D97706]'
          : 'border-[#E8D7B9] bg-white shadow-xs hover:border-[#D97706]/60'
      }`}
    >
      <div>
        <div className="flex items-start gap-3.5">
          <img
            src={business.logoUrl || '/images/brand-emblem.jpg'}
            alt={business.businessName}
            className="h-14 w-14 shrink-0 rounded-xl border border-[#E8D7B9] bg-[#FBF4E9] object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {isSponsored && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#6B1D2F] to-[#B45309] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase shadow-2xs">
                  <Megaphone className="h-3 w-3" />
                  Sponsored
                </span>
              )}
              {business.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                  Featured
                </span>
              )}
              {business.aadhaarVerified && (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                  title="Owner Name Verified via Aadhaar"
                >
                  <BadgeCheck className="h-3 w-3" />
                  Verified Owner
                </span>
              )}
            </div>

            <Link
              to={`/business/${business.id}`}
              className="font-display mt-1 block truncate text-lg font-bold text-[#6B1D2F] group-hover:text-[#D97706]"
            >
              <HighlightedText text={business.businessName} tokens={tokens} />
            </Link>

            <p className="text-xs font-medium text-[#6B4E3D]">
              By <HighlightedText text={business.ownerName} tokens={tokens} />
              {business.samajChapter ? ` • ${business.samajChapter}` : ''}
            </p>
          </div>
        </div>

        {/* Category + Location */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg bg-[#FBF4E9] px-2.5 py-1 font-semibold text-[#9A3412]">
            <HighlightedText text={business.category} tokens={tokens} />
          </span>
          {(business.city || business.area) && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#E8D7B9] px-2.5 py-1 font-medium text-[#4A2C22]">
              <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
              <HighlightedText
                text={[business.area, business.city].filter(Boolean).join(', ')}
                tokens={tokens}
              />
            </span>
          )}
        </div>

        {/* Tagline & Profile Snippet */}
        {business.tagline && (
          <p className="mt-3 text-sm font-medium text-[#2A1810]">
            <HighlightedText text={business.tagline} tokens={tokens} />
          </p>
        )}

        {snippet && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6B4E3D]">
            <HighlightedText text={snippet} tokens={tokens} />
          </p>
        )}

        {/* Services / Tags */}
        {business.services?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {business.services.slice(0, 4).map((srv, idx) => (
              <span
                key={idx}
                className="rounded-md bg-[#FAF5EE] px-2 py-0.5 text-[11px] font-medium text-[#5C3D2E]"
              >
                <HighlightedText text={srv} tokens={tokens} />
              </span>
            ))}
          </div>
        )}

        {/* Match explanation pill when searching */}
        {tokens.length > 0 && matchedIn.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50/80 px-2.5 py-1 text-[11px] text-[#92400E]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span>
              Matched in: <strong>{matchedIn.join(', ')}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-[#F3E7D3] pt-3.5">
        <Link
          to={`/business/${business.id}`}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#6B1D2F]/25 bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#6B1D2F] transition hover:bg-[#6B1D2F] hover:text-white"
        >
          View Full Profile
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
        )}
      </div>
    </article>
  );
}
