import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { UploadCloud, CheckCircle2, XCircle, Clock, ExternalLink, ShieldCheck } from "lucide-react";
import { BASE_URL } from "../api/config";
import { font, PRIMARY } from "../designSystem";

const CandidateOnboardingPortal = () => {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);
  const [uploadingType, setUploadingType] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [phone, setPhone] = useState("");
  const [pd, setPd] = useState({
    dateOfBirth: "",
    gender: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    panNumber: "",
    aadhaarNumber: "",
    bankAccountNumber: "",
    ifscCode: "",
    bankName: "",
  });

  const loadPortal = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/pre-onboarding/portal/${token}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Invalid onboarding link");
      }
      setData(json.data);
      setPhone(json.data.phone || "");
      setPd((prev) => ({ ...prev, ...(json.data.personalDetails || {}) }));
    } catch (err) {
      setError(err.message || "Could not load onboarding portal");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/pre-onboarding/portal/${token}/details`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, personalDetails: pd }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to save details");
      showNotice("Personal details saved successfully.");
      await loadPortal();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleUpload = async (docType, file) => {
    if (!file) return;
    setUploadingType(docType);
    setError("");
    try {
      const fd = new FormData();
      fd.append("type", docType);
      fd.append("file", file);
      const res = await fetch(`${BASE_URL}/pre-onboarding/portal/${token}/documents`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Upload failed");
      showNotice(json.message || "Document uploaded.");
      await loadPortal();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingType("");
    }
  };

  const handleSubmitAll = async () => {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${BASE_URL}/pre-onboarding/portal/${token}/submit`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Submission failed");
      showNotice(json.message);
      await loadPortal();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font, background: "#f8fafc" }}>
        Loading Pre-Onboarding Portal...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font, background: "#f8fafc", padding: 20 }}>
        <div style={{ maxWidth: 440, background: "#fff", borderRadius: 16, padding: 24, border: "1px solid #fecaca", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", color: "#dc2626", fontSize: 18 }}>Onboarding Link Unavailable</h2>
          <p style={{ margin: 0, color: "#475569", fontSize: 13.5 }}>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", fontFamily: font, padding: "24px 16px 48px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ background: `linear-gradient(135deg, ${PRIMARY}, #0284c7)`, color: "#fff", borderRadius: 16, padding: "22px 24px", marginBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <ShieldCheck size={28} />
            <div>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.85 }}>
                SCAIL HRMS Candidate Pre-Onboarding
              </div>
              <h1 style={{ margin: "2px 0 0", fontSize: 20, fontWeight: 700 }}>
                Welcome, {data.firstName} {data.lastName}
              </h1>
              <div style={{ fontSize: 12.5, opacity: 0.9 }}>
                {data.designation || "Candidate"} • {data.email}
              </div>
            </div>
          </div>
          <span style={{ padding: "5px 12px", borderRadius: 999, background: "rgba(255,255,255,0.2)", fontSize: 12, fontWeight: 700 }}>
            Status: {data.activated ? `Activated (${data.activatedEmployeeId})` : data.status}
          </span>
        </div>

        {notice && (
          <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 10, background: "#dcfce7", color: "#166534", fontWeight: 600, fontSize: 13 }}>
            {notice}
          </div>
        )}
        {error && (
          <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 10, background: "#fee2e2", color: "#b91c1c", fontWeight: 600, fontSize: 13 }}>
            {error}
          </div>
        )}

        {/* Personal Details */}
        <form onSubmit={handleSaveDetails} style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0", marginBottom: 18 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>1. Personal & Banking Details</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 14 }}>
            {[
              { label: "Phone Number", val: phone, set: setPhone, type: "text" },
              { label: "Date of Birth", val: pd.dateOfBirth, set: (v) => setPd({ ...pd, dateOfBirth: v }), type: "date" },
              { label: "Gender", val: pd.gender, set: (v) => setPd({ ...pd, gender: v }), type: "select", opts: ["", "male", "female", "other"] },
              { label: "Address", val: pd.address, set: (v) => setPd({ ...pd, address: v }), type: "text" },
              { label: "Emergency Contact Name", val: pd.emergencyContactName, set: (v) => setPd({ ...pd, emergencyContactName: v }), type: "text" },
              { label: "Emergency Contact Phone", val: pd.emergencyContactPhone, set: (v) => setPd({ ...pd, emergencyContactPhone: v }), type: "text" },
              { label: "PAN Number", val: pd.panNumber, set: (v) => setPd({ ...pd, panNumber: v }), type: "text" },
              { label: "Aadhaar Number", val: pd.aadhaarNumber, set: (v) => setPd({ ...pd, aadhaarNumber: v }), type: "text" },
              { label: "Bank Name", val: pd.bankName, set: (v) => setPd({ ...pd, bankName: v }), type: "text" },
              { label: "Bank Account Number", val: pd.bankAccountNumber, set: (v) => setPd({ ...pd, bankAccountNumber: v }), type: "text" },
              { label: "IFSC Code", val: pd.ifscCode, set: (v) => setPd({ ...pd, ifscCode: v }), type: "text" },
            ].map((f) => (
              <div key={f.label}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569" }}>{f.label}</label>
                {f.type === "select" ? (
                  <select disabled={data.activated} value={f.val} onChange={(e) => f.set(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}>
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                ) : (
                  <input disabled={data.activated} type={f.type} value={f.val} onChange={(e) => f.set(e.target.value)} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
                )}
              </div>
            ))}
          </div>
          {!data.activated && (
            <button type="submit" disabled={savingDetails} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: PRIMARY, color: "#fff", fontWeight: 600, cursor: "pointer" }}>
              {savingDetails ? "Saving..." : "Save Personal Details"}
            </button>
          )}
        </form>

        {/* Required Documents */}
        <div style={{ background: "#fff", borderRadius: 14, padding: 20, border: "1px solid #e2e8f0" }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>2. Required Joining Documents</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(data.requiredDocuments || []).map((reqDoc) => {
              const uploaded = (data.documents || []).find((d) => d.type === reqDoc.type);
              const isBusy = uploadingType === reqDoc.type;
              return (
                <div key={reqDoc.type} style={{ padding: 14, borderRadius: 12, border: "1px solid #e2e8f0", background: uploaded?.status === "rejected" ? "#fef2f2" : "#f8fafc", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{reqDoc.label}</div>
                    {uploaded ? (
                      <div style={{ fontSize: 12, color: "#475569", marginTop: 3 }}>
                        Uploaded: <strong>{uploaded.fileName}</strong>
                        {uploaded.status === "rejected" && uploaded.remarks && (
                          <div style={{ color: "#dc2626", fontWeight: 600, marginTop: 3 }}>
                            Rejected: {uploaded.remarks} — Please re-upload.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>Not uploaded yet</div>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {uploaded && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, color: uploaded.status === "approved" ? "#16a34a" : uploaded.status === "rejected" ? "#dc2626" : "#d97706" }}>
                        {uploaded.status === "approved" ? <CheckCircle2 size={14} /> : uploaded.status === "rejected" ? <XCircle size={14} /> : <Clock size={14} />}
                        {uploaded.status}
                      </span>
                    )}
                    {uploaded?.signedUrl && (
                      <a href={uploaded.signedUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", color: "#334155", textDecoration: "none", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <ExternalLink size={12} /> View
                      </a>
                    )}
                    {!data.activated && uploaded?.status !== "approved" && (
                      <label style={{ padding: "6px 12px", borderRadius: 8, background: PRIMARY, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <UploadCloud size={14} />
                        {isBusy ? "Uploading..." : uploaded ? "Re-upload" : "Upload"}
                        <input
                          type="file"
                          disabled={isBusy}
                          style={{ display: "none" }}
                          onChange={(e) => handleUpload(reqDoc.type, e.target.files?.[0])}
                        />
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {!data.activated && (
            <div style={{ marginTop: 18, display: "flex", justifyContent: "flex-end" }}>
              <button onClick={handleSubmitAll} disabled={submitting} style={{ padding: "10px 20px", borderRadius: 10, border: "none", background: "#16a34a", color: "#fff", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>
                {submitting ? "Submitting..." : "Submit for HR Review"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CandidateOnboardingPortal;
