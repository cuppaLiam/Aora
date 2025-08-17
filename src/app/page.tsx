import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-8 max-w-lg mx-auto p-8">
        <h1 className="text-4xl font-bold tracking-tight">
          AI Conversation Simulator
        </h1>
        
        <Button asChild size="lg" className="bg-[#3B82F6] hover:bg-[#2563EB] text-white">
          <Link href="/scenario">
            Generate Scenario
          </Link>
        </Button>
      </div>
    </div>
  );
}