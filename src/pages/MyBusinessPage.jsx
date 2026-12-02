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
  Briefcase,
  Lock,
  LifeBuoy,
  Trash2,
  Megaphone,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyBusinesses,
  fetchMyVacancies,
  fetchMySupportTickets,
  updateExistingBusiness,
  submitNewVacancy,
  closeVacancyByOwner,
  deleteVacancy,
  isBusinessVacancyAccessActive,
} from '../services/backend';
import BusinessForm from '../components/BusinessForm';
import { formatDateTime } from '../utils/dateFormat';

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

const VACANCY_BADGES = {
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  closed: 'bg-stone-100 text-stone-700 border-stone-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function MyBusinessPage() {
  const { user, approvalMode, openAuthModal } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [vacancies, setVacancies] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingBiz, setEditingBiz] = useState(null);
  const [bannerMessage, setBannerMessage] = useState('');

  // Inline vacancy posting state keyed by businessId
  const [postingForBizId, setPostingForBizId] = useState(null);
  const [vacForm, setVacForm] = useState({
    title: '',
    jobType: 'Full-time',
    workMode: 'On-site',
    city: '',
    area: '',
    experience: '',
    salary: '',
    skills: '',
    description: '',
    applyWhatsapp: '',
    applyEmail: '',
  });
  const [savingVacancy, setSavingVacancy] = useState(false);

  const loadMine = useCallback(async () => {
    if (!user?.uid) {
      setBusinesses([]);
      setVacancies([]);
      setTickets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bizList, vacList, ticketList] = await Promise.all([
        fetchMyBusinesses(user.uid),
        fetchMyVacancies(user.uid),
        fetchMySupportTickets(user.uid),
      ]);
      setBusinesses(bizList);
      setVacancies(vacList);
      setTickets(ticketList);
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
      setBannerMessage('Your changes are live immediately (Auto-Approve Mode).');
    } else if (res.modeApplied === 'manual_draft') {
      setBannerMessage(
        'Edit submitted for admin review. Your existing live listing remains visible until approved.'
      );
    } else {
      setBannerMessage('Updated and submitted for admin approval.');
    }
    await loadMine();
  };

  const openPostVacancyForm = (biz) => {
    setPostingForBizId(biz.id);
    setVacForm({
      title: '',
      jobType: 'Full-time',
      workMode: 'On-site',
      city: biz.city || '',
      area: biz.area || '',
      experience: '',
      salary: '',
      skills: '',
      description: '',
      applyWhatsapp: biz.whatsapp || '',
      applyEmail: biz.email || '',
    });
  };

  const handleCreateVacancy = async (e, biz) => {
    e.preventDefault();
    setSavingVacancy(true);
    setBannerMessage('');
    try {
      await submitNewVacancy(vacForm, biz, user);
      setPostingForBizId(null);
      setBannerMessage(
        'Vacancy published live! It is now visible on the Vacancies tab.'
      );
      await loadMine();
    } catch (err) {
      setBannerMessage(err.message || 'Could not post vacancy.');
    } finally {
      setSavingVacancy(false);
    }
  };

  const handleCloseVacancy = async (vacancyId) => {
    await closeVacancyByOwner(vacancyId, user);
    setBannerMessage('Vacancy marked as filled/closed and removed from the public Vacancies tab.');
    await loadMine();
  };

  const handleDeleteVacancy = async (vacancyId) => {
    await deleteVacancy(vacancyId);
    setBannerMessage('Vacancy deleted.');
    await loadMine();
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#6B1D2F]">
          My Businesses
        </h1>
        <p className="mt-2 text-sm text-[#6B4E3D]">
          Sign in to view your registered businesses, manage vacancies, or check admin replies.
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

  const repliedTickets = tickets.filter((t) => t.adminReply && t.status !== 'resolved');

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

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/support"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFC9A6] bg-white px-4 py-2.5 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
          >
            <LifeBuoy className="h-4 w-4 text-[#D97706]" />
            Contact Support
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#B45309]"
          >
            <PlusCircle className="h-4 w-4" />
            Register Another Business
          </Link>
        </div>
      </div>

      {repliedTickets.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950">
          <div className="flex items-center gap-2 font-semibold">
            <MessageSquare className="h-4 w-4 text-emerald-700" />
            You have {repliedTickets.length} admin{' '}
            {repliedTickets.length === 1 ? 'reply' : 'replies'} on your support request(s).
          </div>
          <Link
            to="/support"
            className="font-bold text-emerald-800 underline hover:text-emerald-950"
          >
            View Admin Reply &rarr;
          </Link>
        </div>
      )}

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
        <div className="space-y-6">
          {businesses.map((biz) => {
            const badge = STATUS_BADGES[biz.status] || STATUS_BADGES.pending;
            const StatusIcon = badge.icon;
            const vacancyUnlocked = isBusinessVacancyAccessActive(biz);
            const bizVacancies = vacancies.filter((v) => v.businessId === biz.id);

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
                        {biz.sponsored && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#6B1D2F] to-[#B45309] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                            <Megaphone className="h-3 w-3" />
                            Sponsored
                          </span>
                        )}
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
                      <p className="mt-1 text-[11px] text-[#8C6D5A]">
                        Registered: <strong>{formatDateTime(biz.createdAt)}</strong>
                        {biz.approvedAt && (
                          <>
                            {' '}• Approved: <strong>{formatDateTime(biz.approvedAt)}</strong>
                          </>
                        )}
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

                {/* Business Vacancies Sub-Section */}
                {biz.status === 'approved' && (
                  <div className="mt-5 border-t border-[#F3E7D3] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-[#D97706]" />
                        <h3 className="text-sm font-bold text-[#6B1D2F]">
                          Vacancies for {biz.businessName}
                        </h3>
                        {vacancyUnlocked && biz.vacanciesExpiresAt && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Unlocked until{' '}
                            {new Date(biz.vacanciesExpiresAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      {vacancyUnlocked ? (
                        <button
                          type="button"
                          onClick={() =>
                            postingForBizId === biz.id
                              ? setPostingForBizId(null)
                              : openPostVacancyForm(biz)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B45309]"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          {postingForBizId === biz.id ? 'Cancel' : 'Post New Vacancy'}
                        </button>
                      ) : (
                        <Link
                          to="/support"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFC9A6] bg-[#FFF8EC] px-3.5 py-1.5 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]"
                        >
                          <Lock className="h-3.5 w-3.5 text-[#D97706]" />
                          Contact Support to Unlock Vacancies
                        </Link>
                      )}
                    </div>

                    {!vacancyUnlocked && (
                      <p className="mt-2 text-xs text-[#6B4E3D]">
                        Vacancy posting is currently locked. Use{' '}
                        <Link to="/support" className="font-semibold text-[#6B1D2F] underline">
                          Contact Support
                        </Link>{' '}
                        to request Admin unlock for Vacancy Posting or Sponsored Listing.
                      </p>
                    )}

                    {/* Post Vacancy Form */}
                    {vacancyUnlocked && postingForBizId === biz.id && (
                      <form
                        onSubmit={(e) => handleCreateVacancy(e, biz)}
                        className="mt-4 space-y-3 rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] p-4"
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Job Title *
                            </label>
                            <input
                              type="text"
                              required
                              value={vacForm.title}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, title: e.target.value }))
                              }
                              placeholder="e.g. Junior React Developer / Accountant"
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs focus:border-[#D97706] focus:outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                                Job Type
                              </label>
                              <select
                                value={vacForm.jobType}
                                onChange={(e) =>
                                  setVacForm((p) => ({ ...p, jobType: e.target.value }))
                                }
                                className="w-full rounded-xl border border-[#DFC9A6] bg-white px-2.5 py-2 text-xs"
                              >
                                <option>Full-time</option>
                                <option>Part-time</option>
                                <option>Internship</option>
                                <option>Contract</option>
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                                Work Mode
                              </label>
                              <select
                                value={vacForm.workMode}
                                onChange={(e) =>
                                  setVacForm((p) => ({ ...p, workMode: e.target.value }))
                                }
                                className="w-full rounded-xl border border-[#DFC9A6] bg-white px-2.5 py-2 text-xs"
                              >
                                <option>On-site</option>
                                <option>Hybrid</option>
                                <option>Remote</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              City *
                            </label>
                            <input
                              type="text"
                              required
                              value={vacForm.city}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, city: e.target.value }))
                              }
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Area / Locality
                            </label>
                            <input
                              type="text"
                              value={vacForm.area}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, area: e.target.value }))
                              }
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Experience Required
                            </label>
                            <input
                              type="text"
                              value={vacForm.experience}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, experience: e.target.value }))
                              }
                              placeholder="e.g. Fresher / 1-3 years"
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Salary / Stipend (Optional)
                            </label>
                            <input
                              type="text"
                              value={vacForm.salary}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, salary: e.target.value }))
                              }
                              placeholder="e.g. 20,000 - 30,000 / month"
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Apply WhatsApp (with country code)
                            </label>
                            <input
                              type="tel"
                              value={vacForm.applyWhatsapp}
                              onChange={(e) =>
                                setVacForm((p) => ({
                                  ...p,
                                  applyWhatsapp: e.target.value,
                                }))
                              }
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Apply Email
                            </label>
                            <input
                              type="email"
                              value={vacForm.applyEmail}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, applyEmail: e.target.value }))
                              }
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Skills / Keywords (Comma-separated)
                            </label>
                            <input
                              type="text"
                              value={vacForm.skills}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, skills: e.target.value }))
                              }
                              placeholder="e.g. Tally, GST, Excel, Communication"
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                              Job Description *
                            </label>
                            <textarea
                              rows={3}
                              required
                              value={vacForm.description}
                              onChange={(e) =>
                                setVacForm((p) => ({ ...p, description: e.target.value }))
                              }
                              placeholder="Describe responsibilities, timings, and qualifications..."
                              className="w-full rounded-xl border border-[#DFC9A6] bg-white p-3 text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setPostingForBizId(null)}
                            className="rounded-xl border border-[#DFC9A6] px-4 py-2 text-xs font-semibold text-[#4A2C22]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingVacancy}
                            className="rounded-xl bg-[#6B1D2F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4A111F] disabled:opacity-50"
                          >
                            {savingVacancy ? 'Publishing...' : 'Publish Vacancy Live'}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* List of Posted Vacancies */}
                    {bizVacancies.length > 0 && (
                      <div className="mt-3 space-y-2.5">
                        {bizVacancies.map((vac) => (
                          <div
                            key={vac.id}
                            className="flex flex-col justify-between gap-2 rounded-xl border border-[#E8D7B9] bg-[#FFFDF9] p-3 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#6B1D2F] text-xs sm:text-sm">
                                  {vac.title}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    VACANCY_BADGES[vac.status] || VACANCY_BADGES.pending
                                  }`}
                                >
                                  {vac.status === 'approved'
                                    ? 'Live on Vacancies Tab'
                                    : vac.status === 'closed'
                                    ? 'Closed (Filled)'
                                    : vac.status}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[#6B4E3D]">
                                {vac.jobType} • {vac.workMode} • {vac.city}
                                {vac.expiresAt && vac.status === 'approved'
                                  ? ` • Live until ${new Date(vac.expiresAt).toLocaleDateString()}`
                                  : ''}
                              </p>
                              {vac.adminFeedback && (
                                <p className="mt-1 text-[11px] text-orange-800">
                                  Admin Note: {vac.adminFeedback}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {vac.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => handleCloseVacancy(vac.id)}
                                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                                >
                                  Close / Mark Filled
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteVacancy(vac.id)}
                                className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                                title="Delete vacancy"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
