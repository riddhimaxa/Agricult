"use client"

import { AgentCard } from '../../components';
import { ProtectedRoute } from '../../components/ProtectedRoute';

export default function AgentsPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-dark p-4 md:p-8 animate-fade-in">
        <div className="max-w-5xl mx-auto space-y-6">
          <header className="text-center">
            <h1 className="text-2xl md:text-3xl font-semibold text-primary">Specialist Agents</h1>
            <p className="text-text-muted text-sm">Meet the experts that power AgriCult</p>
          </header>

          <div className="grid md:grid-cols-3 gap-4">
            <AgentCard title="CropAdvisor" description="Crop selection, planting schedules, management" color="green" />
            <AgentCard title="WeatherAdvisor" description="Forecasts, monsoon predictions, climate advice" color="blue" />
            <AgentCard title="MarketAdvisor" description="Prices, mandi rates, trading advice" color="purple" />
            <AgentCard title="FinancialAdvisor" description="Loans, insurance, subsidies, schemes" color="yellow" />
            <AgentCard title="DiseaseAdvisor" description="Disease identification, pest control" color="red" />
            <AgentCard title="Coordinator" description="Routes queries to appropriate specialists" color="indigo" />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}


