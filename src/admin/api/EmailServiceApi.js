// src/api/common/EmailServiceApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class EmailServiceApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/email`);
  }

  /* ============================================================
   * GET /email/verify  (HR_ADMIN, SUPER_ADMIN)
   * Verify SMTP/email configuration
   * ============================================================ */
  async verifyConfig() {
    return this.fetchWithErrorHandling(`${this.endpoint}/verify`, {
      method: "GET",
    });
  }

  /* ============================================================
   * GET /email/stats  (HR_ADMIN, SUPER_ADMIN)
   * Get email service stats (connection, cache, host, user)
   * ============================================================ */
  async getStats() {
    return this.fetchWithErrorHandling(`${this.endpoint}/stats`, {
      method: "GET",
    });
  }

  async getRecipients() {
    return this.fetchWithErrorHandling(`${this.endpoint}/recipients`, {
      method: "GET",
    });
  }

  /* ============================================================
   * POST /email/test  (HR_ADMIN, SUPER_ADMIN)
   * Send test email to given address
   * @param {string} email
   * ============================================================ */
  async sendTestEmail(email) {
    if (!email) throw new Error("Email is required");
    return this.fetchWithErrorHandling(`${this.endpoint}/test`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  /* ============================================================
   * POST /email/announcement  (HR_ADMIN, SUPER_ADMIN)
   * Send announcement to multiple recipients
   * @param {object} payload
   * @param {string[]} payload.recipients
   * @param {string}   payload.title
   * @param {string}   payload.message
   * @param {string}   [payload.priority] - 'low' | 'normal' | 'high'
   * ============================================================ */
  async sendAnnouncement({ recipients, title, message, priority }) {
    if (!Array.isArray(recipients) || recipients.length === 0)
      throw new Error("At least one recipient is required");
    if (!title) throw new Error("Title is required");
    if (!message) throw new Error("Message is required");

    return this.fetchWithErrorHandling(`${this.endpoint}/announcement`, {
      method: "POST",
      body: JSON.stringify({
        recipients,
        title,
        message,
        priority: priority || "normal",
      }),
    });
  }

  /* ============================================================
   * POST /email/bulk  (HR_ADMIN, SUPER_ADMIN)
   * Send bulk HTML emails
   * @param {object} payload
   * @param {string[]} payload.emails
   * @param {string}   payload.subject
   * @param {string}   payload.html
   * @param {object}   [payload.options] - { batchSize, delay, maxRetries, retryDelay }
   * ============================================================ */
  async sendBulkEmail({ emails, subject, html, options }) {
    if (!Array.isArray(emails) || emails.length === 0)
      throw new Error("At least one email is required");
    if (!subject) throw new Error("Subject is required");
    if (!html) throw new Error("HTML content is required");

    return this.fetchWithErrorHandling(`${this.endpoint}/bulk`, {
      method: "POST",
      body: JSON.stringify({ emails, subject, html, options }),
    });
  }

  /* ============================================================
   * POST /email/clear-cache  (HR_ADMIN, SUPER_ADMIN)
   * Clear compiled Handlebars template cache
   * ============================================================ */
  async clearTemplateCache() {
    return this.fetchWithErrorHandling(`${this.endpoint}/clear-cache`, {
      method: "POST",
    });
  }

  /* ============================================================
   * POST /email/send  (HR_ADMIN, SUPER_ADMIN)
   * Send a custom one-off email
   * @param {object} payload
   * @param {string|string[]} payload.to
   * @param {string}   payload.subject
   * @param {string}   [payload.html]
   * @param {string}   [payload.text]
   * @param {Array}    [payload.attachments] - nodemailer attachment format
   * ============================================================ */
  async sendCustomEmail({ to, subject, html, text, attachments }) {
    if (!to) throw new Error("Recipient 'to' is required");
    if (!subject) throw new Error("Subject is required");
    if (!html && !text) throw new Error("Either html or text content is required");

    return this.fetchWithErrorHandling(`${this.endpoint}/send`, {
      method: "POST",
      body: JSON.stringify({ to, subject, html, text, attachments }),
    });
  }

  /* ============================================================
   * Convenience: file → base64 attachment (browser)
   * @param {File} file
   * @returns {Promise<{filename, content, contentType}>}
   * ============================================================ */
  static async fileToAttachment(file) {
    if (!file) throw new Error("File is required");

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
      reader.onload = () => {
        const base64 = String(reader.result).split(",")[1];
        resolve({
          filename: file.name,
          content: base64,
          contentType: file.type || "application/octet-stream",
        });
      };
      reader.readAsDataURL(file);
    });
  }

  /* ============================================================
   * Convenience: build multiple attachments from FileList
   * @param {FileList|File[]} files
   * ============================================================ */
  static async filesToAttachments(files) {
    const arr = Array.from(files || []);
    return Promise.all(arr.map((f) => EmailServiceApi.fileToAttachment(f)));
  }
}

export default new EmailServiceApi();
export { EmailServiceApi };