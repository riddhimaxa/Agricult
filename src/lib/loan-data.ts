import { db } from "./firebase";
import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, where } from "firebase/firestore";

export interface LoanEligibilityRecord {
  uid: string;
  inputs: {
    income: number;
    hasLandOwnership: boolean;
    creditScore: number;
    subsidyEligible: boolean;
  };
  eligibility: string[];
  suggestions: string[];
  createdAt: any;
}

export const LOAN_COLLECTIONS = {
  LOAN_ELIGIBILITY: "loan-eligibility",
  LOAN_SUMMARY: "loan-summary",
} as const;

export async function addLoanEligibilityRecord(uid: string, data: Omit<LoanEligibilityRecord, "uid" | "createdAt">): Promise<string> {
  const ref = collection(db, LOAN_COLLECTIONS.LOAN_ELIGIBILITY);
  const docRef = await addDoc(ref, {
    uid,
    ...data,
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, LOAN_COLLECTIONS.LOAN_SUMMARY, uid), {
      uid,
      lastEligible: data.eligibility,
      updatedAt: serverTimestamp(),
    });
  } catch {}
  return docRef.id;
}

export async function getLoanEligibilitySummary(uid: string): Promise<{ lastEligible: string[] } | null> {
  const snap = await getDoc(doc(db, LOAN_COLLECTIONS.LOAN_SUMMARY, uid));
  if (!snap.exists()) return null;
  const d = snap.data() as any;
  return { lastEligible: d.lastEligible || [] };
}

export async function getLoanEligibilityHistory(uid: string, limitCount: number = 10): Promise<LoanEligibilityRecord[]> {
  const q = query(
    collection(db, LOAN_COLLECTIONS.LOAN_ELIGIBILITY),
    where("uid", "==", uid),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  const results: LoanEligibilityRecord[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data() as any;
    results.push({
      uid: d.uid,
      inputs: d.inputs,
      eligibility: d.eligibility || [],
      suggestions: d.suggestions || [],
      createdAt: d.createdAt,
    });
  });
  return results.slice(0, limitCount);
}


