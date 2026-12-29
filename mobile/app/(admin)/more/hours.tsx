/**
 * Admin "שעות קבועות": the usual hours of each weekday. Every open day uses
 * its weekday's hours unless it has its own, and opening a day offers them.
 */
import { Fragment, useState } from "react";
import { SymbolView } from "../../../src/ui/Symbol";

import { AdminPage } from "../../../src/features/admin/components/AdminPage";
import { WEEKDAYS, WeekdaySheet, byStart, rangeLabel } from "../../../src/features/admin/components/hours";
import { useDefaultHours } from "../../../src/features/admin/hooks";
import { useTheme } from "../../../src/theme";
import { Group, GroupRow, GroupSeparator, LoadFailed, LogoLoader, PageSection, StaleNotice } from "../../../src/ui";

export default function AdminWeeklyHoursScreen() {
  const { colors } = useTheme();
  const { defaultHours, isLoading, isLoadingError, refetch, query } = useDefaultHours();
  const [weekday, setWeekday] = useState<number | null>(null);

  return (
    <AdminPage title="שעות קבועות" back="more">
      <StaleNotice query={query} />
      <PageSection label="יום שנפתח עובד לפי השעות של היום שלו בשבוע, אלא אם קבעת לו שעות אחרות.">
        {isLoading ? (
          <LogoLoader label="טוען שעות קבועות" style={{ minHeight: 320 }} />
        ) : isLoadingError ? (
          <LoadFailed what="את השעות הקבועות" onRetry={() => void refetch()} />
        ) : (
          <Group>
            {WEEKDAYS.map((day, index) => {
              const hours = byStart(defaultHours.filter((hour) => hour.dayOfWeek === day.value));
              return (
                <Fragment key={day.value}>
                  {index > 0 ? <GroupSeparator /> : null}
                  <GroupRow
                    leading={
                      <SymbolView
                        name={hours.length ? "clock" : "moon.zzz"}
                        size={18}
                        tintColor={hours.length ? colors.accent : colors.textMuted}
                      />
                    }
                    title={`יום ${day.label}`}
                    subtitle={hours.length ? hours.map(rangeLabel).join(", ") : "סגור"}
                    chevron
                    onPress={() => setWeekday(day.value)}
                  />
                </Fragment>
              );
            })}
          </Group>
        )}
      </PageSection>

      <WeekdaySheet weekday={weekday} onClose={() => setWeekday(null)} />
    </AdminPage>
  );
}
