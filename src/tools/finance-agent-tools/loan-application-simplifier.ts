import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getLogger, logToolExecution } from "../../lib/agri-logger";

// ===== CLEAN LOAN APPLICATION SIMPLIFIER =====

export const loanApplicationSimplifier = tool({
  name: 'loanApplicationSimplifier',
  description: 'Provides a clear, step-by-step guide for a specific agricultural loan application process.',
  parameters: z.object({
    loanType: z.string().describe('The type of agricultural loan, e.g., Kisan Credit Card, crop loan, tractor loan.'),
    bankName: z.string().nullable().describe('The specific bank the user is interested in, if any.'),
  }),
  execute: async (args) => {
    return await logToolExecution(
      'loanApplicationSimplifier',
      'FINANCE',
      args,
      async () => {
        const { loanType, bankName } = args;
        const bank = bankName || 'your nearest nationalized bank';

        // Provide a static, detailed, and agentic response
        const steps = [
          {
            step: 1,
            title: 'Gather Required Documents',
            details: 'You will need: Aadhaar Card, PAN Card, Proof of Residence (e.g., utility bill), Land Ownership Documents (Khasra/Khatauni), a recent photograph, and a filled application form.'
          },
          {
            step: 2,
            title: 'Visit the Bank Branch',
            details: `Go to ${bank} and ask for the agricultural loan officer. They will provide you with the specific application form for the ${loanType}.`
          },
          {
            step: 3,
            title: 'Fill Out the Application Form',
            details: 'Carefully fill out the form. Ensure all details match your documents. The bank officer can help if you have questions.'
          },
          {
            step: 4,
            title: 'Submit Documents and Form',
            details: 'Submit the completed form along with photocopies of all your documents. The bank will verify them.'
          },
          {
            step: 5,
            title: 'Field Verification',
            details: 'A bank representative will visit your land for verification. This is a standard procedure to assess the land and your farming activities.'
          },
          {
            step: 6,
            title: 'Loan Sanction and Disbursal',
            details: 'Once verification is complete and your application is approved, the loan amount will be sanctioned. It will be disbursed to your bank account, typically within 15-30 days.'
          }
        ];

        return {
          success: true,
          message: `Here is a simplified, step-by-step guide for the ${loanType} application at ${bank}:`,
          data: { steps }
        };
      }
    );
  },
});
