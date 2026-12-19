import type { ComponentProps } from "react";
import { SymbolView as ExpoSymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";

export type { SFSymbol };

/**
 * The Material Symbol drawn for each SF Symbol the app uses. expo-symbols
 * draws a plain SF name on iOS only; on Android and web it draws nothing, so
 * every name the app passes needs a counterpart here. Add the pair when a new
 * SF Symbol comes into use.
 */
const MATERIAL: Partial<Record<SFSymbol, AndroidSymbol>> = {
  "arrow.uturn.backward": "undo",
  calendar: "calendar_today",
  "calendar.badge.checkmark": "event_available",
  "calendar.badge.clock": "schedule",
  "calendar.badge.minus": "event_busy",
  "calendar.badge.plus": "calendar_add_on",
  checkmark: "check",
  "checkmark.circle.fill": "check_circle",
  "checkmark.seal.fill": "verified",
  "chevron.left": "chevron_left",
  "chevron.right": "chevron_right",
  circle: "radio_button_unchecked",
  clock: "schedule",
  comb: "content_cut",
  "exclamationmark.circle.fill": "error",
  "exclamationmark.triangle.fill": "warning",
  envelope: "mail",
  eye: "visibility",
  "eye.slash": "visibility_off",
  "figure.child": "child_care",
  gearshape: "settings",
  "gearshape.fill": "settings",
  gift: "redeem",
  "gift.fill": "redeem",
  house: "home",
  "house.fill": "home",
  keyboard: "keyboard",
  "location.fill": "near_me",
  "mappin.and.ellipse": "location_on",
  megaphone: "campaign",
  "megaphone.fill": "campaign",
  minus: "remove",
  "minus.circle": "remove_circle",
  "moon.zzz": "bedtime",
  mustache: "face",
  nosign: "block",
  "paintbrush.pointed.fill": "brush",
  person: "person",
  "person.2": "group",
  "person.2.fill": "group",
  "person.badge.plus": "person_add",
  "person.crop.circle": "account_circle",
  "person.text.rectangle": "manage_accounts",
  "person.crop.circle.fill": "account_circle",
  "person.fill": "person",
  phone: "call",
  "phone.fill": "call",
  plus: "add",
  "plus.circle": "add_circle",
  "plus.circle.fill": "add_circle",
  "rectangle.portrait.and.arrow.right": "logout",
  scissors: "content_cut",
  "slider.horizontal.3": "tune",
  "square.and.pencil": "edit_square",
  "square.grid.2x2": "grid_view",
  "text.bubble": "chat_bubble",
  ticket: "confirmation_number",
  "ticket.fill": "confirmation_number",
  trash: "delete",
  "wifi.slash": "wifi_off",
  xmark: "close",
  "xmark.circle": "cancel",
};

type ExpoSymbolProps = ComponentProps<typeof ExpoSymbolView>;

/**
 * expo-symbols' SymbolView with the same props, drawing the matching Material
 * Symbol on Android. A plain SF weight applies on iOS only: on Android every
 * icon uses the regular Material font (each extra weight is another font file
 * in the app).
 */
export function SymbolView({ name, weight, ...props }: ExpoSymbolProps) {
  if (typeof name !== "string") return <ExpoSymbolView name={name} weight={weight} {...props} />;
  if (__DEV__ && process.env.EXPO_OS !== "ios" && !MATERIAL[name]) {
    console.warn(`SymbolView: no Material Symbol for "${name}". Add it to src/ui/Symbol.tsx.`);
  }
  return (
    <ExpoSymbolView
      name={{ ios: name, android: MATERIAL[name], web: MATERIAL[name] }}
      weight={typeof weight === "string" && process.env.EXPO_OS !== "ios" ? undefined : weight}
      {...props}
    />
  );
}
