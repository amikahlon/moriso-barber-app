import { Stack } from "expo-router/stack";

import { useTheme } from "../../../src/theme";

/** "פרופיל" and the pages it opens. Each page draws its own title and back capsule. */
export default function ProfileLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
