import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Edit3,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyBusinesses,
  updateExistingBusiness,
} from '../services/backend';
import BusinessForm from '../components/BusinessForm';

const STATUS_BADGES = {
  approved: {
    label: 'Live on Directory',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Pending Admin Vetting',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  changes_requested: {
    label: 'Changes Requested',
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
    icon: AlertTriangle,
  },
  rejected: {
    label: 'Rejected / Suspended',
    classes: 'bg-red-50 text-red-800 border-red-200',
    icon: XCircle,
  },
};

export default function MyBusinessPage() {
  const { user, approvalMode, openAuthModal } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingBiz, setEditingBiz] = useState(null);
  const [bannerMessage, setBannerMessage] = useState('');

  const loadMine = useCallback(async () => {
    if (!user?.uid) {
      setBusinesses([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchMyBusinesses(user.uid);
      setBusinesses(list);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  const handleSaveEdit = async (formData, aadhaarResult) => {
    const res = await updateExistingBusiness(
      editingBiz.id,
      formData,
      user,
      aadhaarResult
    );
    setEditingBiz(null);
    if (res.modeApplied === 'auto') {
      setBannerMessage(
        'Your changes are live immediately (Auto-Approve Mode).'
      );
    } else if (res.modeApplied === 'manual_draft') {
      setBannerMessage(
        'Edit submitted for admin review. Your existing live listing remains visible until approved.'
      );
    } else {
      setBannerMessage('Updated and submitted for admin approval.');
    }
    await loadMine();
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#6B1D2F]">
          My Businesses
        </h1>
        <p className="mt-2 text-sm text-[#6B4E3D]">
          Sign in to view your registered businesses, check vetting status, or edit profiles.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="mt-5 rounded-xl bg-[#6B1D2F] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (editingBiz) {
    const initialForEdit =
      editingBiz.hasPendingEdit && editingBiz.pendingDraft
        ? { ...editingBiz, ...editingBiz.pendingDraft }
        : editingBiz;

    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => setEditingBiz(null)}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B1D2F] hover:text-[#D97706]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Businesses
        </button>
        <h1 className="font-display mb-4 text-2xl font-extrabold text-[#6B1D2F]">
          Edit: {editingBiz.businessName}
        </h1>
        <BusinessForm
          initialData={initialForEdit}
          approvalMode={approvalMode}
          onSubmit={handleSaveEdit}
          isEditMode
          submitLabel={
            approvalMode === 'auto'
              ? 'Save & Update Live Profile'
              : 'Submit Edits for Approval'
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#6B1D2F] sm:text-3xl">
            My Registered Businesses
          </h1>
          <p className="mt-1 text-xs text-[#6B4E3D]">
            Current Site Mode:{' '}
            <strong>
              {approvalMode === 'auto'
                ? 'Auto-Approve (Unlimited instant edits)'
                : 'Manual Admin Approval (Edits require approval)'}
            </strong>
          </p>
        </div>

        <Link
          to="/register"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#B45309]"
        >
          <PlusCircle className="h-4 w-4" />
          Register Another Business
        </Link>
      </div>

      {bannerMessage && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {bannerMessage}
        </div>
      )}

      {loading ? (
        <div className="h-44 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/60" />
      ) : businesses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center">
          <h2 className="font-display text-lg font-bold text-[#6B1D2F]">
            You haven&apos;t registered a business yet
          </h2>
          <p className="mt-1 text-xs text-[#6B4E3D]">
            List your business for free and verify your owner name via Aadhaar in under 2 minutes.
          </p>
          <Link
            to="/register"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#6B1D2F] px-5 py-2.5 text-xs font-semibold text-white"
          >
            <PlusCircle className="h-4 w-4" />
            Register Business Free
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {businesses.map((biz) => {
            const badge = STATUS_BADGES[biz.status] || STATUS_BADGES.pending;
            const StatusIcon = badge.icon;

            return (
              <div
                key={biz.id}
                className="rounded-2xl border border-[#E8D7B9] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={biz.logoUrl || '/images/brand-emblem.jpg'}
                      alt={biz.businessName}
                      className="h-14 w-14 rounded-xl border border-[#E8D7B9] object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#6B1D2F]">
                          {biz.businessName}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {badge.label}
                        </span>
                        {biz.hasPendingEdit && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            <Clock className="h-3 w-3" />
                            Edit Pending Approval
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B4E3D]">
                        {biz.category} • {[biz.area, biz.city].filter(Boolean).join(', ')}
                      </p>
                      {biz.adminFeedback && (
                        <p className="mt-2 rounded-lg bg-orange-50 px-3 py-1.5 text-xs text-orange-900">
                          <strong>Admin Note:</strong> {biz.adminFeedback}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBiz(biz)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFC9A6] bg-[#FBF4E9] px-3.5 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#F3E5CE]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Profile
                    </button>

                    {biz.status === 'approved' && (
                      <Link
                        to={`/business/${biz.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B1D2F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4A111F]"
                      >
                        View Live
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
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
