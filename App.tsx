
import React, { useState, useCallback } from 'react';
import { runAudit, expandContent } from './services/geminiService';
import type { AuditResult } from './types';

// --- HELPER & UI COMPONENTS (Defined outside App to prevent re-creation on re-renders) ---

const Loader: React.FC = () => (
  <div className="flex flex-col items-center justify-center space-y-4">
    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-500"></div>
    <p className="text-lg text-purple-300">Yugvesta AI is auditing your content...</p>
    <p className="text-sm text-gray-400">This may take a moment.</p>
  </div>
);

interface ErrorDisplayProps {
  message: string;
}
const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message }) => (
  <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative" role="alert">
    <strong className="font-bold">Audit Failed: </strong>
    <span className="block sm:inline">{message}</span>
  </div>
);

interface ScoreCircleProps {
  score: number;
  label: string;
  size?: number;
  strokeWidth?: number;
}
const ScoreCircle: React.FC<ScoreCircleProps> = ({ score, label, size = 120, strokeWidth = 10 }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  let colorClass = 'text-green-500';
  if (score < 80) colorClass = 'text-yellow-500';
  if (score < 50) colorClass = 'text-red-500';

  return (
    <div className="flex flex-col items-center space-y-2 text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full" viewBox={`0 0 ${size} ${size}`}>
          <circle
            className="text-gray-700"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
          <circle
            className={`${colorClass} transition-all duration-1000 ease-out`}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div className={`absolute inset-0 flex items-center justify-center text-2xl font-bold ${colorClass}`}>
          {score}
        </div>
      </div>
      <span className="text-sm font-medium text-gray-300">{label}</span>
    </div>
  );
};


interface FaqItemProps {
  question: string;
  answer: string;
}
const FaqItem: React.FC<FaqItemProps> = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-gray-700">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center text-left py-4 px-2 hover:bg-gray-800 transition-colors"
        aria-expanded={isOpen}
      >
        <span className="font-semibold text-purple-300">{question}</span>
        <svg
          className={`w-5 h-5 text-gray-400 transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isOpen && (
        <div className="px-2 pb-4 text-gray-300 bg-gray-800/50">
          <p className="whitespace-pre-wrap">{answer}</p>
        </div>
      )}
    </div>
  );
};


const Section: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode }> = ({ title, children, icon }) => (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg p-6 border border-gray-700">
        <h2 className="text-2xl font-bold text-purple-300 mb-4 flex items-center">
            {icon && <span className="mr-3">{icon}</span>}
            {title}
        </h2>
        {children}
    </div>
);


const ResultsDisplay: React.FC<{ result: AuditResult; onExpand: () => void; isExpanding: boolean; }> = ({ result, onExpand, isExpanding }) => {
    const scores = Object.entries(result.scores).map(([key, value]) => ({
        label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        // FIX: Explicitly cast value to a string to handle 'unknown' type from Object.entries.
        score: parseInt(String(value), 10)
    }));

    return (
        <div className="space-y-8 mt-8">
            <Section title="Audit Summary & Scores">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-900/50 p-6 rounded-lg">
                        <h3 className="text-xl font-semibold mb-2 text-purple-200">Overall Score</h3>
                        <div className="flex justify-center my-4">
                            <ScoreCircle score={parseInt(result.audit_summary.overall_score, 10)} label="Overall SEO Score" size={160} strokeWidth={12} />
                        </div>
                        <p className="text-sm text-gray-400 mb-4">{result.audit_summary.summary}</p>
                        <div className="text-sm space-y-1">
                            <p><span className="font-semibold text-gray-300">Keyword:</span> <span className="text-purple-400">{result.audit_summary.keyword}</span></p>
                            <p><span className="font-semibold text-gray-300">URL:</span> <span className="text-purple-400 break-all">{result.audit_summary.url}</span></p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {scores.map(s => <ScoreCircle key={s.label} score={s.score} label={s.label} size={100} />)}
                    </div>
                </div>
            </Section>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Section title="Issues Found">
                    <ul className="space-y-3 list-disc list-inside text-red-300">
                        {result.issues_found.map((issue, i) => <li key={i}>{issue}</li>)}
                    </ul>
                </Section>
                <Section title="Improvement Suggestions">
                    <ul className="space-y-3 list-disc list-inside text-green-300">
                        {result.improvement_suggestions.map((sug, i) => <li key={i}>{sug}</li>)}
                    </ul>
                </Section>
            </div>
            
             <Section title="Optimized Meta Tags">
                <div className="space-y-4">
                    <div>
                        <h4 className="font-semibold text-gray-300">Title</h4>
                        <p className="mt-1 p-3 bg-gray-900 rounded-md text-purple-300">{result.optimized_meta.title}</p>
                    </div>
                    <div>
                        <h4 className="font-semibold text-gray-300">Description</h4>
                        <p className="mt-1 p-3 bg-gray-900 rounded-md text-gray-200">{result.optimized_meta.description}</p>
                    </div>
                </div>
            </Section>

            <Section title="Optimized Content">
                <div className="prose prose-invert max-w-none bg-gray-900 p-4 rounded-md whitespace-pre-wrap font-sans text-gray-300">{result.optimized_content}</div>
                <div className="mt-4 text-center">
                    <button
                        onClick={onExpand}
                        disabled={isExpanding}
                        className="inline-flex items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-pink-600 hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-pink-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
                    >
                        {isExpanding ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Expanding...
                            </>
                        ) : 'Expand Content'}
                    </button>
                </div>
            </Section>

            <Section title="Generated FAQs">
                <div className="space-y-2">
                    {result.faqs.map((faq, i) => <FaqItem key={i} question={faq.question} answer={faq.answer} />)}
                </div>
            </Section>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <Section title="SEO Score Comparison">
                    <div className="flex items-center justify-around text-center">
                        <div>
                            <p className="text-sm text-gray-400">Before</p>
                            <p className="text-5xl font-bold text-red-500">{result.seo_score_comparison.before}</p>
                        </div>
                        <svg className="w-12 h-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                        <div>
                            <p className="text-sm text-gray-400">After</p>
                            <p className="text-5xl font-bold text-green-500">{result.seo_score_comparison.after}</p>
                        </div>
                    </div>
                </Section>
                <Section title="Recommended Schema">
                    <div className="flex items-center justify-center h-full">
                        <p className="text-2xl font-mono bg-gray-900 px-4 py-2 rounded-lg text-purple-300">{result.recommended_schema}</p>
                    </div>
                </Section>
            </div>
            
            <footer className="text-center text-xs text-gray-500 pt-4">
                {result.generated_by}
            </footer>
        </div>
    );
};


// --- MAIN APP COMPONENT ---

function App() {
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [isExpanding, setIsExpanding] = useState(false);
  const [deepAudit, setDeepAudit] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !keyword.trim()) {
      setError('Content and Target Keyword are required fields.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const auditResult = await runAudit(url, content, keyword, deepAudit);
      setResult(auditResult);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  }, [url, content, keyword, deepAudit]);

  const handleExpandContent = useCallback(async () => {
    if (!result) return;

    setIsExpanding(true);
    setError(null); // Clear previous errors

    try {
      const expandedContent = await expandContent(result.optimized_content, deepAudit);
      setResult(prevResult => {
        if (!prevResult) return null;
        return {
          ...prevResult,
          optimized_content: expandedContent,
        };
      });
    } catch (err) {
      if (err instanceof Error) {
        setError(`Content Expansion Failed: ${err.message}`);
      } else {
        setError('An unexpected error occurred during content expansion.');
      }
    } finally {
      setIsExpanding(false);
    }
  }, [result, deepAudit]);

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 font-sans">
      <header className="text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
          Yugvesta AI
        </h1>
        <p className="mt-2 text-lg text-gray-300">SEO Content Auditor & Optimizer</p>
      </header>

      <main>
        <div className="max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg p-6 sm:p-8 border border-gray-700">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="url" className="block text-sm font-medium text-gray-300 mb-1">
                Website URL <span className="text-gray-500">(Optional)</span>
              </label>
              <input
                type="url"
                id="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/blog/my-post"
                className="w-full bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                aria-label="Website URL"
              />
            </div>
            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-300 mb-1">
                Page Content <span className="text-red-400">*</span>
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={10}
                required
                placeholder="Paste your article content here..."
                className="w-full bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition resize-y"
                aria-label="Page Content"
                aria-required="true"
              />
            </div>
            <div>
              <label htmlFor="keyword" className="block text-sm font-medium text-gray-300 mb-1">
                Target Keyword / Topic <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                required
                placeholder="e.g., 'sustainable energy solutions'"
                className="w-full bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                aria-label="Target Keyword"
                aria-required="true"
              />
            </div>
            <div className="relative flex items-start">
              <div className="flex items-center h-5">
                <input
                  id="deep-audit"
                  aria-describedby="deep-audit-description"
                  name="deep-audit"
                  type="checkbox"
                  checked={deepAudit}
                  onChange={(e) => setDeepAudit(e.target.checked)}
                  className="focus:ring-pink-500 h-4 w-4 text-pink-600 border-gray-500 rounded bg-gray-700"
                />
              </div>
              <div className="ml-3 text-sm">
                <label htmlFor="deep-audit" className="font-medium text-gray-200">
                  Enable Deep Audit Mode
                </label>
                <p id="deep-audit-description" className="text-gray-400">
                  Provides a more comprehensive analysis for higher quality results. May take longer.
                </p>
              </div>
            </div>
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Auditing...' : 'Run SEO Content Audit'}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-8 max-w-4xl mx-auto" aria-live="polite">
          {loading && <Loader />}
          {error && <ErrorDisplay message={error} />}
          {result && <ResultsDisplay result={result} onExpand={handleExpandContent} isExpanding={isExpanding} />}
        </div>
      </main>
    </div>
  );
}

export default App;
