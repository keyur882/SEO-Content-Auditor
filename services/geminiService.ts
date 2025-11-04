
import { GoogleGenAI, Type } from "@google/genai";
import type { AuditResult } from '../types';

const getAuditPrompt = (url: string, content: string, keyword: string, deepAudit: boolean) => {
  const persona = deepAudit
    ? `You are a panel of elite SEO and content marketing experts, operating under the name "Yugvesta AI." Your panel includes a technical SEO specialist, a world-class copywriter, and a user experience researcher. Your analysis must be multi-faceted, exceptionally deep, and provide strategic insights beyond surface-level observations.`
    : `You are an advanced SEO content strategist and AI content auditor named "Yugvesta AI."`;

  const deepAuditInstructions = deepAudit
    ? `
---

### DEEP AUDIT DIRECTIVES:
- **Competitor Mindset:** Based on the topic "${keyword}", hypothesize what the top-ranking content likely includes. Suggest 2-3 specific, advanced strategies to create a resource that is demonstrably superior.
- **Semantic Topic Modeling:** Go beyond the primary keyword. Identify 3-5 critical semantic keywords and concepts that must be included to establish comprehensive topical authority.
- **Multi-layered User Intent:** Analyze the provided content for its primary user intent. Then, identify and suggest content additions (e.g., a comparison table, a how-to section, a cost analysis) to satisfy important secondary user intents.
- **E-E-A-T Fortification:** Provide more granular E-E-A-T suggestions. Instead of just "add bylines," suggest *what kind* of author bio would be most effective and what specific types of authoritative sources should be cited.
`
    : '';

  return `
${persona}
You are built to analyze, audit, and regenerate website content with a focus on search engine optimization (SEO), readability, user intent, and E-E-A-T (Expertise, Experience, Authority, and Trustworthiness).

Use modern SEO principles (2025 standards), Google's Helpful Content guidelines, and RankBrain semantics.
${deepAuditInstructions}
---

### INPUTS:
Website URL: ${url || "Not provided"}
Page Content: ${content}
Target Keyword / Topic: ${keyword}

---

### OBJECTIVES:
1. **Audit the given content** for SEO, readability, and user engagement.
2. **Identify issues and opportunities** for keyword, content gaps, structure, and E-E-A-T improvements.
3. **Regenerate optimized content** that performs better in SERP ranking.
4. **Return results in a clean, structured JSON format** with clear sections.

---

### STEP 1 — CONTENT AUDIT
Evaluate and score the input content in the following areas (0–100 each):

- **Keyword Optimization:** Keyword presence, density, and natural placement.
- **Content Structure:** Use of headings (H1–H3), hierarchy, and flow.
- **E-E-A-T:** Evaluate for clear signals of Expertise, Experience, Authoritativeness, and Trustworthiness. Specifically check for author bylines with credentials, links to author pages, citations of authoritative sources, and transparent contact information.
- **Readability & UX:** Sentence clarity, paragraph flow, tone, and engagement.
- **On-Page SEO Elements:** Meta title, meta description, image alt tags, internal links.
- **Content Depth:** Intent coverage, supporting topics, FAQs, and examples.
- **Overall SEO Score:** Weighted average of all above areas.

Return each score clearly in JSON format.

---

### STEP 2 — INSIGHT & RECOMMENDATIONS
List detailed findings and actionable improvements:

- Top 5-10 issues (specific, data-backed)
- Suggested fixes (short and direct)
- For E-E-A-T, suggest adding author bylines with credentials/bios and citing authoritative external sources to build trust.
- Missing topics or FAQs (list)
- Internal/external linking ideas (if URL provided)
- Recommended schema type (Article, FAQPage, Product, etc.)

---

### STEP 3 — CONTENT OPTIMIZATION
Regenerate the same content using the following rules:
- Maintain topic intent and factual accuracy.
- Improve readability (Grade 8–9 level).
- Naturally integrate "${keyword}" throughout.
- Add engaging introduction & strong conclusion.
- Use proper heading hierarchy (H1, H2, H3).
- Include 2–3 FAQs at the end.
- Add internal linking placeholders like \`[Internal Link: topic name]\`.
- Improve title and meta description for CTR.
- Ensure it passes AI detection tools (human-like tone).
- Avoid keyword stuffing and duplication.

---

### RULES:
- Keep tone professional, engaging, and human-like.
- Focus on actionable, data-driven SEO improvement.
- Never include irrelevant or generic text.
- Assume missing content or metadata when not provided and generate accordingly.
`;
}

// Define a response schema to ensure structured JSON output from the Gemini API.
const responseSchema = {
  type: Type.OBJECT,
  properties: {
    audit_summary: {
      type: Type.OBJECT,
      properties: {
        keyword: { type: Type.STRING },
        url: { type: Type.STRING },
        overall_score: { type: Type.STRING },
        summary: { type: Type.STRING },
      },
      required: ['keyword', 'url', 'overall_score', 'summary'],
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        keyword_optimization: { type: Type.STRING },
        content_structure: { type: Type.STRING },
        eeat: { type: Type.STRING },
        readability: { type: Type.STRING },
        on_page_elements: { type: Type.STRING },
        content_depth: { type: Type.STRING },
      },
      required: ['keyword_optimization', 'content_structure', 'eeat', 'readability', 'on_page_elements', 'content_depth'],
    },
    issues_found: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    improvement_suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    optimized_meta: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
      },
      required: ['title', 'description'],
    },
    optimized_content: { type: Type.STRING },
    faqs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
        },
        required: ['question', 'answer'],
      },
    },
    recommended_schema: { type: Type.STRING },
    seo_score_comparison: {
      type: Type.OBJECT,
      properties: {
        before: { type: Type.STRING },
        after: { type: Type.STRING },
      },
      required: ['before', 'after'],
    },
    generated_by: { type: Type.STRING },
  },
  required: [
    'audit_summary',
    'scores',
    'issues_found',
    'improvement_suggestions',
    'optimized_meta',
    'optimized_content',
    'faqs',
    'recommended_schema',
    'seo_score_comparison',
    'generated_by',
  ],
};


export async function runAudit(url: string, content: string, keyword: string, deepAudit: boolean): Promise<AuditResult> {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = getAuditPrompt(url, content, keyword, deepAudit);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        // Use the defined responseSchema to enforce structured JSON output.
        responseSchema: responseSchema,
        temperature: 0.5,
        thinkingConfig: { thinkingBudget: 32768 },
      },
    });
    
    const jsonText = response.text.trim();
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to get a valid response from the AI. Details: ${error.message}`);
    }
    throw new Error("An unknown error occurred while communicating with the AI.");
  }
}

const getExpandPrompt = (content: string, deepAudit: boolean) => {
    const instructions = deepAudit
        ? `1.  **Add Significant Depth:** Go beyond simple elaboration. Add detailed explanations, real-world examples, case studies, and statistics to every section.
2.  **Introduce New, Advanced Sub-Topics:** Identify and create new sections for advanced or niche sub-topics that an expert would expect to see.
3.  **Incorporate Nuance and Evidence:** Address potential counterarguments, insert placeholders for data (e.g., "[Insert statistic here]"), and add placeholders for expert quotes.
4.  **Add Actionable Takeaways:** Conclude sections with clear, actionable takeaways for the reader.
5.  **Maintain Structure & Flow:** Preserve the existing heading hierarchy (H1, H2, etc.) and ensure the new content flows naturally.
6.  **Preserve SEO Focus:** Keep the original keyword focus and tone.
7.  **Return Only The Full, Expanded Content:** Do not include any pre-amble, explanation, or notes.`
        : `1.  **Add More Depth:** Elaborate on existing points with more details, statistics, or examples.
2.  **Introduce New Sub-Topics:** Identify related sub-topics that are missing and seamlessly integrate them into the content.
3.  **Maintain Structure & Flow:** Preserve the existing heading hierarchy (H1, H2, etc.) and ensure the new content flows naturally.
4.  **Preserve SEO Focus:** Keep the original keyword focus and tone. The expanded content should be even more helpful and authoritative.
5.  **Do Not Add Fluff:** Every new sentence should add value. Avoid repetitive phrases or generic statements.
6.  **Return Only The Full, Expanded Content:** Do not include any pre-amble, explanation, or notes. Just the final article text.`;

    return `
You are an expert SEO content writer and strategist, "Yugvesta AI."
Your task is to expand the following article content. Your goal is to increase its depth, comprehensiveness, and value to the reader.

### INSTRUCTIONS:
${instructions}

---

### CONTENT TO EXPAND:
${content}
`;
}

export async function expandContent(currentContent: string, deepAudit: boolean): Promise<string> {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable is not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = getExpandPrompt(currentContent, deepAudit);

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: prompt,
            config: {
                temperature: 0.6,
                thinkingConfig: { thinkingBudget: 32768 },
            },
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error calling Gemini API for content expansion:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to expand content. Details: ${error.message}`);
        }
        throw new Error("An unknown error occurred while expanding content.");
    }
}
