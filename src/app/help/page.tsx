'use client';

import { ProtectedRoute } from '../../components/ProtectedRoute';

export default function HelpPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-dark p-4 md:p-8 animate-fade-in">
        <div className="max-w-3xl mx-auto space-y-6">
          <header className="text-center">
            <h1 className="text-2xl md:text-3xl font-semibold text-primary">Help & Guide</h1>
            <p className="text-text-muted text-sm">How to use AgriCult effectively</p>
          </header>

          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-primary">Quick start</h2>
            <ol className="list-decimal list-inside text-sm text-text space-y-2">
              <li>Go to Dashboard and connect the voice agent.</li>
              <li>Ask questions or upload a plant photo for disease analysis.</li>
              <li>Explore Agents to understand capabilities.</li>
            </ol>
          </div>

          <div className="card p-6 space-y-3">
            <h2 className="font-semibold text-primary">Troubleshooting</h2>
            <ul className="list-disc list-inside text-sm text-text space-y-2">
              <li>Allow mic permissions in your browser.</li>
              <li>If audio is not playing, try refreshing the page.</li>
              <li>Ensure your internet connection is stable.</li>
            </ul>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}


