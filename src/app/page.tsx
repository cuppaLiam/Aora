import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-8 max-w-2xl mx-auto p-8">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">
            AI Chat Bot Platform
          </h1>
          <p className="text-xl text-muted-foreground">
            Generate custom scenarios and interact with AI in realistic conversations
          </p>
        </div>
        
        <div className="space-y-4">
          <Button asChild size="lg" className="text-lg px-8 py-4 h-auto">
            <Link href="/scenario">
              Generate Scenario
            </Link>
          </Button>
          
          <div className="flex gap-4 justify-center">
            <Button asChild variant="outline">
              <Link href="/chat">Chat Interface</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/feedback">Feedback</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}