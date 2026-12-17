import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { recordsApi, type FinancialRecord } from "../api/records.api";
import type { RecordFilters } from "../types";

export function useRecords(filters?: RecordFilters) {
  return useQuery<FinancialRecord[], Error>({
    queryKey: ["records", "list", filters],
    queryFn: () => recordsApi.getAll(filters).then((r) => r.data),
    keepPreviousData: true,
  });
}

export function useCreateRecord() {
  const queryClient = useQueryClient();

  return useMutation<
    FinancialRecord,
    Error,
    z.infer<typeof recordFormSchema>,
    unknown
  >({
    mutationFn: (data) => recordsApi.create(data).then((r) => r.data),
    onMutate: async (newRecord) => {
      await queryClient.cancelQueries({ queryKey: ["records", "list"] });
      const previousRecords = queryClient.getQueryData<FinancialRecord[]>([
        "records",
        "list",
      ]);

      queryClient.setQueryData<FinancialRecord[]>(["records", "list"], (old) => [
        ...(old || []),
        newRecord,
      ]);

      return { previousRecords };
    },
    onError: (err, newRecord, context) => {
      if (context?.previousRecords !== undefined) {
        queryClient.setQueryData(
          ["records", "list"],
          context.previousRecords,
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["records", "list"] });
    },
  });
}

export function useUpdateRecord() {
  const queryClient = useQueryClient();

  return useMutation<
    FinancialRecord,
    Error,
    { id: string; data: z.infer<typeof recordFormSchema> },
    unknown
  >({
    mutationFn: ({ id, data }) =>
      recordsApi.update(id, data).then((r) => r.data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ["records", "list"] });
      const previousRecords = queryClient.getQueryData<FinancialRecord[]>([
        "records",
        "list",
      ]);

      queryClient.setQueryData<FinancialRecord[]>(["records", "list"], (old) => {
        if (!old) return old;
        return old.map((record) =>
          record.id === id ? { ...record, ...data } : record,
        );
      });

      return { previousRecords };
    },
    onError: (err, { id }, context) => {
      if (context?.previousRecords !== undefined) {
        queryClient.setQueryData(
          ["records", "list"],
          context.previousRecords,
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["records", "list"] });
    },
  });
}

export function useDeleteRecord() {
  const queryClient = useQueryClient();

  return useMutation<
    string,
    Error,
    string,
    unknown
  >({
    mutationFn: (id) => recordsApi.delete(id).then((r) => r.data),
    onMutate: async (idToDelete) => {
      await queryClient.cancelQueries({ queryKey: ["records", "list"] });
      const previousRecords = queryClient.getQueryData<FinancialRecord[]>([
        "records",
        "list",
      ]);

      queryClient.setQueryData<FinancialRecord[]>(["records", "list"], (old) => {
        if (!old) return old;
        return old.filter((record) => record.id !== idToDelete);
      });

      return { previousRecords };
    },
    onError: (err, idToDelete, context) => {
      if (context?.previousRecords !== undefined) {
        queryClient.setQueryData(
          ["records", "list"],
          context.previousRecords,
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["records", "list"] });
    },
  });
}