import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Send,
  LogIn,
  Building2,
  CheckCircle2,
  MessageSquare,
  Clock,
  ShieldCheck,
  Megaphone,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyBusinesses,
  fetchMySupportTickets,
  submitSupportTicket,
  markTicketResolvedByOwner,
} from '../services/backend';

const SUPPORT_TOPICS = [
  'Enable Sponsored Listing (Front Screen + Niche Top)',
  'Unlock Vacancy Posting (Configure Active Days)',
  'Both: Sponsored Listing + Vacancy Posting',
  'Profile / Approval / Technical Support',
];

export default function SupportPage() {
  const { user, openAuthModal } = useAuth();
  const [myBusinesses, setMyBusinesses] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedBizId, setSelectedBizId] = useState('');
  const [topic, setTopic] = useState(SUPPORT_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bizList, ticketList] = await Promise.all([
        fetchMyBusinesses(user.uid),
        fetchMySupportTickets(user.uid),
      ]);
      setMyBusinesses(bizList);
      if (bizList.length > 0 && !selectedBizId) {
        setSelectedBizId(bizList[0].id);
      }
      setTickets(ticketList);
    } finally {
      setLoading(false);
    }
  }, [user?.uid, selectedBizId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const biz = myBusinesses.find((b) => b.id === selectedBizId) || myBusinesses[0];
    if (!biz) {
      setErrorMsg('Please register a business first before submitting a support request.');
      return;
    }

    setSubmitting(true);
    try {
      await submitSupportTicket({ business: biz, topic, message }, user);
      setMessage('');
      setSuccessMsg(
        'Your request has been sent to the Admin Support desk. You will see the admin reply right below once answered.'
      );
      await loadData();
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit support request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkResolved = async (ticketId) => {
    await markTicketResolvedByOwner(ticketId);
    await loadData();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#DFC9A6] bg-[#FFF8EC] px-3 py-1 text-xs font-semibold text-[#6B1D2F]">
          <LifeBuoy className="h-3.5 w-3.5 text-[#D97706]" />
          Registered Business Support Desk
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#6B1D2F] sm:text-3xl">
          Contact Support
        </h1>
        <p className="mt-1 text-sm text-[#5C3D2E]">
          Exclusive support channel for registered Bhudev businesses to request{' '}
          <strong>Sponsored Listings</strong>, unlock <strong>Vacancy Posting</strong>, or get help
          from the admin team.
        </p>
      </div>

      {/* Helpful Highlights */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E8D7B9] bg-[#FFFBF2] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#6B1D2F]">
            <Megaphone className="h-4 w-4 text-[#D97706]" />
            Sponsored Business Listing
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5C3D2E]">
            Get featured prominently on the front screen and ranked first when community members
            search in your business niche.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8D7B9] bg-[#FFFBF2] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#6B1D2F]">
            <Briefcase className="h-4 w-4 text-[#D97706]" />
            Unlock Vacancy Posting
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#5C3D2E]">
            Request admin unlock for a set duration (in days) so you can list open jobs in your
            business under the Vacancies tab.
          </p>
        </div>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-[#E8D7B9] bg-white p-8 text-center shadow-xs">
          <ShieldCheck className="mx-auto h-12 w-12 text-[#D97706]" />
          <h2 className="font-display mt-3 text-xl font-bold text-[#6B1D2F]">
            Sign In Required
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#6B4E3D]">
            Contact Support is reserved for registered business accounts. Sign in to submit a
            request or view admin replies.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6B1D2F] px-6 py-2.5 text-sm font-semibold text-white"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </button>
        </div>
      ) : loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/60" />
      ) : myBusinesses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-8 text-center">
          <Building2 className="mx-auto h-12 w-12 text-[#D97706]" />
          <h2 className="font-display mt-3 text-xl font-bold text-[#6B1D2F]">
            Register Your Business First
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#6B4E3D]">
            The Support Form can only be submitted by registered businesses. Register your business
            for free first, then come right back here to request Sponsored status or Vacancy access.
          </p>
          <Link
            to="/register"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Register Your Business Free
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Support Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#E8D7B9] bg-white p-6 shadow-xs"
          >
            <h2 className="font-display text-xl font-bold text-[#6B1D2F]">
              Send Message to Admin
            </h2>

            {errorMsg && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                {successMsg}
              </div>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                  Select Your Registered Business *
                </label>
                <select
                  value={selectedBizId}
                  onChange={(e) => setSelectedBizId(e.target.value)}
                  className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                >
                  {myBusinesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.businessName} ({b.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                  Request Type *
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3.5 py-2.5 text-sm focus:border-[#D97706] focus:outline-none"
                >
                  {SUPPORT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                  Message / Requested Duration or Details *
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Please enable Sponsored Listing and unlock Vacancy Posting for 30 days for our business..."
                  className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] p-3.5 text-sm focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6B1D2F] to-[#8C263E] px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Submit Support Request'}
              </button>
            </div>
          </form>

          {/* My Tickets & Admin Replies */}
          <div>
            <h2 className="font-display mb-3 text-xl font-bold text-[#6B1D2F]">
              Your Support Requests &amp; Admin Replies ({tickets.length})
            </h2>

            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-6 text-center text-xs text-[#6B4E3D]">
                You haven&apos;t sent any support requests yet.
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-[#E8D7B9] bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#B45309]">
                          {t.businessName}
                        </span>
                        <h3 className="font-display text-base font-bold text-[#6B1D2F]">
                          {t.topic}
                        </h3>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          t.status === 'replied'
                            ? 'bg-emerald-50 text-emerald-700'
                            : t.status === 'resolved'
                            ? 'bg-stone-100 text-stone-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {t.status === 'replied'
                          ? 'Admin Replied'
                          : t.status === 'resolved'
                          ? 'Resolved'
                          : 'Awaiting Admin Reply'}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#3E2720]">
                      {t.message}
                    </p>

                    {t.adminReply && (
                      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                          <MessageSquare className="h-4 w-4 text-emerald-700" />
                          Admin Reply
                        </div>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-emerald-950">
                          {t.adminReply}
                        </p>
                      </div>
                    )}

                    {t.status !== 'resolved' && t.adminReply && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleMarkResolved(t.id)}
                          className="rounded-lg border border-[#DFC9A6] px-3 py-1.5 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
                        >
                          Mark as Resolved
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
