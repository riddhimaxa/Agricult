import { trackedTool as tool } from "../../../lib/tracked-tool";
import { z } from "zod";
import { MarketPriceParams } from "../../../types/tools";

export const getMarketPrices = tool({
  name: "getMarketPrices",
  description: "Fetch current mandi market prices for a commodity by state and district.",
  strict: true,
  parameters: z.object({
    crop: z.string().min(1),
    state: z.string().min(1),
    district: z.string().min(1),
  }),
  execute: async ({ crop, state, district }: MarketPriceParams) => {
    const apiKey = process.env.NEXT_PUBLIC_DATA_GOV_API_KEY || ""; 

    const base = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
    const params = new URLSearchParams({
      "api-key": apiKey,
      format: "json",
    });
    params.append("filters[state.keyword]", state);
    params.append("filters[district]", district);
    params.append("filters[commodity]", crop);

    const url = `${base}?${params.toString()}`;
    if (!apiKey) {
      return `Market price service requires NEXT_PUBLIC_DATA_GOV_API_KEY. Unable to fetch mandi rates for ${crop} in ${district}, ${state}.`;
    }
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) {
      throw new Error(`Market API error ${res.status}`);
    }
    const data = await res.json();
    const records: Array<{
      market?: string;
      arrival_date?: string;
      variety?: string;
      grade?: string;
      min_price?: string | number;
      max_price?: string | number;
      modal_price?: string | number;
    }> = data?.records || data?.data || [];

    if (!records.length) {
      return `No market price records found for ${crop} in ${district}, ${state}.`;
    }

    records.sort((a, b) => {
      const da = Date.parse(a.arrival_date || "");
      const db = Date.parse(b.arrival_date || "");
      const va = !isNaN(da);
      const vb = !isNaN(db);
      if (va && vb) return db - da; // latest first
      if (vb && !va) return -1;     // b has valid date, a doesn't -> b first
      if (!vb && va) return 1;      // a has valid date, b doesn't -> a first
      return 0;
    });
    const top = records[0];

    const modal = Number(top.modal_price);
    const min = Number(top.min_price);
    const max = Number(top.max_price);
    const priceStr = [
      isFinite(modal) ? `Modal=${modal}` : null,
      isFinite(min) ? `Min=${min}` : null,
      isFinite(max) ? `Max=${max}` : null,
    ].filter(Boolean).join(", ");

    const parts = [
      `Commodity: ${crop}`,
      `State: ${state}`,
      `District: ${district}`,
      top.market ? `Market: ${top.market}` : undefined,
      top.arrival_date ? `Date: ${top.arrival_date}` : undefined,
      top.variety ? `Variety: ${top.variety}` : undefined,
      top.grade ? `Grade: ${top.grade}` : undefined,
      priceStr || undefined,
    ].filter(Boolean);

    return parts.join(" | ");
  }
});
