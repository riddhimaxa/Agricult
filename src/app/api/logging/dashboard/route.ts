import { NextRequest, NextResponse } from 'next/server';
import { getLogger } from '../../../../lib/agri-logger';

// ===== AGRICULTURAL FINANCE LOGGING DASHBOARD API =====
// Provides insights into tool usage, API calls, and web research activities

export async function GET(request: NextRequest) {
  try {
    const logger = getLogger();
    const { searchParams } = new URL(request.url);
    
    const type = searchParams.get('type') as any;
    const category = searchParams.get('category') as any;
    const limit = parseInt(searchParams.get('limit') || '50');
    
    // Get filtered logs
    const logs = logger.getLogs(type, category, limit);
    
    // Get session statistics
    const stats = logger.getSessionStats();
    
    return NextResponse.json({
      success: true,
      stats,
      logs,
      filters: {
        type,
        category,
        limit
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Logging dashboard error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve logging data',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();
    const logger = getLogger();
    
    if (action === 'export') {
      const exportData = logger.exportLogs();
      
      return NextResponse.json({
        success: true,
        data: exportData,
        timestamp: new Date().toISOString()
      });
    }
    
    if (action === 'clear') {
      logger.clearLogs();
      
      return NextResponse.json({
        success: true,
        message: 'Logs cleared successfully',
        timestamp: new Date().toISOString()
      });
    }
    
    return NextResponse.json({
      success: false,
      error: 'Invalid action'
    }, { status: 400 });
    
  } catch (error) {
    console.error('❌ Logging dashboard action error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Failed to perform logging action',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
