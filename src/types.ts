export interface DeployResponse {
  success: boolean;
  siteId: string;
  subdomain: string;
  url: string;
  expiresAt: string;
  durationMinutes: number;
  message?: string;
}

export interface StatusResponse {
  hasActiveSite: boolean;
  siteId?: string;
  subdomain?: string;
  url?: string;
  createdAt?: string;
  expiresAt?: string;
  remainingMinutes?: number;
}

export interface DeleteResponse {
  success: boolean;
  message: string;
}

export interface ErrorResponse {
  error: string;
  code?: 'ACTIVE_SITE_EXISTS' | 'FILE_TOO_LARGE' | 'INVALID_DURATION' | 'INVALID_FILES' | 'SUBDOMAIN_TAKEN';
  activeSite?: {
    siteId: string;
    url: string;
    expiresAt: string;
  };
}

export interface DeployOptions {
  directory?: string;
  time?: number;
  name?: string;
  qr?: boolean;
  replace?: boolean;
  server?: string;
}
