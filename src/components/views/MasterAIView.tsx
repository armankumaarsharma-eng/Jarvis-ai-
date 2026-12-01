import React from 'react';
import { AlertTriangle, Brain, CheckCircle2, PlayCircle, ShieldAlert, ShoppingCart } from 'lucide-react';
import type { MasterAIAnalysis, Timeframe } from '../../types/trading';
import { formatDateTime, formatPrice, formatUsd } from '../../lib/formatters';

interface Props {
  symbol: string;
  timeframe: Timeframe;
  decimals: number;
  analysis: MasterAIAnalysis | null;
  isAnalyzing: boolean;
  onRunAnalysis: () => void;
  onStageOrder: (analysis: MasterAIAnalysis) => void;
}

export const MasterAIView: React.FC<Props> = ({
  symbol,
  timeframe,
  decimals,
  analysis,
  isAnalyzing,
  onRunAnalysis,
  onStageOrder,
}) => {
  const decisionColor =
    analysis?.decision === 'BUY'
      ? 'text-emerald-400'
      : analysis?.decision === 'SELL'
        ? 'text-red-400'
        : 'text-amber-400';

  return (
    <div className="space-y-6">
      {/* Control Banner */}
      <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Central Master AI Agent Synthesis</h2>
          <p className="text-xs text-slate-400 mt-1">
            Aggregates all eight sub-agent reports for <span className="text-slate-200 font-medium">{symbol}</span> ({timeframe}). Never forces a trade when signals conflict or risk limits are tight.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <PlayCircle className="w-4 h-4" />
          <span>{isAnalyzing ? 'Running 8-Agent Gemini Synthesis...' : `Run Master AI for ${symbol}`}</span>
        </button>
      </div>

      {!analysis && !isAnalyzing && (
        <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-10 text-center">
          <Brain className="w-8 h-8 text-blue-400 mx-auto" />
          <h3 className="mt-3 text-base font-semibold text-slate-100">Ready to Synthesize {symbol}</h3>
          <p className="mt-1.5 text-sm text-slate-400 max-w-xl mx-auto">
            Click &ldquo;Run Master AI&rdquo; to evaluate Market Structure, Technical Indicators, Support &amp; Resistance,
            GEX Dealer Positioning, Smart Money Footprints, Risk Guardrails, Entry Confluence, and Paper Trading History
            into a single institutional trade plan.
          </p>
        </div>
      )}

      {isAnalyzing && (
        <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-8 text-center">
          <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-slate-200 font-medium">
            Orchestrating all eight analysis modules and Gemini Master AI synthesis...
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Validating OHLCV data, checking risk guardrails, and filtering conflicting signals.
          </p>
        </div>
      )}

      {analysis && !isAnalyzing && (
        <div className="space-y-6">
          {/* API Error Notice if Gemini was unavailable */}
          {analysis.aiEngine.provider === 'UNAVAILABLE' && (
            <div className="bg-red-950/30 border border-red-800/70 rounded-lg p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-semibold text-red-300">Gemini Master AI Engine Unavailable</div>
                <p className="text-red-200/80">{analysis.aiEngine.error}</p>
                <p className="text-slate-400">
                  Quantitative levels from the eight deterministic sub-agents remain shown below; decision defaults safely to NO TRADE.
                </p>
              </div>
            </div>
          )}

          {/* Decision Headline + Trade Plan Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-[#0F1622] border border-slate-800 rounded-lg p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {analysis.symbol} · {analysis.timeframe} · {analysis.dataMode} Feed
                  </span>
                  <span className="font-mono">{formatDateTime(analysis.generatedAt)}</span>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-400">Final Verdict</div>
                    <div className={`text-4xl font-bold font-mono tracking-tight mt-1 ${decisionColor}`}>
                      {analysis.decision}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xs text-slate-400">Confidence Score</div>
                    <div className="text-3xl font-bold text-slate-100 mt-1">{analysis.confidenceScore}%</div>
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-200 leading-relaxed">{analysis.executiveSummary}</p>
                <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                  <strong className="text-slate-300">Confidence Rationale:</strong> {analysis.confidenceExplanation}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-800 text-xs font-mono tabular-nums flex items-center justify-between text-slate-400">
                  <span>Agent Council</span>
                  <span>
                    <span className="text-emerald-400">{analysis.agentConsensus.bullish} Bull</span> ·{' '}
                    <span className="text-red-400">{analysis.agentConsensus.bearish} Bear</span> ·{' '}
                    <span className="text-amber-400">
                      {analysis.agentConsensus.neutral + analysis.agentConsensus.wait} Neutral/Wait
                    </span>
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                <div className="text-[11px] text-slate-400">
                  Engine: {analysis.aiEngine.provider} ({analysis.aiEngine.model})
                </div>
                {analysis.decision !== 'NO TRADE' ? (
                  <button
                    type="button"
                    onClick={() => onStageOrder(analysis)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-md transition-colors whitespace-nowrap ${
                      analysis.decision === 'BUY'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-red-600 hover:bg-red-500'
                    }`}
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Stage {analysis.decision} Paper Order</span>
                  </button>
                ) : (
                  <span className="text-xs text-amber-400 font-medium">Execution Standing Aside (NO TRADE)</span>
                )}
              </div>
            </div>

            {/* Structured Trade Parameters */}
            <div className="lg:col-span-7 bg-[#0F1622] border border-slate-800 rounded-lg p-6">
              <h3 className="text-base font-semibold text-slate-100 mb-4">Execution &amp; Risk Parameters</h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 font-mono tabular-nums">
                <div>
                  <div className="text-xs text-slate-400 font-sans">Entry Price</div>
                  <div className="text-lg font-semibold text-slate-100 mt-1">
                    {formatPrice(analysis.entryPrice, decimals)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Zone {formatPrice(analysis.entryZone.low, decimals)} – {formatPrice(analysis.entryZone.high, decimals)}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-400 font-sans">Stop Loss</div>
                  <div className="text-lg font-semibold text-red-400 mt-1">
                    {formatPrice(analysis.stopLoss, decimals)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Risk {analysis.riskPercent}% ({formatUsd(analysis.riskAmountUsd)})
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-400 font-sans">Risk / Reward Ratio</div>
                  <div className="text-lg font-semibold text-blue-400 mt-1">
                    1 : {analysis.riskRewardRatio.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Size {analysis.positionSize} ({formatUsd(analysis.positionNotional)})
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80">
                  <div className="text-xs text-slate-400 font-sans">Target 1 (Partial)</div>
                  <div className="text-base font-semibold text-emerald-400 mt-1">
                    {formatPrice(analysis.targets[0], decimals)}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80">
                  <div className="text-xs text-slate-400 font-sans">Target 2 (Primary)</div>
                  <div className="text-base font-semibold text-emerald-400 mt-1">
                    {formatPrice(analysis.targets[1], decimals)}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80">
                  <div className="text-xs text-slate-400 font-sans">Target 3 (Runner)</div>
                  <div className="text-base font-semibold text-emerald-300 mt-1">
                    {formatPrice(analysis.targets[2], decimals)}
                  </div>
                </div>
              </div>

              {/* Support & Resistance Summary */}
              <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-400 mb-1.5">Key Support Levels</div>
                  <div className="font-mono tabular-nums text-emerald-400 flex flex-wrap gap-3">
                    {analysis.supportLevels.length > 0
                      ? analysis.supportLevels.map((lvl, idx) => (
                          <span key={idx}>S{idx + 1}: {formatPrice(lvl, decimals)}</span>
                        ))
                      : <span className="text-slate-500">None clustered</span>}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 mb-1.5">Key Resistance Levels</div>
                  <div className="font-mono tabular-nums text-red-400 flex flex-wrap gap-3">
                    {analysis.resistanceLevels.length > 0
                      ? analysis.resistanceLevels.map((lvl, idx) => (
                          <span key={idx}>R{idx + 1}: {formatPrice(lvl, decimals)}</span>
                        ))
                      : <span className="text-slate-500">None clustered</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Supporting vs Opposing Reasons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-5">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-slate-100">Reasons Supporting the Setup</h3>
              </div>
              {analysis.supportingReasons.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-300">
                  {analysis.supportingReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="text-emerald-400 font-mono text-xs mt-1">+</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">No high-conviction supporting factors identified.</p>
              )}
            </div>

            <div className="bg-[#0F1622] border border-slate-800 rounded-lg p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                <h3 className="text-sm font-semibold text-slate-100">Opposing Risks &amp; Conflicts</h3>
              </div>
              {analysis.opposingReasons.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-300">
                  {analysis.opposingReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="text-red-400 font-mono text-xs mt-1">-</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">No material opposing risks logged.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
