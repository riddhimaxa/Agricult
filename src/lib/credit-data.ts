import { db } from "./firebase";
import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, where, Timestamp } from "firebase/firestore";
import { COLLECTIONS } from "./firebase-database-schema";

export interface CreditSimulationRecord {
  uid: string;
  score: number;
  rating: string;
  advice: string[];
  inputs: {
    income: number;
    loanHistoryYears: number;
    repaymentTimeliness: number;
    activeLoans: number;
    landSize: number;
    diversification: number;
  };
  createdAt: any;
}

export const CREDIT_COLLECTIONS = {
  CREDIT_SIMULATIONS: "credit-simulations",
  CREDIT_SUMMARY: "credit-summary"
} as const;

export async function addCreditSimulationRecord(uid: string, data: Omit<CreditSimulationRecord, "uid" | "createdAt">): Promise<string> {
  const ref = collection(db, CREDIT_COLLECTIONS.CREDIT_SIMULATIONS);
  const docRef = await addDoc(ref, {
    uid,
    ...data,
    createdAt: serverTimestamp(),
  });
  // Maintain a quick summary doc for latest score per user
  try {
    await setDoc(doc(db, CREDIT_COLLECTIONS.CREDIT_SUMMARY, uid), {
      uid,
      latestScore: data.score,
      latestRating: data.rating,
      updatedAt: serverTimestamp(),
    });
  } catch {}
  return docRef.id;
}

export async function getLatestCreditSummary(uid: string): Promise<{ latestScore: number; latestRating: string } | null> {
  const snap = await getDoc(doc(db, CREDIT_COLLECTIONS.CREDIT_SUMMARY, uid));
  if (!snap.exists()) return null;
  const d = snap.data() as any;
  return { latestScore: d.latestScore, latestRating: d.latestRating };
}

export async function getCreditSimulations(uid: string, limitCount: number = 10): Promise<CreditSimulationRecord[]> {
  const q = query(
    collection(db, CREDIT_COLLECTIONS.CREDIT_SIMULATIONS),
    where("uid", "==", uid),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  const results: CreditSimulationRecord[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data() as any;
    results.push({
      uid: d.uid,
      score: d.score,
      rating: d.rating,
      advice: d.advice || [],
      inputs: d.inputs,
      createdAt: d.createdAt,
    });
  });
  return results.slice(0, limitCount);
}


