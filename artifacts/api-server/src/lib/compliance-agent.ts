/**
 * Redline compliance agent — Claude-powered analysis stages.
 * Uses Replit AI Integrations (Anthropic) for all LLM calls.
 */

import { anthropic } from "@workspace/integrations-anthropic-ai";

export type ComplianceFinding = {
  ruleId: string;
  status: "compliant" | "at_risk" | "non_compliant" | "needs_clarification";
  reasoning: string;
  suggestedChange: string | null;
};

export type PolicyAnalysisResult = {
  policy_summary: string;
  findings: ComplianceFinding[];
  overall_status: "compliant" | "at_risk" | "non_compliant" | "needs_clarification";
};

export type ReportResult = {
  summary: string;
  compliant_items: string[];
  at_risk_items: string[];
  non_compliant_items: string[];
  recommended_actions: string[];
};

export type FilterRelevanceResult = {
  relevant: boolean;
  reasoning: string;
};

export type ExtractedRequirement = {
  requirement: string;
  affectsCategories: string[];
  ambiguous: boolean;
  ambiguityNote: string | null;
  possibleInterpretations: string[];
};

export type AffectedPolicyMatch = {
  policyId: number;
  policyName: string;
  relevanceReason: string;
};

function stripJsonFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/m, "").replace(/\s*```\s*$/m, "").trim();
}

async function callClaude(prompt: string): Promise<string> {
  const msg = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });
  const block = msg.content[0];
  return block.type === "text" ? block.text : "";
}

export async function analyzePolicy(
  policyText: string,
  policyName: string,
  pdpaRules: { ruleId: string; title: string; clauseText: string; category: string }[]
): Promise<PolicyAnalysisResult> {
  const rulesJson = JSON.stringify(pdpaRules, null, 2);
  const prompt = `You are a PDPA compliance expert for Sri Lanka's Personal Data Protection Act No. 9 of 2022 (as amended by Act No. 22 of 2025).

Analyze the following company policy against the provided PDPA rules. For each relevant rule, classify compliance status and provide reasoning.

Company Policy: "${policyName}"
---
${policyText}
---

PDPA Rules:
${rulesJson}

Respond with ONLY valid JSON (no markdown fences, no extra text):
{
  "policy_summary": "brief summary of what this policy covers",
  "findings": [
    {
      "ruleId": "<rule_id from above>",
      "status": "compliant|at_risk|non_compliant|needs_clarification",
      "reasoning": "explanation of why this classification was chosen",
      "suggestedChange": "concrete suggestion for improvement, or null if compliant"
    }
  ],
  "overall_status": "compliant|at_risk|non_compliant|needs_clarification"
}

Status definitions:
- compliant: policy clearly satisfies the rule requirement
- at_risk: policy partially addresses the rule but has gaps or ambiguities
- non_compliant: policy clearly violates or ignores the rule
- needs_clarification: policy is too vague to make a determination

Include a finding for every rule that is at all relevant to this policy. Omit rules that are completely unrelated to the policy's subject matter.`;

  const raw = await callClaude(prompt);
  return JSON.parse(stripJsonFences(raw)) as PolicyAnalysisResult;
}

export async function generateReport(
  analysisResults: { policyName: string; findings: ComplianceFinding[]; overall_status: string }[],
  source: string
): Promise<ReportResult> {
  const prompt = `You are a PDPA compliance officer preparing a formal report for a Sri Lankan company.

Based on the following compliance analysis findings, generate a comprehensive report suitable for business owners and legal reviewers.

Source: ${source}
Analysis Results:
${JSON.stringify(analysisResults, null, 2)}

Respond with ONLY valid JSON (no markdown fences):
{
  "summary": "executive summary paragraph",
  "compliant_items": ["list of specific items/policies that are fully compliant"],
  "at_risk_items": ["list of items that need attention"],
  "non_compliant_items": ["list of clearly non-compliant items requiring immediate action"],
  "recommended_actions": ["prioritised, concrete action items for the compliance team"]
}`;

  const raw = await callClaude(prompt);
  return JSON.parse(stripJsonFences(raw)) as ReportResult;
}

export async function filterRelevance(
  regulationText: string,
  companyProfile: string
): Promise<FilterRelevanceResult> {
  const prompt = `You are a PDPA compliance analyst. Determine whether the following PDPA regulation update is relevant to our company.

Company Profile: ${companyProfile}

Regulation Update:
---
${regulationText}
---

Respond with ONLY valid JSON (no markdown fences):
{
  "relevant": true|false,
  "reasoning": "one paragraph explaining why this update is or is not relevant to the company"
}`;

  const raw = await callClaude(prompt);
  return JSON.parse(stripJsonFences(raw)) as FilterRelevanceResult;
}

export async function extractRequirement(
  regulationText: string
): Promise<ExtractedRequirement> {
  const prompt = `You are a legal analyst specialising in Sri Lanka's PDPA. Extract the structured requirement from this regulation update.

Regulation Update:
---
${regulationText}
---

Respond with ONLY valid JSON (no markdown fences):
{
  "requirement": "concise statement of what is required",
  "affectsCategories": ["list of policy categories affected, e.g. data_retention, consent, breach_notification, cross_border_transfer"],
  "ambiguous": true|false,
  "ambiguityNote": "explanation of ambiguity if present, or null",
  "possibleInterpretations": ["list possible interpretations if ambiguous, or empty array"]
}`;

  const raw = await callClaude(prompt);
  return JSON.parse(stripJsonFences(raw)) as ExtractedRequirement;
}

export async function matchPoliciesToRequirement(
  requirement: ExtractedRequirement,
  policies: { id: number; name: string; content: string }[]
): Promise<AffectedPolicyMatch[]> {
  if (policies.length === 0) return [];

  const prompt = `You are a PDPA compliance analyst. Given a new regulatory requirement, identify which existing company policies are potentially affected.

New Requirement: ${requirement.requirement}
Affects Categories: ${requirement.affectsCategories.join(", ")}

Company Policies:
${policies.map((p) => `Policy ID ${p.id} — "${p.name}":\n${p.content.slice(0, 400)}...`).join("\n\n")}

Respond with ONLY valid JSON (no markdown fences). Return only policies that are genuinely affected:
[
  {
    "policyId": <id>,
    "policyName": "<name>",
    "relevanceReason": "one sentence explaining why this policy is affected by the new requirement"
  }
]

If no policies are affected, return an empty array: []`;

  const raw = await callClaude(prompt);
  return JSON.parse(stripJsonFences(raw)) as AffectedPolicyMatch[];
}

export const COMPANY_PROFILE =
  "TechVista Solutions (Pvt) Ltd — a B2B SaaS company based in Colombo, Sri Lanka. We process personal data of enterprise clients' employees and end-users, including names, email addresses, employment records, and usage analytics. We operate cloud-based HR and payroll software. We handle cross-border data transfers to AWS (Singapore region). We store data for billing and service delivery purposes. We are subject to Sri Lanka's PDPA No. 9 of 2022.";
