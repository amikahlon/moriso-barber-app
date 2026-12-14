import { Stack } from "expo-router/stack";

import { useTheme } from "../../../src/theme";

/** "הגדרות" (route more) and the pages it opens. Each page draws its own title and back capsule (AdminPage). */
export default function MoreLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
