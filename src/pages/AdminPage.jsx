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
  Briefcase,
  LifeBuoy,
  Clock,
  Send,
  Download,
  Upload,
  FileSpreadsheet,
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
  setBusinessVacancyAccess,
  isBusinessVacancyAccessActive,
  setApprovalMode,
  seedSampleDataToFirebase,
  restoreBusinessesFromBackup,
  fetchAllVacanciesForAdmin,
  approveVacancy,
  rejectOrDisableVacancy,
  fetchAllSupportTicketsForAdmin,
  replyToSupportTicket,
} from '../services/backend';
import { isFirebaseConfigured } from '../services/firebaseClient';
import { formatDateTime } from '../utils/dateFormat';
import {
  exportBusinessesToExcel,
  parseBusinessesFromExcelFile,
} from '../utils/excelBackup';

export default function AdminPage() {
  const { user, approvalMode, setApprovalModeState, openAuthModal } = useAuth();
  const [section, setSection] = useState('businesses'); // 'businesses' | 'vacancies' | 'support'

  const [businesses, setBusinesses] = useState([]);
  const [vacancies, setVacancies] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState('review'); // businesses subtab: 'review' | 'approved' | 'rejected'
  const [vacTab, setVacTab] = useState('approved'); // vacancies subtab: 'approved' | 'pending' | 'other'
  const [supTab, setSupTab] = useState('open'); // support subtab: 'open' | 'replied' | 'resolved'

  const [feedbackMap, setFeedbackMap] = useState({});
  const [privateCardMap, setPrivateCardMap] = useState({});
  const [bizDaysMap, setBizDaysMap] = useState({});
  const [vacDaysMap, setVacDaysMap] = useState({});
  const [replyMap, setReplyMap] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  const loadAll = useCallback(async () => {
    if (!user?.isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [bizList, vacList, ticketList] = await Promise.all([
        fetchAllBusinessesForAdmin(),
        fetchAllVacanciesForAdmin(),
        fetchAllSupportTicketsForAdmin(),
      ]);
      setBusinesses(bizList);
      setVacancies(vacList);
      setTickets(ticketList);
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

  const handleSetVacancyAccess = async (biz, enabled) => {
    const days = bizDaysMap[biz.id] ?? biz.vacanciesDurationDays ?? 30;
    await setBusinessVacancyAccess(biz.id, enabled, days, user);
    setStatusMessage(
      enabled
        ? `Unlocked Vacancy Posting for "${biz.businessName}" for ${days} days.`
        : `Locked Vacancy Posting for "${biz.businessName}".`
    );
    await loadAll();
  };

  const handleApproveVacancy = async (vac) => {
    const days = vacDaysMap[vac.id] ?? vac.durationDays ?? 30;
    await approveVacancy(vac.id, days, user);
    setStatusMessage(
      `Vacancy "${vac.title}" is now LIVE on the Vacancies tab for ${days} days.`
    );
    await loadAll();
  };

  const handleDisableVacancy = async (vac) => {
    const note = feedbackMap[vac.id] || 'Disabled by admin.';
    await rejectOrDisableVacancy(vac.id, note, user);
    setStatusMessage(`Vacancy "${vac.title}" disabled/removed from public tab.`);
    await loadAll();
  };

  const handleSendSupportReply = async (ticket, nextStatus = 'replied') => {
    const replyText = replyMap[ticket.id] || '';
    if (!replyText.trim()) return;
    await replyToSupportTicket(ticket.id, replyText, nextStatus, user);
    setReplyMap((prev) => ({ ...prev, [ticket.id]: '' }));
    setStatusMessage(`Reply sent to ${ticket.businessName}.`);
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

  const [restoringBackup, setRestoringBackup] = useState(false);

  const handleDownloadBackup = () => {
    if (!user?.isAdmin) return;
    exportBusinessesToExcel(businesses);
    setStatusMessage(
      `Downloaded Excel backup with ${businesses.length} business(es) (1 row per business, all fields in separate columns).`
    );
  };

  const handleRestoreBackup = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user?.isAdmin) return;
    setRestoringBackup(true);
    setStatusMessage('');
    try {
      const records = await parseBusinessesFromExcelFile(file, user.uid);
      const count = await restoreBusinessesFromBackup(records, user);
      setStatusMessage(
        `Restored ${count} business(es) from Excel backup into the live database.`
      );
      await loadAll();
    } catch (err) {
      setStatusMessage(`Restore failed: ${err.message || 'Invalid backup file'}`);
    } finally {
      setRestoringBackup(false);
    }
  };

  if (!user || !user.isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-[#6B1D2F]" />
        <h1 className="font-display mt-3 text-2xl font-bold text-[#6B1D2F]">
          Admin Vetting Portal
        </h1>
        <p className="mt-2 text-sm text-[#6B4E3D]">
          Please sign in with an authorized Admin account to manage approval modes, vacancies,
          and support requests.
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

  const sortLatestFirst = (list, primaryKey = 'createdAt') =>
    [...list].sort((a, b) =>
      (b[primaryKey] || b.updatedAt || b.createdAt || '').localeCompare(
        a[primaryKey] || a.updatedAt || a.createdAt || ''
      )
    );

  const reviewQueue = sortLatestFirst(
    businesses.filter(
      (b) => b.status === 'pending' || b.status === 'changes_requested' || b.hasPendingEdit
    ),
    'updatedAt'
  );
  const approvedList = sortLatestFirst(
    businesses.filter((b) => b.status === 'approved'),
    'approvedAt'
  );
  const rejectedList = sortLatestFirst(
    businesses.filter((b) => b.status === 'rejected'),
    'updatedAt'
  );
  const activeBizList =
    tab === 'review' ? reviewQueue : tab === 'approved' ? approvedList : rejectedList;

  const pendingVacancies = vacancies.filter((v) => v.status === 'pending');
  const approvedVacancies = vacancies.filter((v) => v.status === 'approved');
  const otherVacancies = vacancies.filter(
    (v) => v.status === 'closed' || v.status === 'rejected'
  );
  const activeVacList =
    vacTab === 'pending'
      ? pendingVacancies
      : vacTab === 'approved'
      ? approvedVacancies
      : otherVacancies;

  const openTickets = tickets.filter((t) => t.status === 'open');
  const repliedTickets = tickets.filter((t) => t.status === 'replied');
  const resolvedTickets = tickets.filter((t) => t.status === 'resolved');
  const activeTicketList =
    supTab === 'open' ? openTickets : supTab === 'replied' ? repliedTickets : resolvedTickets;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#6B1D2F] sm:text-3xl">
            Admin Vetting &amp; Control Center
          </h1>
          <p className="mt-1 text-xs text-[#6B4E3D]">
            Manage business approvals, Sponsored listings, Vacancy posting windows, and Support
            tickets.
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

      {/* Top-Level Admin Section Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#E8D7B9] pb-3">
        <button
          type="button"
          onClick={() => setSection('businesses')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            section === 'businesses'
              ? 'bg-[#6B1D2F] text-white shadow-xs'
              : 'border border-[#E8D7B9] bg-white text-[#4A2C22] hover:bg-[#FBF4E9]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Businesses ({businesses.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('vacancies')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            section === 'vacancies'
              ? 'bg-[#6B1D2F] text-white shadow-xs'
              : 'border border-[#E8D7B9] bg-white text-[#4A2C22] hover:bg-[#FBF4E9]'
          }`}
        >
          <Briefcase className="h-4 w-4" />
          Vacancies ({vacancies.length})
          {pendingVacancies.length > 0 && (
            <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] text-[#2A1810]">
              {pendingVacancies.length} new
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSection('support')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            section === 'support'
              ? 'bg-[#6B1D2F] text-white shadow-xs'
              : 'border border-[#E8D7B9] bg-white text-[#4A2C22] hover:bg-[#FBF4E9]'
          }`}
        >
          <LifeBuoy className="h-4 w-4" />
          Support ({tickets.length})
          {openTickets.length > 0 && (
            <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] text-[#2A1810]">
              {openTickets.length} open
            </span>
          )}
        </button>
      </div>

      {statusMessage && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {statusMessage}
        </div>
      )}

      {/* ============================================================
          SECTION 1: BUSINESSES
         ============================================================ */}
      {section === 'businesses' && (
        <>
          {/* Admin-Only Excel Database Backup & Restore */}
          <div className="mb-6 rounded-2xl border border-[#DFC9A6] bg-[#FFFBF2] p-4 shadow-2xs">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6B1D2F] text-white">
                  <FileSpreadsheet className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-[#6B1D2F]">
                    Admin Database Backup &amp; Restore (Excel .xlsx)
                  </h2>
                  <p className="text-xs text-[#6B4E3D]">
                    Download all {businesses.length} business records as a restore-ready Excel
                    sheet (1 row per business, every field in its own column). Re-upload anytime to
                    restore all businesses.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  disabled={businesses.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Excel Backup
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#6B1D2F] bg-white px-4 py-2 text-xs font-semibold text-[#6B1D2F] hover:bg-[#FBF4E9]">
                  <Upload className="h-3.5 w-3.5" />
                  {restoringBackup ? 'Restoring...' : 'Restore from Excel'}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    disabled={restoringBackup}
                    onChange={handleRestoreBackup}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('review')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'review'
                  ? 'bg-[#D97706] text-white'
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
                  ? 'bg-[#D97706] text-white'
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
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Rejected / Suspended ({rejectedList.length})
            </button>
          </div>

          {loading ? (
            <div className="h-44 animate-pulse rounded-2xl border border-[#E8D7B9] bg-[#FBF4E9]/60" />
          ) : activeBizList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center text-sm text-[#6B4E3D]">
              No businesses in this queue right now.
            </div>
          ) : (
            <div className="space-y-4">
              {activeBizList.map((biz) => {
                const draft = biz.hasPendingEdit ? biz.pendingDraft : null;
                const displayBiz = draft ? { ...biz, ...draft } : biz;
                const privateRecord = privateCardMap[biz.id];
                const vacActive = isBusinessVacancyAccessActive(biz);
                const daysValue = bizDaysMap[biz.id] ?? biz.vacanciesDurationDays ?? 30;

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
                          {biz.sponsored && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#6B1D2F] to-[#B45309] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase">
                              <Megaphone className="h-3 w-3" />
                              Sponsored
                            </span>
                          )}
                          {vacActive && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              <Briefcase className="h-3 w-3" />
                              Vacancies Unlocked ({biz.vacanciesDurationDays || 30}d)
                            </span>
                          )}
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

                        <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-[#FAF5EE] px-2.5 py-1.5 text-[11px] text-[#5C3D2E]">
                          <span>
                            <strong>Registered:</strong> {formatDateTime(biz.createdAt)}
                          </span>
                          {biz.approvedAt && (
                            <span>
                              <strong>Approved:</strong> {formatDateTime(biz.approvedAt)}
                            </span>
                          )}
                          <span>
                            <strong>Updated:</strong> {formatDateTime(biz.updatedAt)}
                          </span>
                        </div>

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
                      <div className="flex w-full flex-col gap-2.5 lg:w-80">
                        <input
                          type="text"
                          value={feedbackMap[biz.id] || ''}
                          onChange={(e) =>
                            setFeedbackMap((prev) => ({
                              ...prev,
                              [biz.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional note for owner"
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
                            {/* Sponsored Radio */}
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

                            {/* Vacancy Unlock Radio + Days */}
                            <div className="space-y-1.5 rounded-xl border border-[#E8D7B9] bg-[#FFFBF2] px-3 py-2 text-xs">
                              <div className="flex items-center gap-3">
                                <span className="inline-flex items-center gap-1 font-bold text-[#6B1D2F]">
                                  <Briefcase className="h-3.5 w-3.5 text-[#D97706]" />
                                  Vacancies:
                                </span>
                                <label className="flex cursor-pointer items-center gap-1 font-medium text-[#4A2C22]">
                                  <input
                                    type="radio"
                                    name={`vac-unlock-admin-${biz.id}`}
                                    checked={!vacActive}
                                    onChange={() => handleSetVacancyAccess(biz, false)}
                                    className="h-3.5 w-3.5 accent-[#6B1D2F]"
                                  />
                                  Locked
                                </label>
                                <label className="flex cursor-pointer items-center gap-1 font-bold text-emerald-800">
                                  <input
                                    type="radio"
                                    name={`vac-unlock-admin-${biz.id}`}
                                    checked={vacActive}
                                    onChange={() => handleSetVacancyAccess(biz, true)}
                                    className="h-3.5 w-3.5 accent-emerald-600"
                                  />
                                  Unlocked
                                </label>
                              </div>
                              <div className="flex items-center gap-2">
                                <Clock className="h-3 w-3 text-[#D97706]" />
                                <input
                                  type="number"
                                  min={1}
                                  max={3650}
                                  value={daysValue}
                                  onChange={(e) =>
                                    setBizDaysMap((prev) => ({
                                      ...prev,
                                      [biz.id]: Number(e.target.value) || 30,
                                    }))
                                  }
                                  className="w-16 rounded-lg border border-[#DFC9A6] bg-white px-2 py-0.5 text-xs font-semibold"
                                />
                                <span className="text-[11px] text-[#6B4E3D]">days</span>
                                <button
                                  type="button"
                                  onClick={() => handleSetVacancyAccess(biz, true)}
                                  className="ml-auto rounded-lg bg-[#6B1D2F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#4A111F]"
                                >
                                  Set Days
                                </button>
                              </div>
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
        </>
      )}

      {/* ============================================================
          SECTION 2: VACANCIES APPROVAL & DURATION
         ============================================================ */}
      {section === 'vacancies' && (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setVacTab('pending')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                vacTab === 'pending'
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Pending Approval ({pendingVacancies.length})
            </button>
            <button
              type="button"
              onClick={() => setVacTab('approved')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                vacTab === 'approved'
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Live on Vacancies Tab ({approvedVacancies.length})
            </button>
            <button
              type="button"
              onClick={() => setVacTab('other')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                vacTab === 'other'
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Closed / Disabled ({otherVacancies.length})
            </button>
          </div>

          {activeVacList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center text-sm text-[#6B4E3D]">
              No vacancies in this tab right now.
            </div>
          ) : (
            <div className="space-y-4">
              {activeVacList.map((vac) => {
                const daysVal = vacDaysMap[vac.id] ?? vac.durationDays ?? 30;
                return (
                  <div
                    key={vac.id}
                    className="rounded-2xl border border-[#E8D7B9] bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row">
                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-[#6B1D2F]">
                            {vac.title}
                          </h3>
                          <span className="rounded-full bg-[#FBF4E9] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412]">
                            {vac.jobType} • {vac.workMode}
                          </span>
                          <span className="rounded-full border border-[#E8D7B9] px-2.5 py-0.5 text-[11px] font-semibold">
                            {vac.status}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#4A2C22]">
                          Business: {vac.businessName} • Location: {vac.area}, {vac.city}
                          {vac.salary ? ` • Salary: ${vac.salary}` : ''}
                        </p>
                        <p className="text-xs text-[#6B4E3D]">{vac.description}</p>
                        {vac.expiresAt && vac.status === 'approved' && (
                          <p className="text-[11px] font-semibold text-emerald-700">
                            Expires: {new Date(vac.expiresAt).toLocaleDateString()} (
                            {vac.durationDays} days configured)
                          </p>
                        )}
                      </div>

                      <div className="flex w-full flex-col gap-2.5 lg:w-72">
                        <div className="flex items-center gap-2 rounded-xl border border-[#E8D7B9] bg-[#FFFBF2] px-3 py-2 text-xs">
                          <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                          <span className="font-semibold text-[#4A2C22]">Live Days:</span>
                          <input
                            type="number"
                            min={1}
                            max={3650}
                            value={daysVal}
                            onChange={(e) =>
                              setVacDaysMap((prev) => ({
                                ...prev,
                                [vac.id]: Number(e.target.value) || 30,
                              }))
                            }
                            className="w-16 rounded-lg border border-[#DFC9A6] bg-white px-2 py-1 text-xs font-semibold"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleApproveVacancy(vac)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {vac.status === 'approved'
                              ? 'Update Live Days'
                              : 'Enable on Vacancies Tab'}
                          </button>

                          {vac.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleDisableVacancy(vac)}
                              className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Disable
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ============================================================
          SECTION 3: SUPPORT TICKETS FROM REGISTERED BUSINESSES
         ============================================================ */}
      {section === 'support' && (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSupTab('open')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                supTab === 'open'
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Open ({openTickets.length})
            </button>
            <button
              type="button"
              onClick={() => setSupTab('replied')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                supTab === 'replied'
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Replied ({repliedTickets.length})
            </button>
            <button
              type="button"
              onClick={() => setSupTab('resolved')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                supTab === 'resolved'
                  ? 'bg-[#D97706] text-white'
                  : 'border border-[#E8D7B9] bg-white text-[#4A2C22]'
              }`}
            >
              Resolved ({resolvedTickets.length})
            </button>
          </div>

          {activeTicketList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFC9A6] bg-white p-10 text-center text-sm text-[#6B4E3D]">
              No support tickets in this queue right now.
            </div>
          ) : (
            <div className="space-y-4">
              {activeTicketList.map((ticket) => (
                <div
                  key={ticket.id}
                  className="rounded-2xl border border-[#E8D7B9] bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row">
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-[#6B1D2F]">
                          {ticket.businessName}
                        </h3>
                        <span className="rounded-full bg-[#FBF4E9] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412]">
                          {ticket.topic}
                        </span>
                        <span className="text-[11px] text-[#8C6D5A]">
                          {new Date(ticket.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <p className="text-xs text-[#4A2C22]">
                        <strong>Owner:</strong> {ticket.ownerName} •{' '}
                        <strong>Email:</strong> {ticket.ownerEmail}
                      </p>

                      <p className="rounded-xl bg-[#FFFDF9] p-3 text-xs leading-relaxed text-[#2A1810] border border-[#F3E7D3]">
                        {ticket.message}
                      </p>

                      {ticket.adminReply && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                          <strong>Your Previous Reply:</strong> {ticket.adminReply}
                        </div>
                      )}

                      <div className="pt-1">
                        <Link
                          to={`/business/${ticket.businessId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] hover:underline"
                        >
                          Open Business Profile to Enable Sponsored / Vacancies
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 lg:w-80">
                      <textarea
                        rows={3}
                        value={replyMap[ticket.id] || ''}
                        onChange={(e) =>
                          setReplyMap((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value,
                          }))
                        }
                        placeholder="Write reply visible to the business owner..."
                        className="w-full rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] p-3 text-xs focus:border-[#D97706] focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSendSupportReply(ticket, 'replied')}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#6B1D2F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4A111F]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendSupportReply(ticket, 'resolved')}
                          className="inline-flex items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Reply &amp; Resolve
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
