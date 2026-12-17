import { NextRequest, NextResponse } from 'next/server';

// LLaVA Plant Disease Detection Model
const HF_API_TOKEN = process.env.HUGGING_FACE_API_TOKEN;
const LLAVA_MODEL_URL = 'https://api-inference.huggingface.co/models/YuchengShi/LLaVA-v1.5-7B-Plant-Leaf-Diseases-Detection';

// Parse LLaVA model output into structured format
function parseLLaVAOutput(output: string, crop: string, symptoms: string): {
  disease: string;
  treatment: string;
  prevention: string;
} {
  const lower = output.toLowerCase();
  
  // Extract disease name (look for common patterns)
  let disease = 'Unknown disease';
  const diseasePatterns = [
    /(?:disease|condition|infection)\s*:?\s*([^\n\.]+)/i,
    /(?:this|appears to be|looks like|seems to be)\s+([^\n\.]+(?:blight|spot|rust|rot|mold|virus|curl|wilt|scab)[^\n\.]*)/i,
    /([^\n\.]*(?:blight|spot|rust|rot|mold|virus|curl|wilt|scab)[^\n\.]*)/i
  ];
  
  for (const pattern of diseasePatterns) {
    const match = output.match(pattern);
    if (match && match[1]) {
      disease = match[1].trim();
      break;
    }
  }

  // Extract treatment
  let treatment = 'Apply appropriate fungicides/bactericides as recommended. Remove infected plant material and improve growing conditions.';
  const treatmentMatch = output.match(/(?:treatment|control|manage|remedy)[^\n]*:?([^\n]+(?:\n[^\n]*)*?)(?=prevention|$)/i);
  if (treatmentMatch && treatmentMatch[1]) {
    treatment = treatmentMatch[1].trim();
  }

  // Extract prevention
  let prevention = 'Use resistant varieties, practice crop rotation, ensure proper spacing, avoid overhead irrigation, and maintain field sanitation.';
  const preventionMatch = output.match(/(?:prevention|prevent|avoid)[^\n]*:?([^\n]+(?:\n[^\n]*)*?)$/i);
  if (preventionMatch && preventionMatch[1]) {
    prevention = preventionMatch[1].trim();
  }

  return { disease, treatment, prevention };
}

export async function POST(request: NextRequest) {
  try {
    const { crop, symptoms, imageBase64 } = await request.json();

    if (!crop || !symptoms) {
      return NextResponse.json(
        { error: 'Crop and symptoms are required' },
        { status: 400 }
      );
    }

    if (!HF_API_TOKEN) {
      return NextResponse.json(
        { 
          error: 'HUGGING_FACE_API_TOKEN is required for disease identification',
          disease: 'Service unavailable',
          treatment: 'Please configure Hugging Face API token to use disease identification.',
          prevention: 'General IPM: Use resistant varieties, practice crop rotation, ensure proper spacing, avoid overhead irrigation.',
          source: 'Configuration Error',
          confidence: 0
        },
        { status: 500 }
      );
    }

    // Prepare the prompt for LLaVA
    const prompt = imageBase64 
      ? `What disease does this ${crop} leaf have? Describe the symptoms, provide treatment recommendations, and prevention strategies.`
      : `Based on these symptoms in ${crop}: "${symptoms}", what disease is this likely to be? Provide treatment and prevention advice.`;

    const payload: any = {
      inputs: prompt,
      parameters: {
        max_new_tokens: 300,
        temperature: 0.1,
        do_sample: false
      }
    };

    // Add image if provided
    if (imageBase64) {
      payload.inputs = {
        text: prompt,
        image: imageBase64
      };
    }

    const response = await fetch(LLAVA_MODEL_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${HF_API_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`LLaVA API failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    const output = result[0]?.generated_text || result.generated_text || '';

    // Parse LLaVA output to extract disease, treatment, prevention
    const parsed = parseLLaVAOutput(output, crop, symptoms);
    
    return NextResponse.json({
      ...parsed,
      source: 'LLaVA-v1.5-7B Plant Disease Detection Model',
      confidence: imageBase64 ? 85 : 70, // Higher confidence with image
      rawOutput: output // Include raw output for debugging
    });

  } catch (error) {
    console.error('Disease identification failed:', error);
    
    return NextResponse.json({
      disease: 'Analysis failed',
      treatment: `Unable to analyze disease. The LLaVA model is currently unavailable. Please try again later.`,
      prevention: 'General IPM: Use resistant varieties, practice crop rotation, ensure proper spacing, avoid overhead irrigation, and maintain field sanitation.',
      source: 'Error - LLaVA Model Unavailable',
      confidence: 0,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
