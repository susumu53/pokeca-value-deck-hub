export type BlogArticleType =
  | 'daily-market'
  | 'card-valuation'
  | 'grading-spread'
  | 'exit-strategy';

export interface ArticleComplianceResult {
  valid: boolean;
  errors: string[];
}

export interface GeneratedArticle {
  articleType: BlogArticleType;
  asOfDateJst: string;
  dedupeKey: string;
  title: string;
  categoryName: string;
  keywords: string[];
  htmlBody: string;
  generatedBy: 'gemini' | 'rule-based';
  model?: string;
  targetCardId?: string;
  compliance: ArticleComplianceResult;
}

export interface EditorialCommentary {
  leadParagraph: string;
  analystInsight: string;
  riskNote: string;
  generatedBy: 'gemini' | 'rule-based';
  model?: string;
}

export interface EditorialContext {
  articleType: BlogArticleType;
  asOfDateJst: string;
  headline: string;
  metricsSummary: Record<string, string | number | null>;
  highlights: string[];
  riskFactors: string[];
}
