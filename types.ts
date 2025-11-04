
export interface AuditResult {
  audit_summary: {
    keyword: string;
    url: string;
    overall_score: string;
    summary: string;
  };
  scores: {
    keyword_optimization: string;
    content_structure: string;
    eeat: string;
    readability: string;
    on_page_elements: string;
    content_depth: string;
  };
  issues_found: string[];
  improvement_suggestions: string[];
  optimized_meta: {
    title: string;
    description: string;
  };
  optimized_content: string;
  faqs: {
    question: string;
    answer: string;
  }[];
  recommended_schema: string;
  seo_score_comparison: {
    before: string;
    after: string;
  };
  generated_by: string;
}
