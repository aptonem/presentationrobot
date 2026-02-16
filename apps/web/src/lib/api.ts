import type { GeneratedDeck } from "@presentationrobot/shared";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

type LoginResponse = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
};

type GenerationPayload = {
  topic: string;
  audience: string;
  tone: string;
  language: string;
  slideCount: number;
};

export async function login(): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    credentials: "include"
  });

  if (!response.ok) {
    throw new Error("Login failed");
  }

  return response.json() as Promise<LoginResponse>;
}

export async function getMe(accessToken: string): Promise<LoginResponse["user"]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  if (!response.ok) {
    throw new Error("Unauthorized");
  }
  const data = (await response.json()) as { user: LoginResponse["user"] };
  return data.user;
}

export async function submitGenerationJob(accessToken: string, payload: GenerationPayload): Promise<{ jobId: string | number }> {
  const response = await fetch(`${API_BASE_URL}/api/v1/generation/jobs`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Failed to queue generation job");
  }

  return response.json() as Promise<{ jobId: string | number }>;
}

export type GenerationJobStatus = {
  jobId: string | number;
  state: string;
  result?: GeneratedDeck;
  failureReason?: string;
};

export async function getGenerationJob(accessToken: string, jobId: string): Promise<GenerationJobStatus> {
  const response = await fetch(`${API_BASE_URL}/api/v1/generation/jobs/${jobId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  if (!response.ok) {
    throw new Error("Failed to fetch job status");
  }
  return response.json() as Promise<GenerationJobStatus>;
}

export type ExportStatus = {
  exportId: string;
  state: string;
  failureReason?: string;
  downloadUrl?: string;
};

export async function createPptxExport(accessToken: string, generationJobId: string): Promise<{ exportId: string }> {
  const response = await fetch(`${API_BASE_URL}/api/v1/exports/pptx`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ generationJobId })
  });
  if (!response.ok) {
    throw new Error("Failed to create export");
  }
  return response.json() as Promise<{ exportId: string }>;
}

export async function getExportStatus(accessToken: string, exportId: string): Promise<ExportStatus> {
  const response = await fetch(`${API_BASE_URL}/api/v1/exports/${exportId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  if (!response.ok) {
    throw new Error("Failed to fetch export status");
  }
  return response.json() as Promise<ExportStatus>;
}

export function getExportDownloadUrl(exportId: string): string {
  return `${API_BASE_URL}/api/v1/exports/${exportId}/download`;
}
