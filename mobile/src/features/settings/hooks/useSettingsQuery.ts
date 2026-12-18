import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../../../api/settings.api";
import { settingsQueryKeys } from "../constants/queryKeys";

export const useSettingsQuery = () => {
  return useQuery({
    queryKey: settingsQueryKeys.settings,
    queryFn: settingsApi.get,
    staleTime: 10 * 60 * 1000,
  });
};
