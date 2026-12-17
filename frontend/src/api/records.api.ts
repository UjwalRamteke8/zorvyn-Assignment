import { api } from "./client";
import type { FinancialRecord, PaginatedRecord, RecordFilters, TrendPoint, CategoryBreakdownItem } from "../types";
import { recordFormSchema } from "../lib/schemas";

export interface RecordsApiResponse {
  success: true;
  data: FinancialRecord[];
  totalCount: number;
}

export interface CreateRecordResponse {
  success: true;
  message: string;
  data: FinancialRecord;
}

export interface SingleRecordResponse {
  success: true;
  data: FinancialRecord;
}

export interface RecordsErrorResponse {
  success: false;
  message: string;
  statusCode: number;
}

export const recordsApi = {
  async getAll(filters?: RecordFilters): Promise<PaginatedRecord> {
    const params = new URLSearchParams();
    if (filters?.type) params.append("type", filters.type);
    if (filters?.category) params.append("category", filters.category);
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);
    params.append("page", String(1));
    params.append("limit", String(20));

    const response = await api.get<PaginatedRecord>("/records", { params });
    return response.data;
  },

  async create(recordData: z.infer<typeof recordFormSchema>): Promise<CreateRecordResponse> {
    const result = recordFormSchema.safeParse(recordData);
    if (!result.success) {
      throw new Error(result.error.format());
    }
    const response = await api.post<CreateRecordResponse>("/records", recordData);
    return response.data;
  },

  async getOne(id: string): Promise<SingleRecordResponse> {
    const response = await api.get<SingleRecordResponse>(`/records/${id}`);
    return response.data;
  },

  async update(id: string, recordData: z.infer<typeof recordFormSchema>): Promise<CreateRecordResponse> {
    const result = recordFormSchema.safeParse(recordData);
    if (!result.success) {
      throw new Error(result.error.format());
    }
    const response = await api.put<CreateRecordResponse>(`/records/${id}`, recordData);
    return response.data;
  },

  async delete(id: string): Promise<{ success: true; message: string }> {
    const response = await api.delete<{ success: true; message: string }>(`/records/${id}`);
    return response.data;
  },
};