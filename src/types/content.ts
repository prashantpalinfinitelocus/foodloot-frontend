export interface FaqDto {
  question: string;
  answer: string;
  category?: string;
  sortOrder?: number;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqGroup {
  category: string;
  title: string;
  items: FaqItem[];
}
