import type { ComponentProps } from "react";
import type { Href } from "expo-router";

import { BackButton, Page } from "../../../ui";

/** The tab roots a page can be pushed from, with the label its back control shows. */
const PARENTS = {
  more: { label: "הגדרות", href: "/(admin)/more" },
} as const satisfies Record<string, { label: string; href: Href }>;

type AdminPageProps = Omit<ComponentProps<typeof Page>, "header" | "bottom"> & {
  /** A page pushed from a tab root: a back control above the title, on the right where Hebrew starts. */
  back?: keyof typeof PARENTS;
};

/**
 * An admin page: the shared Page above the admin tab bar. Pushed pages get a
 * back capsule (chevron pointing right, "הגדרות") instead of a
 * native header, so the large title stays the page's one heading.
 */
export function AdminPage({ back, ...props }: AdminPageProps) {
  return <Page {...props} bottom="tabBar" header={back ? <BackButton {...PARENTS[back]} /> : undefined} />;
}
