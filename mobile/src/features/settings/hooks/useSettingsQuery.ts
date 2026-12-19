import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../../../api/settings.api";
import { settingsQueryKeys } from "../constants/queryKeys";

export const useSettingsQuery = () => {
  return useQuery({
    queryKey: settingsQueryKeys.settings,
    queryFn: settingsApi.get,
    // Whether booking is open lives here: a minute, so a change reaches customers soon.
    staleTime: 60 * 1000,
  });
};
