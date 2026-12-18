import { useEffect, useRef } from "react";
import { type TextInputInstance } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Controller } from "react-hook-form";

import { BirthDateField } from "../../src/features/auth/components";
import { useRegisterForm } from "../../src/features/auth/hooks";
import { haptics, space } from "../../src/theme";
import { Button, Notice, TextField, ThemedText } from "../../src/ui";

/**
 * Sign-up: what we need first (name, email, password), then what is optional
 * (phone, birth date), each marked "(לא חובה)". The password rule is shown up
 * front, not only after a failed attempt.
 */
export default function RegisterScreen() {
  const { authError, control, handleSubmit, formState, onSubmit } = useRegisterForm();
  const { errors, isSubmitting } = formState;
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const submit = handleSubmit(onSubmit);

  useEffect(() => {
    if (authError) haptics.error();
  }, [authError]);

  return (
    // Fades in when switching from sign-in; the card around it eases to the new height.
    <Animated.View entering={FadeIn.duration(220)} style={{ gap: space.lg }}>
      <ThemedText variant="subhead" tone="muted">
        כמה פרטים, ואפשר לקבוע תור.
      </ThemedText>

        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <TextField
              label="שם מלא"
              placeholder="איך קוראים לך?"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="words"
              textContentType="name"
              autoComplete="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => emailRef.current?.focus()}
              error={errors.fullName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              ref={emailRef}
              label="אימייל"
              placeholder="name@example.com"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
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
              placeholder="בחר סיסמה"
              password
              helper="לפחות 8 תווים"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="none"
              autoCorrect={false}
              // Lets iOS offer a strong password and save it to the Keychain.
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => phoneRef.current?.focus()}
              error={errors.password?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <TextField
              ref={phoneRef}
              label="טלפון"
              optional
              placeholder="050-000-0000"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              error={errors.phone?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="birthDate"
          render={({ field }) => (
            <BirthDateField
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.birthDate?.message}
            />
          )}
        />

        {authError ? <Notice title="לא הצלחנו ליצור חשבון" message={authError} /> : null}

        <Button variant="primary" label="יצירת חשבון" loading={isSubmitting} onPress={() => void submit()} />
    </Animated.View>
  );
}
