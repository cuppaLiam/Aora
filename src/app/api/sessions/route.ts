import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessions } from '@/lib/schema';

// POST /api/sessions - Create new session
export async function POST(request: NextRequest) {
  try {
    const { scenarioId } = await request.json();

    if (!scenarioId) {
      return NextResponse.json(
        { error: 'scenarioId is required' },
        { status: 400 }
      );
    }

    const [newSession] = await db.insert(sessions).values({
      scenarioId,
      status: 'active'
    }).returning();

    return NextResponse.json(newSession);
  } catch (error) {
    console.error('Failed to create session:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    );
  }
}

