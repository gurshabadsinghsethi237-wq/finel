import RateComparisonTool from "@/components/RateComparisonTool";

export const metadata = {
  title: "Rate Comparison Tool",
  description: "Compare mortgage scenarios side by side",
};

export default function RateComparisonPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <RateComparisonTool />
    </main>
  );
}
