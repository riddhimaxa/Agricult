export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean';
  required?: boolean;
  description: string;
}

export interface AgriculturalTool {
  name: string;
  description: string;
  parameters: Record<string, ToolParameter>;
  execute: (params: Record<string, any>) => Promise<string>;
}

export interface CropRecommendationParams {
  soilType: string;
  climate: string;
  season: string;
}

export interface WeatherForecastParams {
  location: string;
  days: number;
}

export interface MarketPriceParams {
  crop: string;
  state: string;
  district: string;
}

export interface FinancialAdviceParams {
  topic: string;
}

export interface DiseaseIdentificationParams {
  crop: string;
  symptoms: string;
}
