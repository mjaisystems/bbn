import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogIn, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { submitNewBusiness } from '../services/backend';
import BusinessForm from '../components/BusinessForm';

export default function RegisterPage() {
  const { user, approvalMode, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const [createdRecord, setCreatedRecord] = useState(null);

  const handleCreate = async (formData, aadhaarResult, manualFallbackImage) => {
    const record = await submitNewBusiness(
      formData,
      aadhaarResult,
      user,
      manualFallbackImage
    );
    setCreatedRecord(record);
  };

  if (createdRecord) {
    const isLive = createdRecord.status === 'approved';
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="rounded-2xl border border-[#E8D7B9] bg-white p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h1 className="font-display mt-4 text-2xl font-extrabold text-[#6B1D2F]">
            {isLive
              ? 'Your Business Is Live!'
              : 'Submitted for Admin Vetting'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5C3D2E]">
            {isLive
              ? `"${createdRecord.businessName}" passed Aadhaar owner-name verification and is now live in the Bhudev Business Group directory.`
              : `"${createdRecord.businessName}" has been submitted for admin approval. You can track its status in My Business.`}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {isLive && (
              <Link
                to={`/business/${createdRecord.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6B1D2F] px-5 py-2.5 text-sm font-semibold text-white"
              >
                View Live Profile
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link
              to="/my-business"
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFC9A6] bg-[#FBF4E9] px-5 py-2.5 text-sm font-semibold text-[#6B1D2F]"
            >
              Go to My Business
            </Link>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-xl border border-[#DFC9A6] px-5 py-2.5 text-sm font-semibold text-[#4A2C22]"
            >
              Explore Directory
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-extrabold text-[#6B1D2F] sm:text-3xl">
          Register Your Business — 100% Free
        </h1>
        <p className="mt-1 text-sm text-[#5C3D2E]">
          Join the Bhudev Business Group network and get discovered by community members searching
          across every keyword in your profile.
        </p>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-[#E8D7B9] bg-white p-8 text-center shadow-xs">
          <ShieldCheck className="mx-auto h-12 w-12 text-[#D97706]" />
          <h2 className="font-display mt-3 text-xl font-bold text-[#6B1D2F]">
            Sign In to Register Your Business
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#6B4E3D]">
            Signing in lets you verify your Aadhaar ownership, publish instantly, and edit your
            business profile anytime.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6B1D2F] to-[#8C263E] px-6 py-3 text-sm font-semibold text-white shadow-sm"
          >
            <LogIn className="h-4 w-4" />
            Sign In / Create Free Account
          </button>
        </div>
      ) : (
        <BusinessForm
          approvalMode={approvalMode}
          onSubmit={handleCreate}
          submitLabel={
            approvalMode === 'auto'
              ? 'Verify & Publish Business Live'
              : 'Submit Business for Approval'
          }
        />
      )}
    </div>
  );
}
