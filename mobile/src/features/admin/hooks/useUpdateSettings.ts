import { useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "../../../api/settings.api";
import { settingsQueryKeys } from "../../settings/constants/queryKeys";
import type { BusinessSettings } from "../../../types";

export const useUpdateSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: Partial<Omit<BusinessSettings, "id">>) =>
      settingsApi.update(dto),
    onSuccess: (updated) => {
      queryClient.setQueryData(settingsQueryKeys.settings, updated);
    },
  });
};
