"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  AlertCircle,
  Upload,
  ArrowRight,
  ArrowLeft,
  X,
  Clock,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import {
  institutionService,
  RegisterInstitutionPayload,
} from "../services/institutionService";
import { ApiError } from "@/lib/api";

export interface InstitutionOnboardingModalProps {
  onClose?: () => void;
  onSuccess?: (institutionId: string) => void;
  institutionId?: string;
  initialStep?: 1 | 2;
  existingLegalName?: string;
  existingRegNumber?: string;
  existingRegDate?: string;
}

const INSTITUTION_TYPES = [
  { value: "university", label: "University" },
  { value: "college", label: "College" },
  { value: "high_school", label: "High School" },
  { value: "k12_school", label: "K-12 School" },
  { value: "elementary_school", label: "Elementary School" },
  { value: "vocational", label: "Vocational & Technical" },
];

function getStoredUserKey(): string {
  if (typeof window === "undefined") return "anon";
  const userStr = localStorage.getItem("adadinext_user");
  if (!userStr) return "anon";
  try {
    const u = JSON.parse(userStr);
    return u?.id || u?.email || "anon";
  } catch {
    return "anon";
  }
}

export const InstitutionOnboardingModal: React.FC<
  InstitutionOnboardingModalProps
> = ({
  onClose,
  onSuccess,
  institutionId: propInstitutionId,
  initialStep = 1,
  existingLegalName = "",
  existingRegNumber = "",
  existingRegDate = "",
}) => {
  const router = useRouter();

  // Wizard step: 1 = Register Info, 2 = Upload Docs, 3 = Confirmation
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Institution State
  const [createdInstitutionId, setCreatedInstitutionId] = useState<string>(
    propInstitutionId || ""
  );

  // Step 1: Registration Form
  // All fields start empty: no invented institution data may be submitted
  // if the user does not fill the form in. Real values are restored only
  // from the API (getMyInstitution) or the user's own saved draft.
  const [instName, setInstName] = useState(existingLegalName);
  const [instType, setInstType] = useState("high_school");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");

  // Step 2: Legal Verification Info
  const [legalName, setLegalName] = useState(existingLegalName);
  const [regNumber, setRegNumber] = useState(existingRegNumber);
  const [regDate, setRegDate] = useState(existingRegDate);

  // Certificate Document
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certAuthority, setCertAuthority] = useState("");
  const [certDocNum, setCertDocNum] = useState("");
  const [certIssueDate, setCertIssueDate] = useState("");
  const [certExpiryDate, setCertExpiryDate] = useState("");

  // License Document
  const [licFile, setLicFile] = useState<File | null>(null);
  const [licAuthority, setLicAuthority] = useState("");
  const [licDocNum, setLicDocNum] = useState("");
  const [licIssueDate, setLicIssueDate] = useState("");
  const [licExpiryDate, setLicExpiryDate] = useState("");

  // Step 3 Confirmation Ref
  const [verificationRefId, setVerificationRefId] = useState<string>("");

  // Restore draft state or load institution info from API
  useEffect(() => {
    if (typeof window !== "undefined") {
      const userKey = getStoredUserKey();
      const scopedInstIdKey = `adadinext_institution_id_${userKey}`;
      const scopedDraftKey = `adadinext_inst_onboarding_draft_${userKey}`;

      // 1. If institution ID is provided via prop, set it
      if (propInstitutionId) {
        setCreatedInstitutionId(propInstitutionId);
        if (initialStep === 2) {
          setStep(2);
        }
      } else {
        // Read user-scoped storage
        const storedInstId =
          localStorage.getItem(scopedInstIdKey) ||
          localStorage.getItem("adadinext_institution_id");
        if (storedInstId) {
          setCreatedInstitutionId(storedInstId);
        }
      }

      // 2. Authoritative check: load current user's registered institution from API
      institutionService
        .getMyInstitution()
        .then((myInst) => {
          if (myInst?.id) {
            // Found real registered institution in database
            setCreatedInstitutionId(myInst.id);
            localStorage.setItem(scopedInstIdKey, myInst.id);
            localStorage.setItem("adadinext_institution_id", myInst.id);

            if (myInst.name) {
              setInstName((prev) => prev || myInst.name);
              setLegalName((prev) => prev || myInst.profile?.legal_name || myInst.name);
            }
            if (myInst.institution_type) {
              setInstType((prev) => prev || myInst.institution_type);
            }
            if (myInst.profile?.contact_email) {
              setContactEmail((prev) => prev || myInst.profile?.contact_email || "");
            }
            if (myInst.profile?.contact_phone) {
              setContactPhone((prev) => prev || myInst.profile?.contact_phone || "");
            }
            if (myInst.profile?.region) {
              setRegion((prev) => prev || myInst.profile?.region || "");
            }
            if (myInst.profile?.city) {
              setCity((prev) => prev || myInst.profile?.city || "");
            }
            if (myInst.profile?.address) {
              setAddress((prev) => prev || myInst.profile?.address || "");
            }
            if (myInst.profile?.registration_number) {
              setRegNumber((prev) => prev || myInst.profile?.registration_number || "");
            }
            if (myInst.profile?.registration_date) {
              setRegDate(
                (prev) =>
                  prev ||
                  myInst.profile?.registration_date?.split("T")[0] ||
                  ""
              );
            }
          }
        })
        .catch(() => {
          // If the user has not registered an institution yet and starts on Step 1,
          // clear any stale/obsolete ID from previous sessions or users.
          if (!propInstitutionId && initialStep === 1) {
            setCreatedInstitutionId("");
            localStorage.removeItem(scopedInstIdKey);
            localStorage.removeItem("adadinext_institution_id");
          }
        });

      // 3. Restore draft state from localStorage if available and no propInstitutionId
      if (!propInstitutionId) {
        const draft =
          localStorage.getItem(scopedDraftKey) ||
          localStorage.getItem("adadinext_inst_onboarding_draft");
        if (draft) {
          try {
            const parsed = JSON.parse(draft);
            if (parsed.instName) setInstName((prev) => prev || parsed.instName);
            if (parsed.instType) setInstType((prev) => prev || parsed.instType);
            if (parsed.contactEmail) setContactEmail((prev) => prev || parsed.contactEmail);
            if (parsed.contactPhone) setContactPhone((prev) => prev || parsed.contactPhone);
            if (parsed.region) setRegion((prev) => prev || parsed.region);
            if (parsed.city) setCity((prev) => prev || parsed.city);
            if (parsed.address) setAddress((prev) => prev || parsed.address);
            if (parsed.legalName) setLegalName((prev) => prev || parsed.legalName);
            if (parsed.regNumber) setRegNumber((prev) => prev || parsed.regNumber);
            if (parsed.institutionId && initialStep === 2) {
              setCreatedInstitutionId((prev) => prev || parsed.institutionId);
              setStep(2);
            }
          } catch {
            // ignore
          }
        } else {
          // Pre-fill email from logged in user if empty
          const userStr = localStorage.getItem("adadinext_user");
          if (userStr) {
            try {
              const u = JSON.parse(userStr);
              if (u.email) {
                setContactEmail((prev) => prev || u.email);
              }
            } catch {
              // ignore
            }
          }
        }
      }
    }
  }, [propInstitutionId, initialStep]);

  // Save draft whenever state changes
  useEffect(() => {
    if (typeof window !== "undefined" && step < 3 && !propInstitutionId) {
      const userKey = getStoredUserKey();
      const scopedDraftKey = `adadinext_inst_onboarding_draft_${userKey}`;
      const draft = {
        instName,
        instType,
        contactEmail,
        contactPhone,
        region,
        city,
        address,
        legalName,
        regNumber,
        institutionId: createdInstitutionId,
      };
      localStorage.setItem(scopedDraftKey, JSON.stringify(draft));
      localStorage.setItem("adadinext_inst_onboarding_draft", JSON.stringify(draft));
    }
  }, [instName, instType, contactEmail, contactPhone, region, city, address, legalName, regNumber, createdInstitutionId, step, propInstitutionId]);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!instName.trim()) {
      setError("Please enter the official institution name.");
      return;
    }
    if (!contactEmail.trim() || !contactEmail.includes("@")) {
      setError("Please enter a valid institution contact email.");
      return;
    }
    if (!contactPhone.trim()) {
      setError("Please enter a contact phone number.");
      return;
    }

    setLoading(true);
    try {
      // 1. Ensure representative profile exists for current user
      try {
        await institutionService.createRepresentativeProfile();
      } catch (err: unknown) {
        if (err instanceof ApiError && err.status === 409) {
          // Ignore 409 conflict if representative profile already exists
        } else {
          throw err;
        }
      }

      // 2. Register institution
      const payload: RegisterInstitutionPayload = {
        name: instName.trim(),
        institution_type: instType,
        contact_email: contactEmail.trim().toLowerCase(),
        contact_phone: contactPhone.trim(),
        region: region.trim(),
        city: city.trim(),
        address: address.trim(),
      };

      const inst = await institutionService.registerInstitution(payload);
      if (!inst || !inst.id) {
        throw new Error("Institution registration succeeded but no valid institution ID was returned.");
      }

      setCreatedInstitutionId(inst.id);
      if (typeof window !== "undefined") {
        const userKey = getStoredUserKey();
        localStorage.setItem(`adadinext_institution_id_${userKey}`, inst.id);
        localStorage.setItem("adadinext_institution_id", inst.id);
      }

      if (!legalName) setLegalName(inst.name);
      setStep(2);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to register institution";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // 1. Resolve institution ID: authoritative backend check takes priority
    let targetInstId = createdInstitutionId || propInstitutionId;

    try {
      const myInst = await institutionService.getMyInstitution();
      if (myInst?.id) {
        targetInstId = myInst.id;
        setCreatedInstitutionId(myInst.id);
        if (typeof window !== "undefined") {
          const userKey = getStoredUserKey();
          localStorage.setItem(`adadinext_institution_id_${userKey}`, myInst.id);
          localStorage.setItem("adadinext_institution_id", myInst.id);
        }
      }
    } catch {
      // If getMyInstitution failed (offline / network glitch), fall back to state or storage
      if (!targetInstId && typeof window !== "undefined") {
        const userKey = getStoredUserKey();
        targetInstId =
          localStorage.getItem(`adadinext_institution_id_${userKey}`) ||
          localStorage.getItem("adadinext_institution_id") ||
          undefined;
      }
    }

    if (!targetInstId) {
      setError(
        "Institution registration could not be located. Please complete Step 1 registration first."
      );
      setStep(1);
      return;
    }

    // 2. Validate mandatory legal fields
    if (!legalName.trim()) {
      setError("Please enter the official legal registered name.");
      return;
    }
    if (!regNumber.trim()) {
      setError("Please enter the official commercial registration number.");
      return;
    }
    if (!regDate) {
      setError("Please select the legal registration date.");
      return;
    }

    // 3. Validate mandatory files and authorities
    if (!certFile) {
      setError("Please select the official Registration Certificate file (PDF, PNG, JPG).");
      return;
    }
    if (!certAuthority.trim()) {
      setError("Please specify the issuing authority for the Registration Certificate.");
      return;
    }
    if (!licFile) {
      setError("Please select the valid Operating License file (PDF, PNG, JPG).");
      return;
    }
    if (!licAuthority.trim()) {
      setError("Please specify the issuing authority for the Operating License.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("legal_name", legalName.trim());
      formData.append("registration_number", regNumber.trim());
      formData.append("registration_date", regDate);

      // Certificate
      formData.append("registration_certificate", certFile);
      formData.append("registration_certificate_issuing_authority", certAuthority.trim());
      if (certDocNum.trim()) {
        formData.append("registration_certificate_document_number", certDocNum.trim());
      }
      if (certIssueDate) {
        formData.append("registration_certificate_issue_date", certIssueDate);
      }
      if (certExpiryDate) {
        formData.append("registration_certificate_expiry_date", certExpiryDate);
      }

      // License
      formData.append("operation_license", licFile);
      formData.append("operation_license_issuing_authority", licAuthority.trim());
      if (licDocNum.trim()) {
        formData.append("operation_license_document_number", licDocNum.trim());
      }
      if (licIssueDate) {
        formData.append("operation_license_issue_date", licIssueDate);
      }
      if (licExpiryDate) {
        formData.append("operation_license_expiry_date", licExpiryDate);
      }

      const reqRes = await institutionService.submitVerificationRequest(
        targetInstId,
        formData
      );

      setVerificationRefId(reqRes.id);

      // Clear draft storage and set institution flags
      if (typeof window !== "undefined") {
        const userKey = getStoredUserKey();
        localStorage.removeItem(`adadinext_inst_onboarding_draft_${userKey}`);
        localStorage.removeItem("adadinext_inst_onboarding_draft");
        localStorage.setItem("adadinext_active_role", "institution");
        localStorage.setItem("adadinext_selected_role", "institution");
        localStorage.setItem("adadinext_has_institution_profile", "true");
        localStorage.setItem(`adadinext_institution_id_${userKey}`, targetInstId);
        localStorage.setItem("adadinext_institution_id", targetInstId);
      }

      setStep(3);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const backendData = err.data as Record<string, unknown> | undefined;
        const detailMsg =
          (typeof backendData?.details === "string" && backendData.details) ||
          (typeof backendData?.error === "string" && backendData.error) ||
          (typeof backendData?.message === "string" && backendData.message) ||
          err.message;
        setError(detailMsg);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to submit verification request. Please check all details and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFinishAndNavigate = () => {
    const finalId = createdInstitutionId || propInstitutionId || "";
    if (onSuccess) {
      onSuccess(finalId);
    } else {
      router.push("/dashboard/institution");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[28px] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-100 dark:bg-orange-950/50 flex items-center justify-center text-primary-hover">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {step === 1 && "Register Your Institution"}
                {step === 2 && "Legal Verification Documents"}
                {step === 3 && "Verification Request Submitted"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {step === 1 && "Step 1 of 3: Institutional profile and contact information"}
                {step === 2 && "Step 2 of 3: Official credentials & licensing verification"}
                {step === 3 && "Step 3 of 3: Confirmation and platform review status"}
              </p>
            </div>
          </div>
          {onClose && step !== 3 && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Stepper Dots */}
        <div className="px-6 pt-3 flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full flex-1 transition-all ${
                s === step
                  ? "bg-[#FF6000]"
                  : s < step
                  ? "bg-emerald-500"
                  : "bg-slate-200 dark:bg-slate-800"
              }`}
            />
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: REGISTER INSTITUTION */}
          {step === 1 && (
            <form onSubmit={handleStep1Submit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Institution Name <span className="text-primary-hover">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={instName}
                    onChange={(e) => setInstName(e.target.value)}
                    placeholder="e.g. Addis Ababa STEM Academy"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Institution Type <span className="text-primary-hover">*</span>
                  </label>
                  <select
                    value={instType}
                    onChange={(e) => setInstType(e.target.value)}
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  >
                    {INSTITUTION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Official Contact Email <span className="text-primary-hover">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="contact@institution.edu"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number <span className="text-primary-hover">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+251 911 000 000"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Region / State <span className="text-primary-hover">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="e.g. Addis Ababa"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    City <span className="text-primary-hover">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Addis Ababa"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Street Address <span className="text-primary-hover">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Bole Sub-City, Woreda 03, House 450"
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Continue to Verification Documents</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: UPLOAD VERIFICATION DOCUMENTS */}
          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-5">
              {/* Legal Info Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Legal Registration Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Legal Registered Name <span className="text-primary-hover">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      placeholder="Official entity name"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Registration Number <span className="text-primary-hover">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value)}
                      placeholder="e.g. REG-2020-001"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Registration Date <span className="text-primary-hover">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={regDate}
                      onChange={(e) => setRegDate(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF6000]"
                    />
                  </div>
                </div>
              </div>

              {/* Document 1: Registration Certificate */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950/40 text-primary-hover flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Registration Certificate <span className="text-primary-hover">*</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Official commercial or institutional incorporation certificate (PDF, JPG, PNG, max 10MB)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="sm:col-span-2">
                    <label className="block w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <Upload className="w-4 h-4 text-primary-hover" />
                        <span>{certFile ? certFile.name : "Choose Registration Certificate"}</span>
                      </div>
                      {certFile && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                          {(certFile.size / (1024 * 1024)).toFixed(2)} MB selected
                        </p>
                      )}
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Issuing Authority <span className="text-primary-hover">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={certAuthority}
                      onChange={(e) => setCertAuthority(e.target.value)}
                      placeholder="e.g. Ministry of Education"
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Document Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={certDocNum}
                      onChange={(e) => setCertDocNum(e.target.value)}
                      placeholder="e.g. CERT-2020-001"
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Issue Date
                    </label>
                    <input
                      type="date"
                      value={certIssueDate}
                      onChange={(e) => setCertIssueDate(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Expiry Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={certExpiryDate}
                      onChange={(e) => setCertExpiryDate(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Document 2: Operating License */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950/40 text-primary-hover flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Operating License <span className="text-primary-hover">*</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Accredited operating license from educational or municipal authorities (PDF, JPG, PNG, max 10MB)
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="sm:col-span-2">
                    <label className="block w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => setLicFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <Upload className="w-4 h-4 text-primary-hover" />
                        <span>{licFile ? licFile.name : "Choose Operating License File"}</span>
                      </div>
                      {licFile && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                          {(licFile.size / (1024 * 1024)).toFixed(2)} MB selected
                        </p>
                      )}
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Issuing Authority <span className="text-primary-hover">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={licAuthority}
                      onChange={(e) => setLicAuthority(e.target.value)}
                      placeholder="e.g. Regional Education Bureau"
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      License Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={licDocNum}
                      onChange={(e) => setLicDocNum(e.target.value)}
                      placeholder="e.g. LIC-2022-998"
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Issue Date
                    </label>
                    <input
                      type="date"
                      value={licIssueDate}
                      onChange={(e) => setLicIssueDate(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Expiry Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={licExpiryDate}
                      onChange={(e) => setLicExpiryDate(e.target.value)}
                      className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Profile</span>
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Submit Verification Request</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: SUBMISSION CONFIRMATION */}
          {step === 3 && (
            <div className="text-center py-6 space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mx-auto shadow-md">
                <Clock className="w-8 h-8 animate-pulse" />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Verification Request Submitted!
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Your legal information and verification documents have been securely uploaded.
                  Our platform administrators review requests within 1–2 business days.
                </p>
              </div>

              {/* Status & Reference Box */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 max-w-md mx-auto text-left space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-slate-500">Institution:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {instName}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-slate-500">Verification Status:</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <Clock className="w-3 h-3" /> Pending Administrator Review
                  </span>
                </div>
                {verificationRefId && (
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-500">Reference ID:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300 text-[11px]">
                      {verificationRefId}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-300 text-xs max-w-md mx-auto">
                <ShieldCheck className="w-4 h-4 inline-block mr-1.5 text-blue-600" />
                <span>
                  You can now access the Institution Dashboard in restricted state. Management actions (such as adding learners and sending employee invites) will automatically unlock upon administrator approval.
                </span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleFinishAndNavigate}
                  className="w-full max-w-md mx-auto py-3 px-6 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Go to Institution Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
