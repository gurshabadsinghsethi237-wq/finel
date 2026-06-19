"use client";

import React, { useState } from "react";
import { ArrowRightLeft } from "lucide-react";

const calculateMortgage = (
  principal: number,
  ratePct: number,
  amortizationYears: number,
  termYears: number
) => {
  const rate = ratePct / 100;
  // Canadian mortgage compounding (semi-annual compounding)
  const monthlyRate = Math.pow(Math.pow(1 + rate / 2, 2), 1 / 12) - 1;
  const totalPayments = amortizationYears * 12;
  const termPayments = termYears * 12;

  const payment =
    (principal * (monthlyRate * Math.pow(1 + monthlyRate, totalPayments))) /
    (Math.pow(1 + monthlyRate, totalPayments) - 1);

  let balance = principal;
  let termInterest = 0;
  let termPrincipal = 0;

  for (let i = 0; i < termPayments; i++) {
    const interest = balance * monthlyRate;
    const principalPaid = payment - interest;
    termInterest += interest;
    termPrincipal += principalPaid;
    balance -= principalPaid;
  }

  const totalInterest = payment * totalPayments - principal;

  return {
    payment,
    termInterest,
    termPrincipal,
    balanceAtTerm: balance,
    totalInterest,
  };
};

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: val % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(val);
};

const formatCurrencyNoCents = (val: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);
};

const formatPercent = (val: number) => {
  return `${val.toFixed(2)}%`;
};

export default function RateComparisonTool() {
  const [isLoaded, setIsLoaded] = useState(false);

  React.useEffect(() => {
    setIsLoaded(true);
  }, []);

  const [purchasePrice, setPurchasePrice] = useState("500000");
  const [downPayment, setDownPayment] = useState("100000");

  const [scenarioA, setScenarioA] = useState({
    rate: "4.99",
    term: 5,
    amortization: 25,
  });

  const [scenarioB, setScenarioB] = useState({
    rate: "5.59",
    term: 3,
    amortization: 25,
  });

  const principal =
    (parseFloat(purchasePrice) || 0) - (parseFloat(downPayment) || 0);

  const resA = calculateMortgage(
    principal,
    parseFloat(scenarioA.rate) || 0,
    scenarioA.amortization,
    scenarioA.term
  );

  const resB = calculateMortgage(
    principal,
    parseFloat(scenarioB.rate) || 0,
    scenarioB.amortization,
    scenarioB.term
  );

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 bg-slate-50 min-h-screen font-sans text-slate-800">
      <div className={`mb-6 flex items-start gap-3 transition-all duration-700 ease-out transform ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg shrink-0">
          <ArrowRightLeft className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Rate Comparison Tool
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Compare two mortgage scenarios side by side
          </p>
        </div>
      </div>

      <div className="space-y-5 sm:space-y-6">
        {/* Top Inputs */}
        <div className={`bg-white p-5 sm:p-6 rounded-xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 transition-all duration-700 delay-100 ease-out transform ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Purchase Price
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                  $
                </span>
                <input
                  type="text"
                  className="w-full pl-8 pr-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  value={purchasePrice}
                  onChange={(e) =>
                    setPurchasePrice(e.target.value.replace(/,/g, ""))
                  }
                  onBlur={() => setPurchasePrice(parseFloat(purchasePrice || "0").toString())}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Down Payment
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                  $
                </span>
                <input
                  type="text"
                  className="w-full pl-8 pr-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  value={downPayment}
                  onChange={(e) =>
                    setDownPayment(e.target.value.replace(/,/g, ""))
                  }
                  onBlur={() => setDownPayment(parseFloat(downPayment || "0").toString())}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Scenarios */}
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 transition-all duration-700 delay-200 ease-out transform ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {/* Scenario A */}
          <div className="bg-white p-5 sm:p-6 rounded-xl border-[2px] border-cyan-400 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              Scenario A
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Interest Rate
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full pl-4 pr-8 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    value={scenarioA.rate}
                    onChange={(e) =>
                      setScenarioA({ ...scenarioA, rate: e.target.value })
                    }
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                    %
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                    Term
                  </label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 bg-white appearance-none cursor-pointer transition-all"
                    value={scenarioA.term}
                    onChange={(e) =>
                      setScenarioA({
                        ...scenarioA,
                        term: parseInt(e.target.value),
                      })
                    }
                  >
                    {[1, 2, 3, 4, 5, 7, 10].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} yr
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                    Amortization
                  </label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 bg-white appearance-none cursor-pointer transition-all"
                    value={scenarioA.amortization}
                    onChange={(e) =>
                      setScenarioA({
                        ...scenarioA,
                        amortization: parseInt(e.target.value),
                      })
                    }
                  >
                    {[15, 20, 25, 30].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} yr
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Scenario B */}
          <div className="bg-white p-5 sm:p-6 rounded-xl border-[2px] border-amber-300 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              Scenario B
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                  Interest Rate
                </label>
                <div className="relative">
                  <input
                    type="text"
                    className="w-full pl-4 pr-8 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent transition-all"
                    value={scenarioB.rate}
                    onChange={(e) =>
                      setScenarioB({ ...scenarioB, rate: e.target.value })
                    }
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                    %
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                    Term
                  </label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white appearance-none cursor-pointer transition-all"
                    value={scenarioB.term}
                    onChange={(e) =>
                      setScenarioB({
                        ...scenarioB,
                        term: parseInt(e.target.value),
                      })
                    }
                  >
                    {[1, 2, 3, 4, 5, 7, 10].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} yr
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
                    Amortization
                  </label>
                  <select
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 bg-white appearance-none cursor-pointer transition-all"
                    value={scenarioB.amortization}
                    onChange={(e) =>
                      setScenarioB({
                        ...scenarioB,
                        amortization: parseInt(e.target.value),
                      })
                    }
                  >
                    {[15, 20, 25, 30].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr} yr
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Payments Section */}
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 transition-all duration-700 delay-300 ease-out transform ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-100 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border-l-[4px] border-l-cyan-400 flex flex-col justify-center transform hover:scale-[1.02] transition-transform duration-300">
            <div className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">
              Scenario A — Payment
            </div>
            <div className="text-4xl font-extrabold text-slate-800">
              {formatCurrency(resA.payment)}
            </div>
          </div>
          <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-100 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border-l-[4px] border-l-orange-500 flex flex-col justify-center transform hover:scale-[1.02] transition-transform duration-300">
            <div className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">
              Scenario B — Payment
            </div>
            <div className="text-4xl font-extrabold text-orange-500">
              {formatCurrency(resB.payment)}
            </div>
          </div>
        </div>

        {/* Comparison Summary */}
        <div className={`bg-white rounded-xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden transition-all duration-700 delay-500 ease-out transform ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="p-5 sm:p-6 pb-4">
            <h2 className="text-xl font-bold text-slate-800">
              Comparison Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="p-4 pt-2 font-semibold text-slate-500 text-sm"></th>
                  <th className="p-4 pt-2 font-bold text-cyan-500 text-xs uppercase tracking-wider text-right sm:text-center w-1/4">
                    Scenario A
                  </th>
                  <th className="p-4 pt-2 font-bold text-orange-500 text-xs uppercase tracking-wider text-right sm:text-center w-1/4">
                    Scenario B
                  </th>
                  <th className="p-4 pt-2 font-bold text-slate-500 text-xs uppercase tracking-wider text-right sm:text-center w-1/4">
                    Difference
                  </th>
                </tr>
              </thead>
              <tbody className="text-sm font-medium">
                <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700">Payment</td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrency(resA.payment)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrency(resB.payment)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500">
                    {formatCurrency(resA.payment - resB.payment)}
                  </td>
                </tr>
                <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700">Interest Rate</td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatPercent(parseFloat(scenarioA.rate) || 0)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatPercent(parseFloat(scenarioB.rate) || 0)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500">
                    {formatPercent(
                      (parseFloat(scenarioA.rate) || 0) -
                        (parseFloat(scenarioB.rate) || 0)
                    )}
                  </td>
                </tr>
                <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700">Stress Test Rate</td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatPercent((parseFloat(scenarioA.rate) || 0) + 2)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatPercent((parseFloat(scenarioB.rate) || 0) + 2)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500"></td>
                </tr>
                <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700">
                    Interest ({scenarioA.term}yr / {scenarioB.term}yr term)
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrencyNoCents(resA.termInterest)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrencyNoCents(resB.termInterest)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500">
                    {formatCurrencyNoCents(resA.termInterest - resB.termInterest)}
                  </td>
                </tr>
                <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700">Principal Paid (term)</td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrencyNoCents(resA.termPrincipal)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrencyNoCents(resB.termPrincipal)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500">
                    {formatCurrencyNoCents(
                      resA.termPrincipal - resB.termPrincipal
                    )}
                  </td>
                </tr>
                <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700">Balance at Term End</td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrencyNoCents(resA.balanceAtTerm)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900">
                    {formatCurrencyNoCents(resB.balanceAtTerm)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500"></td>
                </tr>
                <tr className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-slate-700 pb-6">
                    Total Interest (full amort)
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900 pb-6">
                    {formatCurrencyNoCents(resA.totalInterest)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-900 pb-6">
                    {formatCurrencyNoCents(resB.totalInterest)}
                  </td>
                  <td className="p-4 text-right sm:text-center text-slate-500 pb-6">
                    {formatCurrencyNoCents(
                      resA.totalInterest - resB.totalInterest
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
