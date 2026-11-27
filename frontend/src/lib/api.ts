import { ENV } from "@/config/env";
import { ApiResponse } from "@/types/common";

export type { ApiResponse };

export interface PublishValidationError {
  missing_title?: boolean;
  missing_description?: boolean;
  missing_category?: boolean;
  missing_modules?: boolean;
  missing_lessons?: boolean;
}

export class ApiError extends Error {
  status: number;
  data?: unknown;
  validationErrors?: PublishValidationError;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;

    // Extract structured validation errors if present
    if (data && typeof data === "object" && data !== null) {
      const errorData = data as Record<string, unknown>;
      if (errorData.error && typeof errorData.error === "object") {
        const errorObj = errorData.error as Record<string, unknown>;
        // Check if it's a structured publish validation error
        if (
          typeof errorObj.missing_title === "boolean" ||
          typeof errorObj.missing_description === "boolean" ||
          typeof errorObj.missing_category === "boolean" ||
          typeof errorObj.missing_modules === "boolean" ||
          typeof errorObj.missing_lessons === "boolean"
        ) {
          this.validationErrors = errorObj as PublishValidationError;
        }
      }
    }
  }
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${ENV.API_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  // Only set application/json if not sending FormData
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  // Attach token if present in localStorage (client-side only)
  if (typeof window !== "undefined") {
    const isAdminEndpoint = endpoint.startsWith("/admin") || endpoint.startsWith("admin");
    const adminToken = localStorage.getItem("adadinext_admin_token");
    const userToken = localStorage.getItem("adadinext_token");

    // For admin endpoints, prioritize dedicated admin session so student logins never overwrite admin access!
    const token = isAdminEndpoint ? (adminToken || userToken) : (userToken || adminToken);
    if (token && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data: ApiResponse<T> = await response.json().catch(() => ({
      success: false,
      error: "Failed to parse response from server",
    }));

    if (!response.ok || !data.success) {
      const errorMessage =
        data.error || data.message || `Request failed with status ${response.status}`;
      throw new ApiError(errorMessage, response.status, data);
    }

    return data;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : "Unable to connect to server.";
    throw new ApiError(message, 0);
  }
}

export interface BlobResponse {
  blob: Blob;
  filename: string;
  contentType: string;
}

export async function apiBlobRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<BlobResponse> {
  const url = `${ENV.API_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  // Attach token if present in localStorage (client-side only)
  if (typeof window !== "undefined") {
    const isAdminEndpoint = endpoint.startsWith("/admin") || endpoint.startsWith("admin");
    const adminToken = localStorage.getItem("adadinext_admin_token");
    const userToken = localStorage.getItem("adadinext_token");

    const token = isAdminEndpoint ? (adminToken || userToken) : (userToken || adminToken);
    if (token && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMessage = `Request failed with status ${response.status}`;
      try {
        const errorJson = await response.json();
        errorMessage = errorJson.error || errorJson.message || errorMessage;
      } catch {
        // Fallback to generic message
      }
      throw new ApiError(errorMessage, response.status);
    }

    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const disposition = response.headers.get("content-disposition") || "";
    let filename = "document";
    const filenameMatch = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (filenameMatch && filenameMatch[1]) {
      filename = filenameMatch[1].replace(/['"]/g, "").trim();
    }

    const blob = await response.blob();
    return { blob, filename, contentType };
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : "Unable to download file.";
    throw new ApiError(message, 0);
  }
}
