"use client"

import { useState } from 'react';
import { ProtectedRoute } from '../../components/ProtectedRoute';

export default function DiseasePage() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const analyze = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    const reader = new FileReader();
    const imageBase64 = await new Promise<string>((resolve) => {
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(selectedImage);
    });
    const base64Data = imageBase64.split(',')[1];
    const response = await fetch('/api/disease-identification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crop: 'unknown', symptoms: 'visual from image', imageBase64: base64Data })
    });
    const data = await response.json();
    setResult(data);
    setIsAnalyzing(false);
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-dark p-4 md:p-8 animate-fade-in">
        <div className="max-w-4xl mx-auto space-y-6">
          <header className="text-center">
            <h1 className="text-2xl md:text-3xl font-semibold text-primary">Disease Identification</h1>
            <p className="text-text-muted text-sm">Upload a plant photo for instant insights</p>
          </header>

          <div className="card p-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full px-3 py-2 border border-accent rounded-md focus:outline-none focus-ring bg-background-light text-text" />
                <button onClick={analyze} disabled={isAnalyzing || !selectedImage} className="btn-primary px-4 py-2 rounded-md focus-ring disabled:opacity-60">{isAnalyzing ? 'Analyzing...' : 'Analyze'}</button>
              </div>
              <div className="space-y-3">
                {imagePreview && <img src={imagePreview} alt="preview" className="w-full h-56 object-cover rounded-md border border-accent" />}
                {result && (
                  <div className="card p-4">
                    <h3 className="font-semibold text-primary mb-1">Results</h3>
                    <p className="text-sm text-text"><strong>Disease:</strong> {result.disease}</p>
                    <p className="text-sm text-text"><strong>Confidence:</strong> {result.confidence}%</p>
                    <p className="text-sm text-text"><strong>Treatment:</strong> {result.treatment}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}


