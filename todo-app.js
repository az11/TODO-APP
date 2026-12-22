import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowUpRight, BarChart3, BriefcaseBusiness, DollarSign, History, Lock, RefreshCw, Search, ShieldAlert, TrendingUp, Wallet, X } from 'lucide-react';
const STARTING_CASH = 10000;
const LOCK_STORAGE_KEY = 'todoAppLock';
const initialMarket = [{
  symbol: 'AAPL',
  name: 'Apple Inc.',
  sector: 'Tehnologija',
  price: 203.14,
  change: 1.24
}, {
  symbol: 'MSFT',
  name: 'Microsoft',
  sector: 'Tehnologija',
  price: 491.32,
  change: 0.86
}, {
  symbol: 'TSLA',
  name: 'Tesla',
  sector: 'Avtomobili',
  price: 184.72,
  change: -2.18
}, {
  symbol: 'NVDA',
  name: 'NVIDIA',
  sector: 'Polprevodniki',
  price: 126.58,
  change: 3.42
}, {
  symbol: 'AMZN',
  name: 'Amazon',
  sector: 'Potrošnja',
  price: 187.23,
  change: -0.43
}, {
  symbol: 'GOOGL',
  name: 'Alphabet',
  sector: 'Komunikacije',
  price: 176.11,
  change: 1.03
}];
const formatMoney = value => new Intl.NumberFormat('sl-SI', {
  style: 'currency',
  currency: 'USD'
}).format(value);
const formatShares = value => Number(value).toLocaleString('sl-SI', {
  maximumFractionDigits: 6
});

// Hash a string with SHA-256 so the password / security answer are never
// stored in plain text in localStorage. Returns a hex string.
const hashText = async text => {
  const data = new TextEncoder().encode(text);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
};
const readSavedLock = () => {
  try {
    const savedLock = localStorage.getItem(LOCK_STORAGE_KEY);
    return savedLock ? JSON.parse(savedLock) : null;
  } catch {
    return null;
  }
};
const emptyLockForm = {
  current: '',
  password: '',
  confirm: '',
  question: '',
  answer: ''
};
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
  const [hydrated, setHydrated] = useState(false);

  // App lock (PIN/password) state
  const [appLock, setAppLock] = useState(() => readSavedLock());
  const [isLocked, setIsLocked] = useState(() => Boolean(readSavedLock()));
  const [showLockModal, setShowLockModal] = useState(false);
  const [unlockInput, setUnlockInput] = useState('');
  const [lockError, setLockError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [resetAnswer, setResetAnswer] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [lockForm, setLockForm] = useState(emptyLockForm);
  useEffect(() => {
    const savedState = localStorage.getItem('tradingAppState');
    if (savedState) {
      const parsed = JSON.parse(savedState);
      setCash(parsed.cash ?? STARTING_CASH);
      setPortfolio(parsed.portfolio ?? {});
      setTransactions(parsed.transactions ?? []);
      setStocks(parsed.stocks ?? initialMarket);
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('tradingAppState', JSON.stringify({
      cash,
      portfolio,
      transactions,
      stocks
    }));
  }, [cash, portfolio, transactions, stocks, hydrated]);
  const selectedStock = stocks.find(stock => stock.symbol === selectedSymbol) ?? stocks[0];
  const filteredStocks = stocks.filter(stock => `${stock.symbol} ${stock.name} ${stock.sector}`.toLowerCase().includes(searchQuery.toLowerCase()));
  const holdingsValue = useMemo(() => {
    return Object.entries(portfolio).reduce((sum, [symbol, holding]) => {
      const stock = stocks.find(item => item.symbol === symbol);
      return sum + (stock ? stock.price * holding.shares : 0);
    }, 0);
  }, [portfolio, stocks]);
  const investedCost = Object.values(portfolio).reduce((sum, holding) => sum + holding.averagePrice * holding.shares, 0);
  const totalValue = cash + holdingsValue;
  const totalReturn = holdingsValue - investedCost;
  const totalReturnPercent = investedCost > 0 ? totalReturn / investedCost * 100 : 0;
  const refreshMarket = () => {
    setStocks(currentStocks => currentStocks.map(stock => {
      const movement = (Math.random() - 0.47) * 4;
      const nextPrice = Math.max(1, stock.price * (1 + movement / 100));
      return {
        ...stock,
        price: Number(nextPrice.toFixed(2)),
        change: Number(movement.toFixed(2))
      };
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
    const currentHolding = portfolio[selectedStock.symbol] ?? {
      shares: 0,
      averagePrice: 0
    };
    if (orderType === 'buy') {
      if (orderValue > cash) {
        setMessage('Nimaš dovolj denarja za ta nakup.');
        return;
      }
      const newShares = currentHolding.shares + shares;
      const newAverage = (currentHolding.averagePrice * currentHolding.shares + orderValue) / newShares;
      setCash(currentCash => currentCash - orderValue);
      setPortfolio(currentPortfolio => ({
        ...currentPortfolio,
        [selectedStock.symbol]: {
          shares: newShares,
          averagePrice: newAverage
        }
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
    setCash(currentCash => currentCash + orderValue);
    setPortfolio(currentPortfolio => {
      const nextPortfolio = {
        ...currentPortfolio
      };
      if (remainingShares <= 0.000001) {
        delete nextPortfolio[selectedStock.symbol];
      } else {
        nextPortfolio[selectedStock.symbol] = {
          ...currentHolding,
          shares: remainingShares
        };
      }
      return nextPortfolio;
    });
    recordTransaction('Prodaja', shares, selectedStock, orderValue);
    setMessage(`Prodano: ${formatShares(shares)} ${selectedStock.symbol}.`);
  };
  const recordTransaction = (type, shares, stock, value) => {
    setTransactions(currentTransactions => [{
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

  // --- App lock / password reset ---

  const persistLock = config => {
    if (config) {
      localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(config));
    } else {
      localStorage.removeItem(LOCK_STORAGE_KEY);
    }
    setAppLock(config);
  };
  const resetLockForm = () => {
    setLockForm(emptyLockForm);
    setLockError('');
  };
  const handleSaveLock = async () => {
    setLockError('');
    if (appLock) {
      const currentHash = await hashText(lockForm.current);
      if (currentHash !== appLock.passwordHash) {
        setLockError('Napačno trenutno geslo.');
        return;
      }
    }
    if (lockForm.password.length < 4) {
      setLockError('Geslo mora imeti vsaj 4 znake.');
      return;
    }
    if (lockForm.password !== lockForm.confirm) {
      setLockError('Gesli se ne ujemata.');
      return;
    }
    if (!lockForm.question.trim() || !lockForm.answer.trim()) {
      setLockError('Vnesi varnostno vprašanje in odgovor (za ponastavitev gesla).');
      return;
    }
    persistLock({
      passwordHash: await hashText(lockForm.password),
      securityQuestion: lockForm.question.trim(),
      securityAnswerHash: await hashText(lockForm.answer.trim().toLowerCase())
    });
    resetLockForm();
    setShowLockModal(false);
  };
  const handleRemoveLock = async () => {
    setLockError('');
    const currentHash = await hashText(lockForm.current);
    if (currentHash !== appLock.passwordHash) {
      setLockError('Napačno trenutno geslo.');
      return;
    }
    persistLock(null);
    resetLockForm();
    setShowLockModal(false);
  };
  const handleUnlock = async () => {
    const inputHash = await hashText(unlockInput);
    if (inputHash === appLock.passwordHash) {
      setIsLocked(false);
      setUnlockInput('');
      setLockError('');
    } else {
      setLockError('Napačno geslo.');
    }
  };
  const handleResetPassword = async () => {
    setLockError('');
    const answerHash = await hashText(resetAnswer.trim().toLowerCase());
    if (answerHash !== appLock.securityAnswerHash) {
      setLockError('Napačen odgovor na varnostno vprašanje.');
      return;
    }
    if (resetNewPassword.length < 4) {
      setLockError('Novo geslo mora imeti vsaj 4 znake.');
      return;
    }
    persistLock({
      ...appLock,
      passwordHash: await hashText(resetNewPassword)
    });
    setIsLocked(false);
    setForgotMode(false);
    setResetAnswer('');
    setResetNewPassword('');
    setUnlockInput('');
    setLockError('');
  };
  if (isLocked && appLock) {
    return /*#__PURE__*/React.createElement("div", {
      className: "min-h-screen bg-slate-950 text-white flex items-center justify-center p-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-sm rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center mb-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mb-3"
    }, /*#__PURE__*/React.createElement(Lock, {
      className: "w-8 h-8 text-slate-950"
    })), /*#__PURE__*/React.createElement("h2", {
      className: "text-xl font-bold"
    }, forgotMode ? 'Ponastavi geslo' : 'Aplikacija zaklenjena'), /*#__PURE__*/React.createElement("p", {
      className: "mt-2 text-sm text-slate-400 text-center"
    }, "Portfelj in naro\u010Dila so skriti, dokler ne vnese\u0161 gesla.")), !forgotMode ? /*#__PURE__*/React.createElement("div", {
      className: "space-y-4"
    }, /*#__PURE__*/React.createElement("input", {
      type: "password",
      inputMode: "numeric",
      placeholder: "Vnesi geslo",
      value: unlockInput,
      onChange: e => {
        setUnlockInput(e.target.value);
        setLockError('');
      },
      onKeyDown: e => {
        if (e.key === 'Enter') handleUnlock();
      },
      autoFocus: true,
      className: "w-full rounded-2xl border border-white/10 bg-slate-900 p-3 text-center outline-none ring-emerald-400 focus:ring-2"
    }), lockError && /*#__PURE__*/React.createElement("p", {
      className: "text-sm text-red-300 text-center"
    }, lockError), /*#__PURE__*/React.createElement("button", {
      onClick: handleUnlock,
      className: "w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-500 p-3 font-black text-slate-950"
    }, "Odkleni"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setForgotMode(true);
        setLockError('');
      },
      className: "w-full text-sm text-sky-300 font-medium"
    }, "Pozabljeno geslo?")) : /*#__PURE__*/React.createElement("div", {
      className: "space-y-4"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: "block mb-2 text-sm font-semibold text-slate-300"
    }, appLock.securityQuestion), /*#__PURE__*/React.createElement("input", {
      type: "text",
      placeholder: "Odgovor",
      value: resetAnswer,
      onChange: e => {
        setResetAnswer(e.target.value);
        setLockError('');
      },
      className: "w-full rounded-2xl border border-white/10 bg-slate-900 p-3 outline-none ring-emerald-400 focus:ring-2"
    })), /*#__PURE__*/React.createElement("input", {
      type: "password",
      inputMode: "numeric",
      placeholder: "Novo geslo (vsaj 4 znake)",
      value: resetNewPassword,
      onChange: e => {
        setResetNewPassword(e.target.value);
        setLockError('');
      },
      className: "w-full rounded-2xl border border-white/10 bg-slate-900 p-3 outline-none ring-emerald-400 focus:ring-2"
    }), lockError && /*#__PURE__*/React.createElement("p", {
      className: "text-sm text-red-300 text-center"
    }, lockError), /*#__PURE__*/React.createElement("button", {
      onClick: handleResetPassword,
      className: "w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-500 p-3 font-black text-slate-950"
    }, "Ponastavi in odkleni"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setForgotMode(false);
        setResetAnswer('');
        setResetNewPassword('');
        setLockError('');
      },
      className: "w-full text-sm text-sky-300 font-medium"
    }, "Nazaj na prijavo"))));
  }
  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen bg-slate-950 text-white"
  }, /*#__PURE__*/React.createElement("header", {
    className: "bg-gradient-to-br from-emerald-500 via-sky-500 to-indigo-700 px-5 pb-8 pt-6 shadow-2xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mx-auto max-w-6xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-8 flex items-center justify-between gap-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-semibold uppercase tracking-[0.3em] text-emerald-100"
  }, "Borza demo"), /*#__PURE__*/React.createElement("h1", {
    className: "mt-2 text-4xl font-black"
  }, "Aplikacija za trgovanje"), /*#__PURE__*/React.createElement("p", {
    className: "mt-2 max-w-2xl text-sky-50"
  }, "Simuliraj nakupe in prodaje delnic, spremljaj portfelj ter se u\u010Di upravljanja tveganj brez pravega denarja.")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      resetLockForm();
      setShowLockModal(true);
    },
    className: "rounded-2xl bg-white/15 p-4 backdrop-blur transition hover:bg-white/25",
    "aria-label": appLock ? 'Spremeni geslo' : 'Nastavi geslo'
  }, /*#__PURE__*/React.createElement(Lock, {
    className: `h-7 w-7 ${appLock ? 'text-emerald-100' : ''}`
  })), /*#__PURE__*/React.createElement("button", {
    onClick: refreshMarket,
    className: "rounded-2xl bg-white/15 p-4 backdrop-blur transition hover:bg-white/25",
    "aria-label": "Osve\u017Ei trg"
  }, /*#__PURE__*/React.createElement(RefreshCw, {
    className: "h-7 w-7"
  })))), /*#__PURE__*/React.createElement("div", {
    className: "grid gap-4 md:grid-cols-4"
  }, /*#__PURE__*/React.createElement(MetricCard, {
    icon: /*#__PURE__*/React.createElement(Wallet, null),
    label: "Gotovina",
    value: formatMoney(cash)
  }), /*#__PURE__*/React.createElement(MetricCard, {
    icon: /*#__PURE__*/React.createElement(BriefcaseBusiness, null),
    label: "Vrednost delnic",
    value: formatMoney(holdingsValue)
  }), /*#__PURE__*/React.createElement(MetricCard, {
    icon: /*#__PURE__*/React.createElement(DollarSign, null),
    label: "Skupna vrednost",
    value: formatMoney(totalValue)
  }), /*#__PURE__*/React.createElement(MetricCard, {
    icon: /*#__PURE__*/React.createElement(TrendingUp, null),
    label: "Donos",
    value: `${formatMoney(totalReturn)} (${totalReturnPercent.toFixed(2)}%)`,
    positive: totalReturn >= 0
  })))), /*#__PURE__*/React.createElement("main", {
    className: "mx-auto grid max-w-6xl gap-6 px-5 py-6 lg:grid-cols-[1.2fr_0.8fr]"
  }, /*#__PURE__*/React.createElement("section", {
    className: "space-y-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "flex items-center gap-2 text-2xl font-bold"
  }, /*#__PURE__*/React.createElement(BarChart3, {
    className: "text-emerald-300"
  }), " Trg"), /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement(Search, {
    className: "absolute left-3 top-3 h-5 w-5 text-slate-400"
  }), /*#__PURE__*/React.createElement("input", {
    value: searchQuery,
    onChange: event => setSearchQuery(event.target.value),
    placeholder: "I\u0161\u010Di simbol ali podjetje",
    className: "w-full rounded-2xl border border-white/10 bg-slate-900 py-3 pl-10 pr-4 outline-none ring-emerald-400 focus:ring-2 sm:w-72"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "grid gap-3 md:grid-cols-2"
  }, filteredStocks.map(stock => /*#__PURE__*/React.createElement("button", {
    key: stock.symbol,
    onClick: () => setSelectedSymbol(stock.symbol),
    className: `rounded-2xl border p-4 text-left transition hover:-translate-y-1 hover:bg-white/10 ${selectedSymbol === stock.symbol ? 'border-emerald-300 bg-emerald-400/10' : 'border-white/10 bg-slate-900/80'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-start justify-between gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "text-xl font-black"
  }, stock.symbol), /*#__PURE__*/React.createElement("div", {
    className: "text-sm text-slate-300"
  }, stock.name), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 text-xs uppercase tracking-wider text-slate-500"
  }, stock.sector)), /*#__PURE__*/React.createElement("div", {
    className: "text-right"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-lg font-bold"
  }, formatMoney(stock.price)), /*#__PURE__*/React.createElement("div", {
    className: `mt-1 flex items-center justify-end gap-1 text-sm font-semibold ${stock.change >= 0 ? 'text-emerald-300' : 'text-red-300'}`
  }, stock.change >= 0 ? /*#__PURE__*/React.createElement(ArrowUpRight, {
    className: "h-4 w-4"
  }) : /*#__PURE__*/React.createElement(ArrowDownRight, {
    className: "h-4 w-4"
  }), stock.change.toFixed(2), "%"))))))), /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl border border-amber-300/30 bg-amber-300/10 p-5 text-amber-50"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement(ShieldAlert, {
    className: "mt-1 h-6 w-6 flex-shrink-0"
  }), /*#__PURE__*/React.createElement("p", null, /*#__PURE__*/React.createElement("strong", null, "Opozorilo:"), " aplikacija je izobra\u017Eevalni simulator in ne izvaja pravih naro\u010Dil. Pred resni\u010Dnim vlaganjem preveri stro\u0161ke, davke, likvidnost in tveganje izgube kapitala.")))), /*#__PURE__*/React.createElement("aside", {
    className: "space-y-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "mb-4 text-2xl font-bold"
  }, "Novo naro\u010Dilo"), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("select", {
    value: selectedSymbol,
    onChange: event => setSelectedSymbol(event.target.value),
    className: "w-full rounded-2xl border border-white/10 bg-slate-900 p-3 outline-none ring-emerald-400 focus:ring-2"
  }, stocks.map(stock => /*#__PURE__*/React.createElement("option", {
    key: stock.symbol,
    value: stock.symbol
  }, stock.symbol, " \xB7 ", formatMoney(stock.price)))), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setOrderType('buy'),
    className: `rounded-2xl p-3 font-bold ${orderType === 'buy' ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300'}`
  }, "Nakup"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setOrderType('sell'),
    className: `rounded-2xl p-3 font-bold ${orderType === 'sell' ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-300'}`
  }, "Prodaja")), /*#__PURE__*/React.createElement("input", {
    type: "number",
    min: "0",
    step: "0.01",
    value: quantity,
    onChange: event => setQuantity(event.target.value),
    className: "w-full rounded-2xl border border-white/10 bg-slate-900 p-3 outline-none ring-emerald-400 focus:ring-2",
    placeholder: "Koli\u010Dina"
  }), /*#__PURE__*/React.createElement("div", {
    className: "rounded-2xl bg-slate-900 p-4 text-sm text-slate-300"
  }, "Ocenjena vrednost: ", /*#__PURE__*/React.createElement("strong", {
    className: "text-white"
  }, formatMoney((Number(quantity) || 0) * selectedStock.price))), /*#__PURE__*/React.createElement("button", {
    onClick: placeOrder,
    className: "w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-500 p-4 font-black text-slate-950 transition hover:scale-[1.02]"
  }, "Oddaj simulirano naro\u010Dilo"), message && /*#__PURE__*/React.createElement("p", {
    className: "rounded-2xl bg-slate-800 p-3 text-sm text-slate-200"
  }, message))), /*#__PURE__*/React.createElement(PortfolioList, {
    portfolio: portfolio,
    stocks: stocks
  }), /*#__PURE__*/React.createElement(TransactionList, {
    transactions: transactions
  }), /*#__PURE__*/React.createElement("button", {
    onClick: resetSimulator,
    className: "w-full rounded-2xl border border-red-400/40 p-3 font-semibold text-red-200 hover:bg-red-500/10"
  }, "Ponastavi simulator"))), showLockModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center sm:justify-center p-0 sm:p-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-6"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-xl font-bold"
  }, appLock ? 'Spremeni geslo' : 'Nastavi geslo'), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setShowLockModal(false);
      resetLockForm();
    },
    "aria-label": "Zapri"
  }, /*#__PURE__*/React.createElement(X, {
    className: "w-6 h-6 text-slate-400"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, appLock && /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: "Trenutno geslo",
    value: lockForm.current,
    onChange: e => setLockForm({
      ...lockForm,
      current: e.target.value
    }),
    className: "w-full rounded-2xl border border-white/10 bg-slate-950 p-3 outline-none ring-emerald-400 focus:ring-2"
  }), /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: appLock ? 'Novo geslo (vsaj 4 znake)' : 'Geslo (vsaj 4 znake)',
    value: lockForm.password,
    onChange: e => setLockForm({
      ...lockForm,
      password: e.target.value
    }),
    className: "w-full rounded-2xl border border-white/10 bg-slate-950 p-3 outline-none ring-emerald-400 focus:ring-2"
  }), /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: "Ponovi geslo",
    value: lockForm.confirm,
    onChange: e => setLockForm({
      ...lockForm,
      confirm: e.target.value
    }),
    className: "w-full rounded-2xl border border-white/10 bg-slate-950 p-3 outline-none ring-emerald-400 focus:ring-2"
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "Varnostno vpra\u0161anje (npr. Ime hi\u0161nega ljubljen\u010Dka?)",
    value: lockForm.question,
    onChange: e => setLockForm({
      ...lockForm,
      question: e.target.value
    }),
    className: "w-full rounded-2xl border border-white/10 bg-slate-950 p-3 outline-none ring-emerald-400 focus:ring-2"
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "Odgovor (za ponastavitev gesla)",
    value: lockForm.answer,
    onChange: e => setLockForm({
      ...lockForm,
      answer: e.target.value
    }),
    className: "w-full rounded-2xl border border-white/10 bg-slate-950 p-3 outline-none ring-emerald-400 focus:ring-2"
  }), lockError && /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-red-300"
  }, lockError), /*#__PURE__*/React.createElement("button", {
    onClick: handleSaveLock,
    className: "w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-500 p-4 font-black text-slate-950"
  }, appLock ? 'Shrani spremembe' : 'Vklopi zaklep'), appLock && /*#__PURE__*/React.createElement("button", {
    onClick: handleRemoveLock,
    className: "w-full rounded-2xl border border-red-400/40 p-3 font-semibold text-red-200 hover:bg-red-500/10"
  }, "Odstrani zaklep")))));
};
const MetricCard = ({
  icon,
  label,
  value,
  positive = true
}) => /*#__PURE__*/React.createElement("div", {
  className: "rounded-3xl border border-white/20 bg-white/15 p-4 backdrop-blur"
}, /*#__PURE__*/React.createElement("div", {
  className: "mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20"
}, icon), /*#__PURE__*/React.createElement("div", {
  className: "text-sm text-sky-50"
}, label), /*#__PURE__*/React.createElement("div", {
  className: `mt-1 text-xl font-black ${positive ? 'text-white' : 'text-red-100'}`
}, value));
const PortfolioList = ({
  portfolio,
  stocks
}) => {
  const entries = Object.entries(portfolio);
  return /*#__PURE__*/React.createElement("div", {
    className: "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "mb-4 text-2xl font-bold"
  }, "Portfelj"), entries.length === 0 ? /*#__PURE__*/React.createElement("p", {
    className: "text-slate-400"
  }, "Portfelj je prazen. Kupi prvo delnico.") : /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, entries.map(([symbol, holding]) => {
    const stock = stocks.find(item => item.symbol === symbol);
    const marketValue = (stock?.price ?? 0) * holding.shares;
    const profit = marketValue - holding.averagePrice * holding.shares;
    return /*#__PURE__*/React.createElement("div", {
      key: symbol,
      className: "rounded-2xl bg-slate-900 p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between gap-3"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      className: "font-black"
    }, symbol), /*#__PURE__*/React.createElement("div", {
      className: "text-sm text-slate-400"
    }, formatShares(holding.shares), " delnic @ ", formatMoney(holding.averagePrice))), /*#__PURE__*/React.createElement("div", {
      className: "text-right"
    }, /*#__PURE__*/React.createElement("div", {
      className: "font-bold"
    }, formatMoney(marketValue)), /*#__PURE__*/React.createElement("div", {
      className: profit >= 0 ? 'text-sm text-emerald-300' : 'text-sm text-red-300'
    }, formatMoney(profit)))));
  })));
};
const TransactionList = ({
  transactions
}) => /*#__PURE__*/React.createElement("div", {
  className: "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-xl"
}, /*#__PURE__*/React.createElement("h2", {
  className: "mb-4 flex items-center gap-2 text-2xl font-bold"
}, /*#__PURE__*/React.createElement(History, {
  className: "text-sky-300"
}), " Zgodovina"), transactions.length === 0 ? /*#__PURE__*/React.createElement("p", {
  className: "text-slate-400"
}, "Ni transakcij.") : /*#__PURE__*/React.createElement("div", {
  className: "space-y-3"
}, transactions.map(transaction => /*#__PURE__*/React.createElement("div", {
  key: transaction.id,
  className: "rounded-2xl bg-slate-900 p-3 text-sm"
}, /*#__PURE__*/React.createElement("div", {
  className: "flex justify-between font-bold"
}, /*#__PURE__*/React.createElement("span", {
  className: transaction.type === 'Nakup' ? 'text-emerald-300' : 'text-red-300'
}, transaction.type, " ", transaction.symbol), /*#__PURE__*/React.createElement("span", null, formatMoney(transaction.value))), /*#__PURE__*/React.createElement("div", {
  className: "mt-1 text-slate-400"
}, formatShares(transaction.shares), " delnic po ", formatMoney(transaction.price), " \xB7 ", new Date(transaction.createdAt).toLocaleString('sl-SI'))))));
export default TradingApp;
const root = createRoot(document.getElementById('root'));
root.render(/*#__PURE__*/React.createElement(TradingApp, null));
