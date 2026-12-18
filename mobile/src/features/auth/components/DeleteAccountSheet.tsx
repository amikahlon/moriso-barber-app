import { useState } from "react";
import { View } from "react-native";
import { SymbolView } from "../../../ui/Symbol";

import { haptics, space, useTheme } from "../../../theme";
import { Button, Group, GroupRow, GroupSeparator, Notice, Sheet, TextField, ThemedText } from "../../../ui";
import { useAuth } from "../../../hooks";
import { useDeleteAccount } from "../hooks";

/** The word the customer types to confirm. A tap alone can never delete an account. */
const CONFIRM_WORD = "מחיקה";

const WHAT_IS_DELETED = ["הפרטים האישיים שלך", "כל התורים שלך, גם הקרובים", "כרטיסיית הניקובים וכל הניקובים שצברת"];

/**
 * Deleting the account is its own deliberate step: a sheet that says what is
 * lost, offers sign-out instead (the action people usually meant), and only
 * deletes after the customer types the confirm word.
 */
export function DeleteAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { signOut, isSigningOut } = useAuth();
  const deleteAccount = useDeleteAccount();
  const [typed, setTyped] = useState("");
  const [failed, setFailed] = useState(false);
  const confirmed = typed.trim() === CONFIRM_WORD;

  const close = () => {
    setTyped("");
    setFailed(false);
    onClose();
  };

  const remove = () => {
    setFailed(false);
    haptics.confirm();
    deleteAccount.mutate(undefined, {
      onError: () => {
        haptics.error();
        setFailed(true);
      },
    });
  };

  return (
    <Sheet visible={visible} title="מחיקת החשבון" onClose={close}>
      <View style={{ gap: space.xs }}>
        <ThemedText variant="title">המחיקה היא לצמיתות</ThemedText>
        <ThemedText variant="body" tone="muted">
          אי אפשר לשחזר את החשבון אחרי המחיקה. אלה יימחקו:
        </ThemedText>
      </View>

      <Group>
        {WHAT_IS_DELETED.map((item, index) => (
          <View key={item}>
            {index > 0 ? <GroupSeparator /> : null}
            <GroupRow
              leading={<SymbolView name="minus.circle" tintColor={colors.destructive} size={20} />}
              title={<ThemedText variant="body">{item}</ThemedText>}
            />
          </View>
        ))}
      </Group>

      <View style={{ gap: space.sm }}>
        <ThemedText variant="subhead" tone="muted">
          רצית רק לצאת מהחשבון? התנתקות לא מוחקת כלום.
        </ThemedText>
        <Button
          label={isSigningOut ? "מתנתק..." : "התנתקות במקום"}
          icon="rectangle.portrait.and.arrow.right"
          disabled={isSigningOut || deleteAccount.isPending}
          onPress={() => void signOut()}
        />
      </View>

      <View style={{ gap: space.md }}>
        <TextField
          label={`כדי לאשר, הקלד: ${CONFIRM_WORD}`}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          keyboardType="default"
          returnKeyType="done"
          editable={!deleteAccount.isPending}
        />
        <Button
          label="מחיקת החשבון לצמיתות"
          icon="trash"
          tone="destructive"
          disabled={!confirmed}
          loading={deleteAccount.isPending}
          onPress={remove}
        />
        {failed ? <Notice title="החשבון לא נמחק" message="משהו השתבש. נסה שוב בעוד רגע." /> : null}
      </View>
    </Sheet>
  );
}
