import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Star,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  Eye,
  Database,
  Megaphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchAllBusinessesForAdmin,
  fetchPrivateVettingRecord,
  approveBusiness,
  requestBusinessChanges,
  rejectOrSuspendBusiness,
  toggleFeaturedBusiness,
  toggleSponsoredBusiness,
  setApprovalMode,
  seedSampleDataToFirebase,
} from '../services/backend';
import { isFirebaseConfigured } from '../services/firebaseClient';

export default function AdminPage() {
  const { user, approvalMode, setApprovalModeState, openAuthModal } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('review'); // 'review' | 'approved' | 'rejected'
  const [feedbackMap, setFeedbackMap] = useState({});
  const [privateCardMap, setPrivateCardMap] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  const loadAll = useCallback(async () => {
    if (!user?.isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchAllBusinessesForAdmin();
      setBusinesses(list);
    } finally {
      setLoading(false);
    }
  }, [user?.isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleMode = async () => {
    const nextMode = approvalMode === 'auto' ? 'manual' : 'auto';
    await setApprovalMode(nextMode, user);
    setApprovalModeState(nextMode);
    setStatusMessage(
      nextMode === 'auto'
        ? 'Switched to Auto-Approve Mode: Verified owners publish & edit instantly.'
        : 'Switched to Manual Approval Mode: New listings & edits require admin approval.'
    );
  };

  const handleApprove = async (id) => {
    await approveBusiness(id);
    setStatusMessage('Business approved and published to live directory.');
    await loadAll();
  };

  const handleRequestChanges = async (id) => {
    const note = feedbackMap[id] || 'Please update your profile details and resubmit.';
    await requestBusinessChanges(id, note);
    setStatusMessage('Sent change request to the business owner.');
    await loadAll();
  };

  const handleReject = async (id) => {
    const note = feedbackMap[id] || 'Listing rejected by admin.';
    await rejectOrSuspendBusiness(id, note);
    setStatusMessage('Listing rejected/removed from live directory.');
    await loadAll();
  };

  const handleToggleFeatured = async (biz) => {
    await toggleFeaturedBusiness(biz.id, !biz.featured);
    await loadAll();
  };

  const handleSetSponsored = async (biz, sponsored) => {
    await toggleSponsoredBusiness(biz.id, sponsored, user);
    setStatusMessage(
      sponsored
        ? `"${biz.businessName}" is now marked as Sponsored.`
        : `"${biz.businessName}" set back to Standard listing.`
    );
    await loadAll();
  };

  const handleInspectPrivateCard = async (id) => {
    const data = await fetchPrivateVettingRecord(id);
    setPrivateCardMap((prev) => ({ ...prev, [id]: data || { none: true } }));
  };

  const handleSeedFirebase = async () => {
    const count = await seedSampleDataToFirebase(user);
    setStatusMessage(`Seeded ${count} sample businesses into Firestore.`);
    await loadAll();
  };

  if (!user || !user.isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-[#6B1D2F]" />
        <h1 className="font-display mt-3 text-2xl font-bold text-[#6B1D2F]">
          Admin Vetting Portal
        </h1>
        <p className="mt-2 text-sm text-[#6B4E3D]">
          Please sign in with an authorized Admin account to manage approval modes and vet
          submissions.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="mt-5 rounded-xl bg-[#6B1D2F] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Sign In as Admin
        </button>
      </div>
    );
  }

  const reviewQueue = businesses.filter(
    (b) => b.status === 'pending' || b.status === 'changes_requested' || b.hasPendingEdit
  );
  const approvedList = businesses.filter((b) => b.status === 'approved');
  const rejectedList = businesses.filter((b) => b.status === 'rejected');

  const activeList =
    tab === 'review' ? reviewQueue : tab === 'approved' ? approvedList : rejectedList;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#6B1D2F] sm:text-3xl">
            Admin Vetting &amp; Mode Control
          </h1>
          <p className="mt-1 text-xs text-[#6B4E3D]">
            Control how registrations &amp; edits go live and review community submissions.
          </p>
        </div>

        {isFirebaseConfigured && businesses.length === 0 && (
          <button
            type="button"
            onClick={handleSeedFirebase}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DFC9A6] bg-white px-4 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
          >
            <Database className="h-4 w-4 text-[#D97706]" />
            Seed Sample Businesses to Firestore
          </button>
        )}
      </div>

      {/* Mode Switcher Card */}
      <div className="mb-6 rounded-2xl border-2 border-[#C89B3C]/60 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-[11px] font-bold tracking-wider text-[#B45309] uppercase">
              Global Website Approval Mode
            </span>
            <h2 className="font-display mt-0.5 text-xl font-bold text-[#6B1D2F]">
              {approvalMode === 'auto'
                ? 'Auto-Approve Mode (Unlimited Instant Edits)'
                : 'Manual Approval Mode (New & Edits Require Admin Approval)'}
            </h2>
            <p className="mt-1 text-xs text-[#6B4E3D]">
              {approvalMode === 'auto'
                ? 'Aadhaar-verified owners go live immediately upon registration and can edit anytime.'
                : 'New registrations and edits to live profiles enter the review queue below before going live.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleMode}
            className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm transition ${
              approvalMode === 'auto'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-[#6B1D2F] hover:bg-[#4A111F]'
            }`}
          >
            {approvalMode === 'auto' ? (
              <ToggleRight className="h-5 w-5" />
            ) : (
              <ToggleLeft className="h-5 w-5" />
            )}
            Switch to {approvalMode === 'auto' ? 'Manual Approval' : 'Auto-Approve'}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {statusMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('review')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'review'
              ? 'bg-[#6B1D2F] text-white'
              : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
          }`}
        >
          Needs Review ({reviewQueue.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('approved')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'approved'
              ? 'bg-[#6B1D2F] text-white'
              : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
          }`}
        >
          Approved Live ({approvedList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('rejected')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'rejected'
              ? 'bg-[#6B1D2F] text-white'
              : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
          }`}
        >
          Rejected / Suspended ({rejectedList.length})
        </button>
      </div>

      {/* Queue List */}
      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/60" />
      ) : activeList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center text-sm text-[#6B4E3D]">
          No businesses in this queue right now.
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((biz) => {
            const draft = biz.hasPendingEdit ? biz.pendingDraft : null;
            const displayBiz = draft ? { ...biz, ...draft } : biz;
            const privateRecord = privateCardMap[biz.id];

            return (
              <div
                key={biz.id}
                className="rounded-2xl border border-[#E8D7B9] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-[#6B1D2F]">
                        {displayBiz.businessName}
                      </h3>
                      {draft && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          Pending Edit Review
                        </span>
                      )}
                      {biz.aadhaarVerified ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          Aadhaar OCR Verified ({biz.aadhaarVerification?.confidence || 95}%)
                        </span>
                      ) : (
                        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800">
                          Manual Aadhaar Check Needed
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#4A2C22]">
                      <strong>Owner:</strong> {displayBiz.ownerName} •{' '}
                      <strong>Category:</strong> {displayBiz.category} •{' '}
                      <strong>City:</strong> {displayBiz.area}, {displayBiz.city}
                    </p>
                    <p className="text-xs text-[#6B4E3D]">{displayBiz.description}</p>
                    <p className="text-[11px] text-[#8C6D5A]">
                      <strong>WhatsApp:</strong> {displayBiz.whatsapp} •{' '}
                      <strong>Services:</strong> {(displayBiz.services || []).join(', ')}
                    </p>

                    {!biz.aadhaarVerified && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleInspectPrivateCard(biz.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFC9A6] bg-[#FBF4E9] px-3 py-1.5 text-xs font-semibold text-[#6B1D2F]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect Submitted Verification Image
                        </button>

                        {privateRecord && (
                          <div className="mt-2 rounded-xl border border-[#E8D7B9] bg-[#FFFDF9] p-3">
                            {privateRecord.submittedImage ? (
                              <img
                                src={privateRecord.submittedImage}
                                alt="Submitted Aadhaar for manual review"
                                className="max-h-56 rounded-lg border border-[#DFC9A6]"
                              />
                            ) : (
                              <p className="text-xs text-[#6B4E3D]">
                                No private image attached.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Admin Controls */}
                  <div className="flex w-full flex-col gap-2.5 lg:w-72">
                    <input
                      type="text"
                      value={feedbackMap[biz.id] || ''}
                      onChange={(e) =>
                        setFeedbackMap((prev) => ({
                          ...prev,
                          [biz.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional note for owner (if requesting changes)"
                      className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] px-3 py-2 text-xs focus:border-[#D97706] focus:outline-none"
                    />

                    <div className="flex flex-wrap gap-2">
                      {(biz.status !== 'approved' || biz.hasPendingEdit) && (
                        <button
                          type="button"
                          onClick={() => handleApprove(biz.id)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Publish
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRequestChanges(biz.id)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Request Edit
                      </button>

                      {biz.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleReject(biz.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Suspend
                        </button>
                      )}
                    </div>

                    {biz.status === 'approved' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 rounded-xl border border-[#E8D7B9] bg-[#FFFBF2] px-3 py-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-bold text-[#6B1D2F]">
                            <Megaphone className="h-3.5 w-3.5 text-[#D97706]" />
                            Tier:
                          </span>
                          <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[#4A2C22]">
                            <input
                              type="radio"
                              name={`sponsored-admin-${biz.id}`}
                              checked={!biz.sponsored}
                              onChange={() => handleSetSponsored(biz, false)}
                              className="h-3.5 w-3.5 accent-[#6B1D2F]"
                            />
                            Standard
                          </label>
                          <label className="flex cursor-pointer items-center gap-1.5 font-bold text-[#9A3412]">
                            <input
                              type="radio"
                              name={`sponsored-admin-${biz.id}`}
                              checked={Boolean(biz.sponsored)}
                              onChange={() => handleSetSponsored(biz, true)}
                              className="h-3.5 w-3.5 accent-[#D97706]"
                            />
                            Sponsored
                          </label>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(biz)}
                            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                              biz.featured
                                ? 'border-amber-300 bg-amber-100 text-amber-900'
                                : 'border-[#E8D7B9] bg-white text-[#4A2C22]'
                            }`}
                          >
                            <Star className="h-3.5 w-3.5" />
                            {biz.featured ? 'Featured' : 'Feature'}
                          </button>
                          <Link
                            to={`/business/${biz.id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E8D7B9] px-3 py-1.5 text-xs font-semibold text-[#6B1D2F]"
                          >
                            View
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
