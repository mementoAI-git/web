"use client";

import Axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { CHAT_FEATURES_HEADER, createChatFrameReader } from "./chat-stream-frames";
import type { IResponse, MutationFetcher } from "./interface";
import { toast } from "sonner";
import { isEmpty } from "@/utility";
import { storageKeys } from "@/utility/constant";
import { authService } from "@/utility/auth-service";
import {
  notifySubscriptionGate,
  parseSubscriptionGateFromBody,
} from "@/features/pricing/subscription-errors";
import endpoint from "./endpoint";
import { getMementoClientHeaders } from "./client-metadata";
import { currentDigitalMindHeaders } from "@/features/chat/digital-mind";
import {
  extractSession,
  normalizeApiError,
  normalizeApiResponse,
} from "./contract-adapter";

const baseURL = import.meta.env.VITE_API_BASE_URL;

const axios = Axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
    ...getMementoClientHeaders(),
  },
});

if (import.meta.env.DEV) {
  (await import("@/dev/preview-transport")).installPreviewAxios(axios);
}

/**
 * The error text a member sees. Server faults and transport errors carry
 * wording like "Internal server error" or "Request failed with status code
 * 500"; those become plain copy. Messages the API wrote for members stay.
 */
export function memberFacingError(error: AxiosError<IResponse>): string {
  const serverMessage = error.response?.data?.message;
  if (!error.response) {
    return "Couldn’t reach Memento. Check your connection and try again.";
  }
  if (
    typeof serverMessage !== "string" ||
    !serverMessage.trim() ||
    /internal server error|status code \d+/i.test(serverMessage)
  ) {
    return "Something went wrong on our side. Please try again.";
  }
  return serverMessage;
}

function readAuthFromStorage(): { access_token?: string } | null {
  try {
    const raw = localStorage.getItem(storageKeys.auth);
    if (!raw) return null;
    return JSON.parse(raw) as { access_token?: string };
  } catch {
    return null;
  }
}

function isPublicAuthRequest(url?: string): boolean {
  const path = url?.split("?")[0] ?? "";
  return path.startsWith("/auth/") &&
    !path.startsWith("/auth/passkey/register/") &&
    !path.startsWith("/auth/logout");
}

axios.interceptors.request.use((config) => {
  if (isPublicAuthRequest(config.url)) return config;
  const auth = readAuthFromStorage();
  if (auth?.access_token) {
    const { access_token } = auth;
    config.headers.Authorization = `Bearer ${access_token}`;
  }
  // Chat and voice requests carry your Memento's chosen name, as in the app.
  if ((config.url ?? "").startsWith("/ai/")) {
    for (const [name, value] of Object.entries(currentDigitalMindHeaders())) config.headers.set(name, value);
  }

  return config;
});

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !isPublicAuthRequest(originalRequest.url)) {
      if (originalRequest._retry) {
        authService.clearAuth();
        authService.redirectToLoginWithPath();
        return Promise.reject(error);
      }
      originalRequest._retry = true;
      const authData = authService.getAuthData();
      if (!authData || authService.isRefreshTokenExpired(authData)) {
        authService.clearAuth();
        authService.redirectToLoginWithPath();
        return Promise.reject(error);
      }
      try {
        const newAuthData = await authService.refreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${newAuthData.access_token}`;
        return axios(originalRequest);
      } catch (refreshError) {
        // Preserve a 429/5xx refresh error so consumers do not retry the original 401.
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export const fetcher = <T = unknown>(url: string): Promise<IResponse<T>> => {
  return handleRequest<T>("get", url);
};

export const getFetcher: MutationFetcher = async (url, body) => {
  return handleRequest("get", url, body);
};

export const postFetcher: MutationFetcher = async (url, body) => {
  const result = await handleRequest("post", url, body);

  const session = extractSession(result);
  if (session) {
    authService.setAuthData(session);
  }
  return result;
};

export const putFetcher: MutationFetcher = async (url, body) => {
  return handleRequest("put", url, body);
};

export const deleteFetcher: MutationFetcher = async (url, body = { arg: {} }) => {
  return handleRequest("delete", url, body);
};

export const fileUploadFetcher = async (url: string, { arg }: { arg: Record<string, unknown> & { file?: File; onProgress?: (p: number) => void; signal?: AbortSignal; /** The caller reports failures itself. */ quiet?: boolean; timeout?: number } }) => {
  const { file, onProgress, signal, quiet, timeout, ...payload } = arg;
  const formData = new FormData();
  if (file) {
    formData.append("file", file, file.name);
  }

  if (!isEmpty(payload)) {
    Object.entries(payload).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((v) => formData.append(key, String(v)));
      } else {
        formData.append(key, String(value));
      }
    });
  }

  try {
    const config: AxiosRequestConfig = {
      // Prevent automatic JSON transformation of FormData
      transformRequest: [
        (data: unknown, headers: Record<string, unknown>) => {
          if (typeof FormData !== "undefined" && data instanceof FormData) {
            // Let browser handle multipart encoding
            // @ts-expect-error - headers might be a custom type
            if (typeof headers.setContentType === "function") {
              // @ts-expect-error - headers might be a custom type
              headers.setContentType(undefined);
            }
          }
          return data;
        },
      ],
    };

    if (timeout !== undefined) config.timeout = timeout;
    if (signal) {
      config.signal = signal;
    }

    if (onProgress) {
      config.onUploadProgress = (event: AxiosProgressEvent) => {
        if (event.total) {
          const percent = Math.round((event.loaded * 80) / event.total);
          onProgress(percent);
        }
      };
    }

    const res = await axios.post(url, formData, config);

    if (res.status === 200 && onProgress) {
      onProgress(100);
    }

    return {
      success: true,
      data: res.data.data,
      message: res.data.message,
    };
  } catch (error) {
    let message = "Something went wrong";

    if (Axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<IResponse>;
      const status = axiosError.response?.status;
      const data = axiosError.response?.data;

      if ((status === 402 || status === 403) && data && typeof data === "object") {
        const gate = parseSubscriptionGateFromBody(data);
        if (gate) {
          notifySubscriptionGate(gate);
          message =
            typeof (data as IResponse).message === "string" ?
              (data as IResponse).message!
            : "Upgrade to continue uploading.";
          return {
            success: false,
            data: null,
            message,
            subscriptionGate: true as const,
          };
        }
      }

      message = memberFacingError(axiosError);

      if (!quiet) toast.error(message);

      return {
        success: false,
        data: null,
        message,
      };
    }
    if (!quiet) toast.error(message);

    return { success: false, data: null, message };
  }
};

export const streamlineFetcher = async (url: string, { arg }: { arg: Record<string, unknown> & { onChunk: (chunk: string) => void; onMeta?: (meta: { model?: string }) => void; onStatus?: (status: string) => void; signal?: AbortSignal } }) => {
  const { onChunk, onMeta, onStatus, signal, ...payload } = arg;
  const auth = readAuthFromStorage();

  const response = await fetch(`${baseURL}${url}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getMementoClientHeaders(),
      ...CHAT_FEATURES_HEADER,
      ...currentDigitalMindHeaders(),
      Authorization: `Bearer ${auth?.access_token}`,
    },
    signal,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || "Couldn’t load the response. Please try again.");
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response received. Please try again.");
  const decoder = new TextDecoder("utf-8");
  const headerModel = response.headers.get("x-ai-model");
  if (headerModel) onMeta?.({ model: headerModel });
  const readFrames = createChatFrameReader({ status: onStatus, model: (model) => onMeta?.({ model }) });
  const emit = (text: string) => {
    const reply = readFrames(text);
    if (reply) onChunk(reply);
  };
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (value !== undefined && value.byteLength > 0) emit(decoder.decode(value, { stream: true }));
      if (done) {
        emit(decoder.decode());
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
};

/**
 * POST JSON without surfacing error toasts (e.g. background offline queue sync).
 * Returns whether the server responded with a successful payload.
 */
export async function postJsonQuiet(url: string, body: unknown): Promise<boolean> {
  try {
    const res = await axios.post(url, body, {
      headers: { "Content-Type": "application/json" },
    });
    const payload = res.data as { status?: number; success?: boolean } | undefined;
    if (res.status !== 200) return false;
    if (payload?.success === false) return false;
    if (typeof payload?.status === "number" && payload.status >= 400) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Transcribe transient audio or an existing file, retaining errors for inline recovery.
 * `cleanup` is for dictation into a text box: fillers go, and self-corrections keep only
 * the final version. Recordings kept as memories stay word-for-word.
 */
export async function transcribeAudio(
  recording: string | File,
  signal?: AbortSignal,
  { cleanup = false }: { cleanup?: boolean } = {},
): Promise<{ full_text?: string }> {
  try {
    const body = typeof recording === "string" ? { file_id: recording } : new FormData();
    if (body instanceof FormData) {
      body.append("file", recording as File, (recording as File).name);
      if (cleanup) body.append("cleanup", "true");
    }
    const res = await axios.post(endpoint.transcription, body, {
      signal,
      headers: { "Content-Type": body instanceof FormData ? undefined : "application/json" },
    });
    const payload = res.data as { success?: boolean; message?: string; data?: { full_text?: string } } | undefined;
    if (res.status !== 200 || payload?.success === false || !payload?.data) {
      throw new Error(payload?.message || "Your recording couldn’t be transcribed. Try again.");
    }
    return payload.data;
  } catch (error) {
    if (Axios.isAxiosError(error)) {
      const response = error.response?.data as { message?: string } | undefined;
      throw new Error(response?.message || "Couldn’t reach transcription. Check your connection and try again.");
    }
    throw error;
  }
}

/** Background Quick Capture transcription must not produce an unhandled rejection. */
export async function postTranscribeQuiet(file_id: string): Promise<{ full_text?: string } | null> {
  try {
    return await transcribeAudio(file_id);
  } catch {
    return null;
  }
}

const handleRequest = async <T = unknown>(
  method: string,
  url: string,
  body?: { arg?: unknown },
): Promise<IResponse<T>> => {
  try {
    const res = await axios({
      method,
      url,
      data: method === "get" ? {} : body?.arg,
      params: method === "get" ? body?.arg : {},
      headers: { "Content-Type": "application/json" },
    });

    return normalizeApiResponse<T>(res.data);
  } catch (error) {
    let message = "Something went wrong";

    if (Axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<IResponse>;
      message = memberFacingError(axiosError);

      if (method !== "get") {
        toast.error(message);
      }

      throw normalizeApiError(
        axiosError.response?.data,
        axiosError.response?.status,
        message,
      );
    }

    if (method !== "get") {
      toast.error(message);
    }
    throw normalizeApiError(null, undefined, message);
  }
};
