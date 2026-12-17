import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function GET() {
  try {
    console.log('Session token request received');
    
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('Missing OPENAI_API_KEY');
      return NextResponse.json({ error: 'Missing OPENAI_API_KEY' }, { status: 500 });
    }

    console.log('Creating OpenAI session...');
    const openai = new OpenAI({ apiKey });
    const session = await openai.beta.realtime.sessions.create({
      model: 'gpt-4o-mini-realtime-preview',
    });

    console.log('Session created successfully');
    return NextResponse.json({ token: session.client_secret.value });
  } catch (error: any) {
    console.error('Session token error:', error);
    return NextResponse.json({ 
      error: error?.message || 'Token generation failed',
      details: error?.stack || 'No stack trace available'
    }, { status: 500 });
  }
}


