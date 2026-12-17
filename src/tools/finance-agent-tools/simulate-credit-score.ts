import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { addCreditSimulationRecord } from "../../lib/credit-data";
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

export const simulateCreditScore = tool({
  name: "simulateCreditScore",
  description:
    "Simulate a farmer's credit score based on financial and farming profile (similar to FICO/CIBIL scoring) and provide advice for improvement.",
  strict: true,
  parameters: z.object({
    income: z.number().min(0).describe("Annual income in INR"),
    loanHistoryYears: z.number().min(0).describe("Number of years of loan history"),
    repaymentTimeliness: z
      .number()
      .min(0)
      .max(100)
      .describe("Repayment timeliness as a percentage (0-100)"),
    activeLoans: z.number().min(0).describe("Number of active loans"),
    landSize: z.number().min(0).describe("Landholding size in acres"),
    diversification: z
      .number()
      .min(0)
      .max(10)
      .describe("Crop diversification index (0=single crop, 10=highly diversified)"),
  }),
  execute: async ({
    income,
    loanHistoryYears,
    repaymentTimeliness,
    activeLoans,
    landSize,
    diversification,
  }, context?: any) => {
    let score = 300;

    if (income > 0) {
      score += Math.min(200, Math.log10(income) * 40);
    }

    score += Math.min(100, loanHistoryYears * 10);
    score += (repaymentTimeliness / 100) * 300;

    if (activeLoans === 0) score += 50;
    else if (activeLoans <= 3) score += 30;
    else score -= (activeLoans - 3) * 20;

    score += Math.min(100, landSize * 10);
    score += diversification * 5;

    score = Math.max(300, Math.min(900, Math.round(score)));

    let rating: string;
    if (score >= 750) rating = "Excellent";
    else if (score >= 700) rating = "Good";
    else if (score >= 650) rating = "Fair";
    else if (score >= 600) rating = "Poor";
    else rating = "Very Poor";

    const advice: string[] = [];

    if (repaymentTimeliness < 90) {
      advice.push("📌 Improve repayment timeliness — aim for 95%+ on-time payments.");
    }
    if (activeLoans > 3) {
      advice.push("📌 Reduce the number of active loans to avoid over-leverage.");
    }
    if (loanHistoryYears < 2) {
      advice.push("📌 Build a longer credit history by maintaining at least one active credit line.");
    }
    if (diversification < 5) {
      advice.push("📌 Diversify crops to stabilize income and reduce risk.");
    }
    if (income < 200000) {
      advice.push("📌 Explore government schemes, FPOs, and subsidies to boost income.");
    }
    if (landSize < 2) {
      advice.push("📌 Consider cooperative/group farming to increase land productivity.");
    }

    if (advice.length === 0) {
      advice.push("✅ Keep maintaining your excellent financial discipline!");
    }

    // Persist record for the current user if available
    try {
      const uid = getCurrentUserId(context);
      if (uid) {
        await addCreditSimulationRecord(uid, {
          inputs: {
            income,
            loanHistoryYears,
            repaymentTimeliness,
            activeLoans,
            landSize,
            diversification,
          },
          score,
          rating,
          advice,
        });
      }
    } catch (e) {
      // Non-fatal persistence failure
      console.warn("Failed to store credit simulation record:", e);
    }

    return `📊 **Simulated Credit Score:** ${score}\n⭐ **Rating:** ${rating} (Range: 300–900 like CIBIL/FICO)\n\n💡 **How to Improve:**\n${advice
      .map((a) => `- ${a}`)
      .join("\n")}`;
  },
});


