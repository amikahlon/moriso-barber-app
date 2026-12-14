import type { ReactNode } from "react";
import { View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { radius, space, useTheme } from "../theme";

/**
 * The page's default container: a flat white sheet on the cream background,
 * radius md, no shadow. Use it for anything that is not a list (a picker, a
 * form block). Lists use Group.
 */
export function Surface({
  padded = true,
  style,
  children,
  ...props
}: Omit<ViewProps, "style"> & {
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderCurve: "continuous",
          padding: padded ? space.lg : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
