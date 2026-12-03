import CryptoComparisonChart from "@/components/charts/CompareChart";
import MarketProvider from "@/components/providers/MarketProvider";
import MarketList from "@/components/market/MarketList";
import PortfolioWorkspaceOverview from "@/components/portfolio/PortfolioWorkspaceOverview";
import PolymarketAssessment from "@/components/intelligence/PolymarketAssessment";
import MarketCapRanking from "@/components/marketcap/MarketCapRanking";

export default function DashboardPage() {
  return <MarketProvider>
    <div className="space-y-4" aria-label="Authenticated market analysis">
      <div className="enterprise-workspace-header"><div>
        <span className="enterprise-section-eyebrow">YOUR WORKSPACE / ANALYSIS</span>
        <h1>Market intelligence<span className="enterprise-accent">.</span></h1>
        <p>Private data from the Value Visuals API, live market charts and comparative research.</p>
      </div></div>
      <PortfolioWorkspaceOverview/>
      <section aria-label="Your tracked markets"><MarketList/></section>
      <section aria-labelledby="compare-title">
        <div className="enterprise-section-heading">
          <div>
            <h2 id="compare-title">Compare assets</h2>
            <p>Compare Bitcoin, Ethereum and Monero across market ranges.</p>
          </div>
        </div>
        <CryptoComparisonChart initialBase="bitcoin" initialQuote="ethereum"/>
      </section>
      <PolymarketAssessment/>
      <MarketCapRanking compact/>
    </div>
  </MarketProvider>;
}
