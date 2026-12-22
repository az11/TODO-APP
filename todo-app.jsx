import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowUpRight, BarChart3, BriefcaseBusiness, DollarSign, History, RefreshCw, Search, ShieldAlert, TrendingUp, Wallet } from 'lucide-react';

const STARTING_CASH = 10000;

const initialMarket = [
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Tehnologija', price: 203.14, change: 1.24 },
  { symbol: 'MSFT', name: 'Microsoft', sector: 'Tehnologija', price: 491.32, change: 0.86 },
  { symbol: 'TSLA', name: 'Tesla', sector: 'Avtomobili', price: 184.72, change: -2.18 },
  { symbol: 'NVDA', name: 'NVIDIA', sector: 'Polprevodniki', price: 126.58, change: 3.42 },
  { symbol: 'AMZN', name: 'Amazon', sector: 'Potrošnja', price: 187.23, change: -0.43 },
  { symbol: 'GOOGL', name: 'Alphabet', sector: 'Komunikacije', price: 176.11, change: 1.03 }
];

const formatMoney = (value) => new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'USD' }).format(value);
const formatShares = (value) => Number(value).toLocaleString('sl-SI', { maximumFractionDigits: 6 });

const TradingApp = () => {
  const [stocks, setStocks] = useState(initialMarket);
  const [cash, setCash] = useState(STARTING_CASH);
  const [portfolio, setPortfolio] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [selectedSymbol, setSelectedSymbol] = useState(initialMarket[0].symbol);
  const [quantity, setQuantity] = useState('1');
  const [orderType, setOrderType] = useState('buy');
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const savedState = localStorage.getItem('tradingAppState');
    if (savedState) {
      const parsed = JSON.parse(savedState);
      setCash(parsed.cash ?? STARTING_CASH);
      setPortfolio(parsed.portfolio ?? {});
      setTransactions(parsed.transactions ?? []);
      setStocks(parsed.stocks ?? initialMarket);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('tradingAppState', JSON.stringify({ cash, portfolio, transactions, stocks }));
  }, [cash, portfolio, transactions, stocks]);

  const selectedStock = stocks.find((stock) => stock.symbol === selectedSymbol) ?? stocks[0];
  const filteredStocks = stocks.filter((stock) =>
    `${stock.symbol} ${stock.name} ${stock.sector}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const holdingsValue = useMemo(() => {
    return Object.entries(portfolio).reduce((sum, [symbol, holding]) => {
      const stock = stocks.find((item) => item.symbol === symbol);
      return sum + (stock ? stock.price * holding.shares : 0);
    }, 0);
  }, [portfolio, stocks]);

  const investedCost = Object.values(portfolio).reduce((sum, holding) => sum + holding.averagePrice * holding.shares, 0);
  const totalValue = cash + holdingsValue;
  const totalReturn = holdingsValue - investedCost;
  const totalReturnPercent = investedCost > 0 ? (totalReturn / investedCost) * 100 : 0;

  const refreshMarket = () => {
    setStocks((currentStocks) => currentStocks.map((stock) => {
      const movement = (Math.random() - 0.47) * 4;
      const nextPrice = Math.max(1, stock.price * (1 + movement / 100));
      return { ...stock, price: Number(nextPrice.toFixed(2)), change: Number(movement.toFixed(2)) };
    }));
    setMessage('Tržne cene so osvežene s simuliranimi premiki.');
  };

  const placeOrder = () => {
    const shares = Number(quantity);
    if (!selectedStock || !Number.isFinite(shares) || shares <= 0) {
      setMessage('Vnesi veljavno količino delnic.');
      return;
    }

    const orderValue = shares * selectedStock.price;
    const currentHolding = portfolio[selectedStock.symbol] ?? { shares: 0, averagePrice: 0 };

    if (orderType === 'buy') {
      if (orderValue > cash) {
        setMessage('Nimaš dovolj denarja za ta nakup.');
        return;
      }

      const newShares = currentHolding.shares + shares;
      const newAverage = ((currentHolding.averagePrice * currentHolding.shares) + orderValue) / newShares;
      setCash((currentCash) => currentCash - orderValue);
      setPortfolio((currentPortfolio) => ({
        ...currentPortfolio,
        [selectedStock.symbol]: { shares: newShares, averagePrice: newAverage }
      }));
      recordTransaction('Nakup', shares, selectedStock, orderValue);
      setMessage(`Kupljeno: ${formatShares(shares)} ${selectedStock.symbol}.`);
      return;
    }

    if (shares > currentHolding.shares) {
      setMessage('Ne moreš prodati več delnic, kot jih imaš v portfelju.');
      return;
    }

    const remainingShares = currentHolding.shares - shares;
    setCash((currentCash) => currentCash + orderValue);
    setPortfolio((currentPortfolio) => {
      const nextPortfolio = { ...currentPortfolio };
      if (remainingShares <= 0.000001) {
        delete nextPortfolio[selectedStock.symbol];
      } else {
        nextPortfolio[selectedStock.symbol] = { ...currentHolding, shares: remainingShares };
      }
      return nextPortfolio;
    });
    recordTransaction('Prodaja', shares, selectedStock, orderValue);
    setMessage(`Prodano: ${formatShares(shares)} ${selectedStock.symbol}.`);
  };

  const recordTransaction = (type, shares, stock, value) => {
    setTransactions((currentTransactions) => [{
      id: Date.now(),
      type,
      symbol: stock.symbol,
      shares,
      price: stock.price,
      value,
      createdAt: new Date().toISOString()
    }, ...currentTransactions].slice(0, 12));
  };

  const resetSimulator = () => {
    setCash(STARTING_CASH);
    setPortfolio({});
    setTransactions([]);
    setStocks(initialMarket);
    setMessage('Simulator je ponastavljen na začetno stanje.');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="bg-gradient-to-br from-emerald-500 via-sky-500 to-indigo-700 px-5 pb-8 pt-6 shadow-2xl">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-100">Borza demo</p>
              <h1 className="mt-2 text-4xl font-black">Aplikacija za trgovanje</h1>
              <p className="mt-2 max-w-2xl text-sky-50">Simuliraj nakupe in prodaje delnic, spremljaj portfelj ter se uči upravljanja tveganj brez pravega denarja.</p>
            </div>
            <button onClick={refreshMarket} className="rounded-2xl bg-white/15 p-4 backdrop-blur transition hover:bg-white/25" aria-label="Osveži trg">
              <RefreshCw className="h-7 w-7" />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <MetricCard icon={<Wallet />} label="Gotovina" value={formatMoney(cash)} />
            <MetricCard icon={<BriefcaseBusiness />} label="Vrednost delnic" value={formatMoney(holdingsValue)} />
            <MetricCard icon={<DollarSign />} label="Skupna vrednost" value={formatMoney(totalValue)} />
            <MetricCard icon={<TrendingUp />} label="Donos" value={`${formatMoney(totalReturn)} (${totalReturnPercent.toFixed(2)}%)`} positive={totalReturn >= 0} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-5 py-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-6">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="flex items-center gap-2 text-2xl font-bold"><BarChart3 className="text-emerald-300" /> Trg</h2>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Išči simbol ali podjetje" className="w-full rounded-2xl border border-white/10 bg-slate-900 py-3 pl-10 pr-4 outline-none ring-emerald-400 focus:ring-2 sm:w-72" />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {filteredStocks.map((stock) => (
                <button key={stock.symbol} onClick={() => setSelectedSymbol(stock.symbol)} className={`rounded-2xl border p-4 text-left transition hover:-translate-y-1 hover:bg-white/10 ${selectedSymbol === stock.symbol ? 'border-emerald-300 bg-emerald-400/10' : 'border-white/10 bg-slate-900/80'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xl font-black">{stock.symbol}</div>
                      <div className="text-sm text-slate-300">{stock.name}</div>
                      <div className="mt-2 text-xs uppercase tracking-wider text-slate-500">{stock.sector}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{formatMoney(stock.price)}</div>
                      <div className={`mt-1 flex items-center justify-end gap-1 text-sm font-semibold ${stock.change >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                        {stock.change >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                        {stock.change.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-amber-300/30 bg-amber-300/10 p-5 text-amber-50">
            <div className="flex gap-3">
              <ShieldAlert className="mt-1 h-6 w-6 flex-shrink-0" />
              <p><strong>Opozorilo:</strong> aplikacija je izobraževalni simulator in ne izvaja pravih naročil. Pred resničnim vlaganjem preveri stroške, davke, likvidnost in tveganje izgube kapitala.</p>
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl">
            <h2 className="mb-4 text-2xl font-bold">Novo naročilo</h2>
            <div className="space-y-4">
              <select value={selectedSymbol} onChange={(event) => setSelectedSymbol(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-slate-900 p-3 outline-none ring-emerald-400 focus:ring-2">
                {stocks.map((stock) => <option key={stock.symbol} value={stock.symbol}>{stock.symbol} · {formatMoney(stock.price)}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setOrderType('buy')} className={`rounded-2xl p-3 font-bold ${orderType === 'buy' ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'}`}>Nakup</button>
                <button onClick={() => setOrderType('sell')} className={`rounded-2xl p-3 font-bold ${orderType === 'sell' ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-300'}`}>Prodaja</button>
              </div>
              <input type="number" min="0" step="0.01" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="w-full rounded-2xl border border-white/10 bg-slate-900 p-3 outline-none ring-emerald-400 focus:ring-2" placeholder="Količina" />
              <div className="rounded-2xl bg-slate-900 p-4 text-sm text-slate-300">
                Ocenjena vrednost: <strong className="text-white">{formatMoney((Number(quantity) || 0) * selectedStock.price)}</strong>
              </div>
              <button onClick={placeOrder} className="w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-500 p-4 font-black text-slate-950 transition hover:scale-[1.02]">Oddaj simulirano naročilo</button>
              {message && <p className="rounded-2xl bg-slate-800 p-3 text-sm text-slate-200">{message}</p>}
            </div>
          </div>

          <PortfolioList portfolio={portfolio} stocks={stocks} />
          <TransactionList transactions={transactions} />
          <button onClick={resetSimulator} className="w-full rounded-2xl border border-red-400/40 p-3 font-semibold text-red-200 hover:bg-red-500/10">Ponastavi simulator</button>
        </aside>
      </main>
    </div>
  );
};

const MetricCard = ({ icon, label, value, positive = true }) => (
  <div className="rounded-3xl border border-white/20 bg-white/15 p-4 backdrop-blur">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">{icon}</div>
    <div className="text-sm text-sky-50">{label}</div>
    <div className={`mt-1 text-xl font-black ${positive ? 'text-white' : 'text-red-100'}`}>{value}</div>
  </div>
);

const PortfolioList = ({ portfolio, stocks }) => {
  const entries = Object.entries(portfolio);
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl">
      <h2 className="mb-4 text-2xl font-bold">Portfelj</h2>
      {entries.length === 0 ? <p className="text-slate-400">Portfelj je prazen. Kupi prvo delnico.</p> : (
        <div className="space-y-3">
          {entries.map(([symbol, holding]) => {
            const stock = stocks.find((item) => item.symbol === symbol);
            const marketValue = (stock?.price ?? 0) * holding.shares;
            const profit = marketValue - holding.averagePrice * holding.shares;
            return (
              <div key={symbol} className="rounded-2xl bg-slate-900 p-4">
                <div className="flex justify-between gap-3">
                  <div>
                    <div className="font-black">{symbol}</div>
                    <div className="text-sm text-slate-400">{formatShares(holding.shares)} delnic @ {formatMoney(holding.averagePrice)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{formatMoney(marketValue)}</div>
                    <div className={profit >= 0 ? 'text-sm text-emerald-300' : 'text-sm text-red-300'}>{formatMoney(profit)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const TransactionList = ({ transactions }) => (
  <div className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl">
    <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold"><History className="text-sky-300" /> Zgodovina</h2>
    {transactions.length === 0 ? <p className="text-slate-400">Ni transakcij.</p> : (
      <div className="space-y-3">
        {transactions.map((transaction) => (
          <div key={transaction.id} className="rounded-2xl bg-slate-900 p-3 text-sm">
            <div className="flex justify-between font-bold">
              <span className={transaction.type === 'Nakup' ? 'text-emerald-300' : 'text-red-300'}>{transaction.type} {transaction.symbol}</span>
              <span>{formatMoney(transaction.value)}</span>
            </div>
            <div className="mt-1 text-slate-400">{formatShares(transaction.shares)} delnic po {formatMoney(transaction.price)} · {new Date(transaction.createdAt).toLocaleString('sl-SI')}</div>
          </div>
        ))}
      </div>
    )}
  </div>
);

export default TradingApp;

const root = createRoot(document.getElementById('root'));
root.render(<TradingApp />);
