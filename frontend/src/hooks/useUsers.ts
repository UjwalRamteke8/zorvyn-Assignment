import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi, type User } from "../api/users.api";

export function useUsers() {
  return useQuery<User[], Error>({
    queryKey: ["users", "list"],
    queryFn: () => usersApi.getAll().then((r) => r.data),
  });
}

export function useUser(id: string) {
  return useQuery<User, Error>({
    queryKey: ["users", "detail", id],
    queryFn: () => usersApi.getOne(id).then((r) => r.data),
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation<User, Error, { id: string; role: UserRole }>({
    mutationFn: ({ id, role }) =>
      usersApi.updateRole(id, role).then((r) => r.data),
    onMutate: async ({ id, role }) => {
      await queryClient.cancelQueries({ queryKey: ["users", "detail", id] });
      await queryClient.cancelQueries({ queryKey: ["users", "list"] });

      const previousUser = queryClient.getQueryData<User>(["users", "detail", id]);
      const previousUsers = queryClient.getQueryData<User[]>(["users", "list"]);

      queryClient.setQueryData<User>(["users", "detail", id], { id, role, isActive: true });

      queryClient.setQueryData<User[]>(["users", "list"], (old) =>
        old ? old.map((u) => (u.id === id ? { ...u, role } : u)) : old,
      );

      return { previousUser, previousUsers };
    },
    onError: (err, { id }, context) => {
      if (context?.previousUser !== undefined) {
        queryClient.setQueryData(["users", "detail", id], context.previousUser);
      }
      if (context?.previousUsers !== undefined) {
        queryClient.setQueryData(["users", "list"], context.previousUsers);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users", "list"] });
      queryClient.invalidateQueries({ queryKey: ["users", "detail", id] });
    },
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();

  return useMutation<User, Error, string>({
    mutationFn: (id) =>
      usersApi.deactivate(id).then((r) => r.data),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["users", "detail", id] });
      await queryClient.cancelQueries({ queryKey: ["users", "list"] });

      const previousUser = queryClient.getQueryData<User>(["users", "detail", id]);
      const previousUsers = queryClient.getQueryData<User[]>(["users", "list"]);

      queryClient.setQueryData<User>(["users", "detail", id], {
        ...previousUser,
        isActive: false,
      });

      queryClient.setQueryData<User[]>(["users", "list"], (old) =>
        old ? old.map((u) => (u.id === id ? { ...u, isActive: false } : u)) : old,
      );

      return { previousUser, previousUsers };
    },
    onError: (err, id, context) => {
      if (context?.previousUser !== undefined) {
        queryClient.setQueryData(["users", "detail", id], context.previousUser);
      }
      if (context?.previousUsers !== undefined) {
        queryClient.setQueryData(["users", "list"], context.previousUsers);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users", "list"] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation<User, Error, string>({
    mutationFn: (id) => usersApi.delete(id).then((r) => r.data),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["users", "list"] });
      await queryClient.cancelQueries({ queryKey: ["users", "detail", id] });

      const previousUsers = queryClient.getQueryData<User[]>(["users", "list"]);

      queryClient.setQueryData<User[]>(["users", "list"], (old) =>
        old ? old.filter((u) => u.id !== id) : old,
      );

      return { previousUsers };
    },
    onError: (err, id, context) => {
      if (context?.previousUsers !== undefined) {
        queryClient.setQueryData(["users", "list"], context.previousUsers);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users", "list"] });
    },
  });
}