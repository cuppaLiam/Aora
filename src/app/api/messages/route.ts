import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { messages } from '@/lib/schema';

// POST /api/messages - Create new message
export async function POST(request: NextRequest) {
  try {
    const { sessionId, speaker, content, comfortScore, interestScore } = await request.json();

    if (!sessionId || !speaker || !content) {
      return NextResponse.json(
        { error: 'sessionId, speaker, and content are required' },
        { status: 400 }
      );
    }

    const [newMessage] = await db.insert(messages).values({
      sessionId,
      speaker,
      content,
      comfortScore,
      interestScore
    }).returning();

    return NextResponse.json(newMessage);
  } catch (error) {
    console.error('Failed to create message:', error);
    return NextResponse.json(
      { error: 'Failed to create message' },
      { status: 500 }
    );
  }
}