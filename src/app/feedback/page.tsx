import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function FeedbackPage() {
  // TODO: Fetch actual conversation data from database
  const mockStats = {
    duration: "4 minutes",
    messageCount: 12,
    averageComfort: 8.2,
    averageInterest: 7.5
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Conversation Complete</h1>
          <p className="text-muted-foreground">
            Here&apos;s how your conversation went
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Summary Stats</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{mockStats.duration}</p>
              <p className="text-sm text-muted-foreground">Duration</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{mockStats.messageCount}</p>
              <p className="text-sm text-muted-foreground">Messages</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{mockStats.averageComfort}/10</p>
              <p className="text-sm text-muted-foreground">Avg Comfort</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{mockStats.averageInterest}/10</p>
              <p className="text-sm text-muted-foreground">Avg Interest</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Comfort & Interest Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48 flex items-center justify-center text-muted-foreground">
              Chart placeholder - TODO: Implement FeedbackChart component
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button asChild className="bg-[#3B82F6] hover:bg-[#2563EB] text-white">
            <Link href="/">
              Start New Conversation
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}