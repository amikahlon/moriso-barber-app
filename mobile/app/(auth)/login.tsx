import { useEffect, useRef } from "react";
import { View, type TextInputInstance } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Controller } from "react-hook-form";

import { useLoginForm } from "../../src/features/auth/hooks";
import { haptics, space } from "../../src/theme";
import { Button, Notice, TextField, ThemedText } from "../../src/ui";

export default function LoginScreen() {
  const { authError, control, handleSubmit, formState, onSubmit } = useLoginForm();
  const { errors, isSubmitting } = formState;
  const passwordRef = useRef<TextInputInstance>(null);
  const submit = handleSubmit(onSubmit);

  useEffect(() => {
    if (authError) haptics.error();
  }, [authError]);

  return (
    // Fades in when switching from sign-up; the card around it stays put.
    <Animated.View entering={FadeIn.duration(220)} style={{ gap: space.lg }}>
      <ThemedText variant="subhead" tone="muted">
        היכנס כדי לקבוע ולנהל את התורים שלך.
      </ThemedText>

        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              label="אימייל"
              placeholder="name@example.com"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              // "username" pairs this field with the password for iOS Keychain autofill.
              textContentType="username"
              autoComplete="email"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <TextField
              ref={passwordRef}
              label="סיסמה"
              placeholder="הסיסמה שלך"
              password
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
              error={errors.password?.message}
            />
          )}
        />

        {authError ? <Notice title="לא הצלחנו להתחבר" message={authError} /> : null}

        <Button variant="primary" label="התחברות" loading={isSubmitting} onPress={() => void submit()} />
    </Animated.View>
  );
}
