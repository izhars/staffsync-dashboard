// src/services/uploadService.js
import UploadApi from '../api/UploadApi';

class UploadService {
  // Upload single file with progress tracking
  // In UploadService.js
  static async uploadSingleFile(file, type = 'chat', messageId = null, userId = null, onProgress = null) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', type);

      if (messageId) formData.append('messageId', messageId);
      if (userId) formData.append('userId', userId);

      const response = await UploadApi.upload('/upload/upload', formData, onProgress);

      // Server returns: {url, publicId, originalName, size, mimeType, type, dimensions}
      const serverData = response.data.file || response.data; // FIXED: Access the file object

      console.log('📦 UploadService received:', serverData); // Add logging

      // Format for socket emission (MUST include url and publicId!)
      const formattedForSocket = {
        type: serverData.type || (serverData.mimeType?.startsWith('image/') ? 'image' : 'file'),
        url: serverData.url, // THIS MUST BE INCLUDED
        filename: serverData.filename || serverData.originalName || file.name,
        size: serverData.size || file.size,
        publicId: serverData.publicId, // THIS MUST BE INCLUDED
        mimeType: serverData.mimeType || file.type,
        ...(serverData.dimensions && {
          width: serverData.dimensions.width,
          height: serverData.dimensions.height
        })
      };

      // Also format for frontend display
      const formattedForFrontend = {
        type: serverData.type || (serverData.mimeType?.startsWith('image/') ? 'image' : 'file'),
        url: serverData.url,
        fileName: serverData.filename || serverData.originalName || file.name,
        fileSize: serverData.size || file.size,
        mimeType: serverData.mimeType || file.type,
        publicId: serverData.publicId,
        ...(serverData.dimensions && { dimensions: serverData.dimensions })
      };

      return {
        success: true,
        socketData: formattedForSocket, // Make sure this has url and publicId
        file: formattedForFrontend
      };
    } catch (error) {
      console.error('Upload error:', error);
      throw this.handleUploadError(error);
    }
  }

  // Upload multiple files
  static async uploadMultipleFiles(files, type = 'chat', onProgress = null) {
    try {
      const formData = new FormData();
      files.forEach((file, index) => {
        formData.append('files', file);
      });
      formData.append('type', type);

      const response = await UploadApi.upload('/upload/upload-multiple', formData, onProgress);
      return response.data;
    } catch (error) {
      console.error('Multiple upload error:', error);
      throw this.handleUploadError(error);
    }
  }

  // Delete file
  static async deleteFile(publicId, resourceType = 'image') {
    try {
      const response = await UploadApi.delete(
        `/upload/delete/${encodeURIComponent(publicId)}?resourceType=${resourceType}`
      );
      return response.data;
    } catch (error) {
      console.error('Delete error:', error);
      throw error;
    }
  }

  // Get signed upload URL
  static async getSignedUploadUrl(folder = 'chat_attachments', transformation = null) {
    try {
      const params = new URLSearchParams();
      if (folder) params.append('folder', folder);
      if (transformation) params.append('transformation', JSON.stringify(transformation));

      const response = await UploadApi.get(`/upload/sign-upload?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Sign upload error:', error);
      throw error;
    }
  }

  // Validate file
  static validateFile(file, maxSizeMB = 25, allowedTypes = null) {
    return new Promise((resolve, reject) => {
      // Size validation
      const maxSize = maxSizeMB * 1024 * 1024;
      if (file.size > maxSize) {
        reject(new Error(`File size exceeds ${maxSizeMB}MB limit`));
        return;
      }

      // File type validation
      const allowedMimeTypes = allowedTypes || [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
        'video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain', 'text/csv',
        'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed',
        'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/webm'
      ];

      const allowedExtensions = [
        '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
        '.mp4', '.mov', '.avi', '.mkv', '.webm',
        '.pdf',
        '.doc', '.docx',
        '.xls', '.xlsx',
        '.ppt', '.pptx',
        '.txt', '.csv',
        '.zip', '.rar', '.7z',
        '.mp3', '.wav', '.m4a', '.ogg', '.webm'
      ];

      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

      // Check MIME type and extension
      const isValidMimeType = allowedMimeTypes.includes(file.type);
      const isValidExtension = allowedExtensions.includes(fileExtension);

      if (!isValidMimeType && !isValidExtension) {
        reject(new Error(`File type not supported: ${file.name}. Supported types: Images, Videos, PDFs, Documents, Spreadsheets, Presentations, Text files, Archives, Audio files`));
        return;
      }

      // Check for empty files
      if (file.size === 0) {
        reject(new Error('File is empty'));
        return;
      }

      // Check for potentially dangerous file types
      const dangerousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.js', '.vbs', '.ps1'];
      if (dangerousExtensions.includes(fileExtension)) {
        reject(new Error('For security reasons, executable files are not allowed'));
        return;
      }

      resolve();
    });
  }

  // Format file size
  static formatFileSize(bytes) {
    if (bytes === null || bytes === undefined || bytes === '') return '';
    const n = Number(bytes);
    if (!Number.isFinite(n) || n < 0) return '';
    if (n === 0) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(1) + ' GB';
  }

  // Get file MIME type
  static getFileMimeType(file) {
    return file.type || 'application/octet-stream';
  }

  // Get file icon based on type
  static getFileIcon(file) {
    const mimeType = this.getFileMimeType(file);
    const name = file.name.toLowerCase();

    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎬';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || name.includes('.doc')) return '📝';
    if (mimeType.includes('excel') || name.includes('.xls')) return '📊';
    if (mimeType.includes('powerpoint') || name.includes('.ppt')) return '📈';
    if (mimeType.includes('zip') || name.includes('.rar') || name.includes('.7z')) return '🗜️';
    if (mimeType.includes('text') || name.includes('.txt') || name.includes('.csv')) return '📃';
    return '📎';
  }

  // Handle upload errors
  static handleUploadError(error) {
    if (error.message?.includes('network')) {
      return new Error('Network error. Please check your connection');
    } else if (error.status === 413) {
      return new Error('File too large. Maximum size is 25MB');
    } else if (error.status === 415) {
      return new Error('Unsupported file type');
    } else if (error.status === 401) {
      return new Error('Session expired. Please login again');
    } else {
      return error;
    }
  }

}

export default UploadService;