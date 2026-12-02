// src/admin/api/RecruitmentApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class RecruitmentApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/recruitment`);
  }

  async getStats() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/stats`, { method: 'GET' });
    return res.data;
  }

  async getNextEmployeeId() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/next-employee-id`, {
      method: 'GET',
    });
    return res.data;
  }

  // ── Job Openings ─────────────────────────────────────────────
  async getJobs(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.department) params.append('department', filters.department);
    if (filters.employmentType) params.append('employmentType', filters.employmentType);
    if (filters.workMode) params.append('workMode', filters.workMode);
    if (filters.search) params.append('search', filters.search);
    const qs = params.toString();
    const res = await this.fetchWithErrorHandling(
      qs ? `${this.endpoint}/jobs?${qs}` : `${this.endpoint}/jobs`,
      { method: 'GET' }
    );
    return res.data;
  }

  async getJobById(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/jobs/${id}`, {
      method: 'GET',
    });
    return res.data;
  }

  async createJob(payload) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/jobs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  }

  async updateJob(id, payload) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  }

  async updateJobStatus(id, status) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/jobs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return res.data;
  }

  async deleteJob(id, force = false) {
    const url = force ? `${this.endpoint}/jobs/${id}?force=true` : `${this.endpoint}/jobs/${id}`;
    const res = await this.fetchWithErrorHandling(url, { method: 'DELETE' });
    return res.data;
  }

  // ── Candidate Applications & Resumes ─────────────────────────
  async getApplications(filters = {}) {
    const params = new URLSearchParams();
    if (filters.jobOpening) params.append('jobOpening', filters.jobOpening);
    if (filters.stage) params.append('stage', filters.stage);
    if (filters.source) params.append('source', filters.source);
    if (filters.search) params.append('search', filters.search);
    const qs = params.toString();
    const res = await this.fetchWithErrorHandling(
      qs ? `${this.endpoint}/applications?${qs}` : `${this.endpoint}/applications`,
      { method: 'GET' }
    );
    return res.data;
  }

  async getApplicationById(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/applications/${id}`, {
      method: 'GET',
    });
    return res.data;
  }

  async createApplication(formDataOrPayload) {
    const isFD = formDataOrPayload instanceof FormData;
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/applications`, {
      method: 'POST',
      body: isFD ? formDataOrPayload : JSON.stringify(formDataOrPayload),
    });
    return res.data;
  }

  async uploadResume(applicationId, file) {
    const fd = new FormData();
    fd.append('resume', file);
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/applications/${applicationId}/resume`,
      {
        method: 'POST',
        body: fd,
      }
    );
    return res.data;
  }

  async updateApplicationStage(applicationId, payload) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/applications/${applicationId}/stage`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  }

  async addNote(applicationId, text) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/applications/${applicationId}/notes`,
      {
        method: 'POST',
        body: JSON.stringify({ text }),
      }
    );
    return res.data;
  }

  async deleteApplication(applicationId) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/applications/${applicationId}`,
      { method: 'DELETE' }
    );
    return res.data;
  }

  async convertToEmployee(applicationId, payload) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/applications/${applicationId}/convert`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  }

  // ── Interviews & Feedback ────────────────────────────────────
  async getInterviews(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.application) params.append('application', filters.application);
    if (filters.jobOpening) params.append('jobOpening', filters.jobOpening);
    if (filters.myInterviews) params.append('myInterviews', 'true');
    const qs = params.toString();
    const res = await this.fetchWithErrorHandling(
      qs ? `${this.endpoint}/interviews?${qs}` : `${this.endpoint}/interviews`,
      { method: 'GET' }
    );
    return res.data;
  }

  async scheduleInterview(payload) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/interviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  }

  async updateInterview(interviewId, payload) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/interviews/${interviewId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  }

  async submitFeedback(interviewId, payload) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/interviews/${interviewId}/feedback`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  }

  // ── Public Career Portal (No Auth Token Required) ────────────
  async getPublicJobById(jobId) {
    const response = await fetch(`${this.endpoint}/public/job/${encodeURIComponent(jobId)}`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Unable to load job details');
    }
    return data;
  }

  async submitPublicApplicationByJobId(jobId, formData) {
    const response = await fetch(
      `${this.endpoint}/public/job/${encodeURIComponent(jobId)}/apply`,
      {
        method: 'POST',
        body: formData,
      }
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Failed to submit application');
    }
    return data;
  }

  async getPublicJobs(orgCode) {
    const response = await fetch(`${this.endpoint}/public/${encodeURIComponent(orgCode)}/jobs`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Unable to load career openings');
    }
    return data;
  }

  async submitPublicApplication(orgCode, jobId, formData) {
    const response = await fetch(
      `${this.endpoint}/public/${encodeURIComponent(orgCode)}/jobs/${encodeURIComponent(jobId)}/apply`,
      {
        method: 'POST',
        body: formData,
      }
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Failed to submit application');
    }
    return data;
  }
}

const recruitmentApi = new RecruitmentApi();
export default recruitmentApi;
