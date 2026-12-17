import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { addLoanEligibilityRecord } from "../../lib/loan-data";
import { getGlobalCurrentUserId } from "../../lib/useVoiceSession";

function getCurrentUserId(context?: any): string | null {
  if (context?.user?.id) return context.user.id;
  if (context?.session?.user?.id) return context.session.user.id;
  if (context?.metadata?.userId) return context.metadata.userId;
  if (context?.metadata?.user) return context.metadata.user;
  if (context?.id) return context.id;
  if (context?.user) return context.user;
  const globalUserId = getGlobalCurrentUserId();
  if (globalUserId) return globalUserId;
  return null;
}

export const loanEligibilityAdvisor = tool({
  name: "loanEligibilityAdvisor",
  description: "Check farmer’s eligibility for NABARD, PM-KISAN, and Cooperative loans.",
  strict: true,
  parameters: z.object({
    income: z.number().min(0).describe("Annual income in INR"),
    hasLandOwnership: z.boolean().describe("Whether the farmer owns agricultural land (true/false)"),
    creditScore: z.number().min(300).max(900).describe("Credit score from the simulateCreditScore tool (300–900)"),
    subsidyEligible: z.boolean().describe("Whether the farmer is eligible for government subsidies (true/false)"),
  }),
  execute: async ({ income, hasLandOwnership, creditScore, subsidyEligible }, context?: any) => {
    const eligibility: string[] = [];
    const suggestions: string[] = [];

    if (hasLandOwnership && creditScore >= 650) {
      eligibility.push("✅ NABARD Agriculture Loan");
      suggestions.push("NABARD loans are suitable for farmers with land and fair credit history. Interest subsidies may apply.");
    } else {
      suggestions.push("NABARD loans usually require land documents and a minimum fair credit score (650+).");
    }

    if (hasLandOwnership && income <= 600000) {
      eligibility.push("✅ PM-KISAN Income Support");
      suggestions.push("PM-KISAN provides ₹6000 annually in 3 installments to small and marginal farmers.");
    } else {
      suggestions.push("PM-KISAN is only for small/marginal farmers with landholding and income ≤ 6L.");
    }

    if (hasLandOwnership && creditScore >= 600) {
      eligibility.push("✅ Cooperative Bank Loan");
      suggestions.push("Cooperative societies provide loans to farmers at lower interest rates, with subsidy benefits if eligible.");
    } else {
      suggestions.push("Cooperative loans usually need land documents and a minimum credit score.");
    }

    if (subsidyEligible) {
      suggestions.push("Since you are subsidy-eligible, you may get interest subvention (2-3%) under government schemes.");
    }

    if (eligibility.length === 0) {
      eligibility.push("❌ Not currently eligible for NABARD, PM-KISAN, or Cooperative loans.");
    }

    const result = {
      eligibility,
      suggestions,
      note: "This is a simulated advisor based on general loan guidelines. For exact eligibility, check with your local bank/cooperative society.",
    };

    try {
      const uid = getCurrentUserId(context);
      if (uid) {
        await addLoanEligibilityRecord(uid, {
          inputs: { income, hasLandOwnership, creditScore, subsidyEligible },
          eligibility,
          suggestions,
        });
      }
    } catch (e) {
      console.warn("Failed to store loan eligibility record:", e);
    }

    return result;
  }
});


