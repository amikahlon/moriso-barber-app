import { useQuery } from "@tanstack/react-query";
import { usersApi } from "../../../api/users.api";
import { adminKeys } from "../constants/queryKeys";

export const useUsers = () => {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: usersApi.getAll,
    staleTime: 2 * 60 * 1000,
  });
};
