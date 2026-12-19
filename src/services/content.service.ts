import "server-only";

import { API_ENDPOINTS } from "@/constants/api";
import { backendApi } from "@/lib/api/server-api";
import type { FaqDto, FaqGroup } from "@/types/content";

const OTHER_CATEGORY = "other";

function categoryTitle(category: string): string {
  const words = category.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function bySortOrder(a: FaqDto, b: FaqDto): number {
  return (a.sortOrder ?? Number.POSITIVE_INFINITY) - (b.sortOrder ?? Number.POSITIVE_INFINITY) || 0;
}

/** FAQs from GET /content/faqs, grouped by category; groups and items follow `sortOrder`, then arrival order. */
export async function getFaqs(): Promise<FaqGroup[]> {
  const faqs = await backendApi.get<FaqDto[]>(API_ENDPOINTS.content.faqs);
  const groups = new Map<string, FaqGroup>();
  const sorted = (Array.isArray(faqs) ? faqs : []).toSorted(bySortOrder);

  for (const faq of sorted) {
    if (!faq.question?.trim() || !faq.answer?.trim()) continue;
    const category = faq.category?.trim().toLowerCase() || OTHER_CATEGORY;
    let group = groups.get(category);
    if (!group) {
      group = { category, title: categoryTitle(category), items: [] };
      groups.set(category, group);
    }
    group.items.push({ question: faq.question.trim(), answer: faq.answer.trim() });
  }

  return [...groups.values()];
}
