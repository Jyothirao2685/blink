import { DeployResponse, StatusResponse, DeleteResponse, ErrorResponse } from './types.js';

export class BlinkApi {
  constructor(private baseUrl: string) {
    // Strip trailing slashes
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  /**
   * Deploys a packed website archive to the Blink server.
   */
  async deploy(params: {
    buffer: Buffer;
    machineId: string;
    duration: number;
    alias?: string;
    replace?: boolean;
  }): Promise<DeployResponse> {
    const formData = new FormData();
    const blob = new Blob([params.buffer], { type: 'application/zip' });
    formData.append('archive', blob, 'site.zip');
    formData.append('machineId', params.machineId);
    formData.append('duration', params.duration.toString());

    if (params.alias) {
      formData.append('alias', params.alias);
    }
    if (params.replace) {
      formData.append('replace', 'true');
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/deploy`, {
        method: 'POST',
        body: formData,
        headers: {
          'X-Blink-Machine-Id': params.machineId,
        },
      });
    } catch (err: any) {
      throw new Error(`Failed to connect to Blink server at ${this.baseUrl}: ${err.message}`);
    }

    const data = await response.json();

    if (!response.ok) {
      const err = new Error(data.error || 'Deployment failed') as any;
      err.code = data.code;
      err.activeSite = data.activeSite;
      throw err;
    }

    return data as DeployResponse;
  }

  /**
   * Queries the status of the current active site for this machine.
   */
  async getStatus(machineId: string): Promise<StatusResponse> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/status?machineId=${encodeURIComponent(machineId)}`, {
        method: 'GET',
        headers: {
          'X-Blink-Machine-Id': machineId,
        },
      });
    } catch (err: any) {
      throw new Error(`Failed to connect to Blink server at ${this.baseUrl}: ${err.message}`);
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch status');
    }

    return data as StatusResponse;
  }

  /**
   * Deletes the currently active deployment for this machine.
   */
  async deleteCurrentSite(machineId: string): Promise<DeleteResponse> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/deploy`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Blink-Machine-Id': machineId,
        },
        body: JSON.stringify({ machineId }),
      });
    } catch (err: any) {
      throw new Error(`Failed to connect to Blink server at ${this.baseUrl}: ${err.message}`);
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete site');
    }

    return data as DeleteResponse;
  }
}
