import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Printer,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  Building2,
  User,
  IndianRupee,
  RefreshCw,
  Copy,
  Check
} from 'lucide-react';

const SAMPLE_COMMANDS = [
  {
    label: 'Travel Package (Hinglish)',
    text: 'Rahul Sharma ke liye 3-day Manali trip ka quote banao: hotel 8,000, cab saade chaar hazaar, aur 5% GST'
  },
  {
    label: 'Bridal Mehndi Booking',
    text: 'Pooja Verma ke liye Bridal Mehndi package: full hand bridal design 5,500, guest mehndi pachis sau, travel 500'
  },
  {
    label: 'Website Design Quote',
    text: 'Sharma Dental Clinic ke liye Website Redesign: landing page 12k, domain aur hosting 2.5k, aur 18% GST'
  }
];

function formatINR(num) {
  const clean = Number.isFinite(num) ? Math.round(num) : 0;
  return clean.toLocaleString('en-IN');
}

function normalizeSpokenNumbers(raw) {
  let text = raw.toLowerCase();

  // Common Hindi/Hinglish spoken number phrases
  const phraseMap = [
    [/saade\s+chaar\s+hazaar|sadhe\s+char\s+hazar/g, '4500'],
    [/saade\s+teen\s+hazaar|sadhe\s+teen\s+hazar/g, '3500'],
    [/saade\s+do\s+hazaar|sadhe\s+do\s+hazar/g, '2500'],
    [/saade\s+paanch\s+hazaar|sadhe\s+panch\s+hazar/g, '5500'],
    [/dhai\s+hazaar|dhai\s+hazar/g, '2500'],
    [/dedh\s+hazaar|dedh\s+hazar/g, '1500'],
    [/pachis\s+sau|pachchis\s+sau/g, '2500'],
    [/pandrah\s+sau|pandra\s+sau/g, '1500'],
    [/gyarah\s+sau|gyara\s+sau/g, '1100'],
    [/ikkyavan\s+sau|ikyavan\s+sau/g, '5100'],
    [/panch\s+sau|paanch\s+sau/g, '500'],
    [/aath\s+hazaar|ath\s+hazar/g, '8000'],
    [/das\s+hazaar|dus\s+hazar/g, '10000'],
    [/paanch\s+hazaar|panch\s+hazar/g, '5000'],
    [/chaar\s+hazaar|char\s+hazar/g, '4000'],
    [/teen\s+hazaar|teen\s+hazar/g, '3000'],
    [/do\s+hazaar|do\s+hazar/g, '2000'],
    [/ek\s+hazaar|ek\s+hazar/g, '1000'],
  ];

  for (const [pattern, replacement] of phraseMap) {
    text = text.replace(pattern, replacement);
  }

  // Handle "2.5k" or "12k"
  text = text.replace(/(\d+(?:\.\d+)?)\s*k\b/g, (_, n) => String(Math.round(parseFloat(n) * 1000)));

  return text;
}

function parseHinglishQuote(transcript) {
  const cleaned = normalizeSpokenNumbers(transcript);

  // Extract client name (before "ke liye" or "for")
  let clientName = 'Valued Customer';
  const hindiClientMatch = transcript.match(/([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})\s+ke\s+liye/i);
  const engClientMatch = transcript.match(/for\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})/i);
  if (hindiClientMatch) {
    clientName = hindiClientMatch[1].trim();
  } else if (engClientMatch) {
    clientName = engClientMatch[1].trim();
  }

  // Extract service title (between "ke liye" and "ka quote" or ":")
  let serviceTitle = 'Service Estimate';
  const serviceMatch = transcript.match(/ke\s+liye\s+(.+?)(?:\s+ka\s+quote|\s+quote|:)/i);
  if (serviceMatch && serviceMatch[1]) {
    serviceTitle = serviceMatch[1].trim().replace(/^./, (c) => c.toUpperCase());
  }

  // Extract GST percentage
  let gstRate = 0;
  const gstMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*%\s*gst/i) || cleaned.match(/gst\s*(\d+(?:\.\d+)?)\s*%/i);
  if (gstMatch) {
    gstRate = parseFloat(gstMatch[1]);
  }

  // Isolate items portion (after ":" or "banao" or "liye")
  let itemsSegment = cleaned;
  if (cleaned.includes(':')) {
    itemsSegment = cleaned.split(':').slice(1).join(':');
  } else if (cleaned.includes('banao')) {
    itemsSegment = cleaned.split('banao').slice(1).join(' ');
  }

  // Remove GST phrase from items segment so it doesn't turn into a line item
  itemsSegment = itemsSegment.replace(/(?:aur\s+)?\d+(?:\.\d+)?\s*%\s*gst/gi, '');

  // Split by comma, "aur", or "and"
  const rawChunks = itemsSegment
    .split(/,|\baur\b|\band\b/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items = [];
  rawChunks.forEach((chunk, idx) => {
    const numMatch = chunk.match(/(\d[\d,]*(?:\.\d+)?)/);
    if (numMatch) {
      const amount = parseFloat(numMatch[1].replace(/,/g, ''));
      let desc = chunk
        .replace(numMatch[0], '')
        .replace(/rupees|rs\.?|inr|ka|ki|ke/gi, '')
        .trim();

      if (!desc) desc = `Service Item ${idx + 1}`;
      desc = desc.charAt(0).toUpperCase() + desc.slice(1);

      items.push({
        id: Date.now() + idx,
        description: desc,
        amount: amount,
        lowConfidence: amount <= 0
      });
    } else if (chunk.length > 2) {
      items.push({
        id: Date.now() + idx,
        description: chunk.charAt(0).toUpperCase() + chunk.slice(1),
        amount: 0,
        lowConfidence: true
      });
    }
  });

  if (items.length === 0) {
    items.push({
      id: Date.now(),
      description: serviceTitle,
      amount: 0,
      lowConfidence: true
    });
  }

  return {
    clientName,
    serviceTitle,
    items,
    gstRate
  };
}

export default function App() {
  const [businessName, setBusinessName] = useState('Aarav Tours & Services');
  const [lang, setLang] = useState('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [transcript, setTranscript] = useState(SAMPLE_COMMANDS[0].text);
  const [statusBanner, setStatusBanner] = useState('Ready — Tap mic to speak in Hinglish or test a sample below');
  const [copied, setCopied] = useState(false);

  const [clientName, setClientName] = useState('Rahul Sharma');
  const [serviceTitle, setServiceTitle] = useState('3-Day Manali Trip');
  const [items, setItems] = useState([
    { id: 1, description: 'Hotel', amount: 8000, lowConfidence: false },
    { id: 2, description: 'Cab', amount: 4500, lowConfidence: false }
  ]);
  const [gstRate, setGstRate] = useState(5);

  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = lang;

    recognition.onstart = () => {
      setIsListening(true);
      setStatusBanner('Listening... Speak naturally in Hinglish (e.g. "Hotel 8,000, cab saade chaar hazaar, 5% GST")');
    };

    recognition.onresult = (event) => {
      let current = '';
      for (let i = 0; i < event.results.length; i++) {
        current += event.results[i][0].transcript;
      }
      setTranscript(current);
      if (event.results[0].isFinal) {
        applyParsedQuote(current);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setStatusBanner('Mic permission blocked — allow microphone in browser or click a sample command below.');
      } else {
        setStatusBanner('Could not catch audio clearly — try speaking again or edit the text box directly.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, [lang]);

  const applyParsedQuote = (text) => {
    const parsed = parseHinglishQuote(text);
    setClientName(parsed.clientName);
    setServiceTitle(parsed.serviceTitle);
    setItems(parsed.items);
    setGstRate(parsed.gstRate);

    const hasUnclear = parsed.items.some((i) => i.lowConfidence);
    if (hasUnclear) {
      setStatusBanner('Quote generated! Highlighted items need a quick price check before sending.');
    } else {
      const sub = parsed.items.reduce((acc, i) => acc + i.amount, 0);
      const tot = sub + (sub * parsed.gstRate) / 100;
      setStatusBanner(`Quote ready for ${parsed.clientName} — Total ₹${formatINR(tot)}`);
    }
  };

  const toggleListening = () => {
    if (!speechSupported || !recognitionRef.current) {
      setStatusBanner('Browser speech API unavailable here — type/dictate via Wispr Flow or click a sample!');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setTranscript('');
      recognitionRef.current.lang = lang;
      recognitionRef.current.start();
    }
  };

  const handleSampleClick = (sampleText) => {
    setTranscript(sampleText);
    applyParsedQuote(sampleText);
  };

  const updateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'amount') {
          const num = parseFloat(value) || 0;
          return { ...item, amount: num, lowConfidence: num <= 0 };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now(), description: 'Additional Service', amount: 1000, lowConfidence: false }
    ]);
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const gstAmount = (subtotal * (Number(gstRate) || 0)) / 100;
  const grandTotal = subtotal + gstAmount;

  const buildWhatsAppMessage = () => {
    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const lines = [
      `*QUOTATION — ${businessName.toUpperCase()}*`,
      `Date: ${dateStr}`,
      `Client: *${clientName}*`,
      `Service: ${serviceTitle}`,
      `--------------------------------`,
      ...items.map((item, i) => `${i + 1}. ${item.description}: ₹${formatINR(item.amount)}`),
      `--------------------------------`,
      `Subtotal: ₹${formatINR(subtotal)}`,
      ...(gstRate > 0 ? [`GST (${gstRate}%): ₹${formatINR(gstAmount)}`] : []),
      `*Grand Total: ₹${formatINR(grandTotal)}*`,
      ``,
      `_Valid for 7 days. Reply YES to confirm booking._`
    ];

    return lines.join('\n');
  };

  const handleWhatsAppShare = () => {
    const encoded = encodeURIComponent(buildWhatsAppMessage());
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyText = async () => {
    await navigator.clipboard.writeText(buildWhatsAppMessage());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      {/* Top Navbar */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-sm">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg tracking-tight text-slate-900">BoliQuote</h1>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Voice-First India
                </span>
              </div>
              <p className="text-xs text-slate-500">Speak in Hinglish → Send WhatsApp Quote in 10s</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="text-xs font-medium bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label="Speech recognition language"
            >
              <option value="en-IN">Hinglish / English (IN)</option>
              <option value="hi-IN">Hindi (hi-IN)</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Voice Capture & Transcript */}
        <section className="no-print lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-col items-center text-center py-2">
              <button
                onClick={toggleListening}
                className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lg transition-all duration-200 ${
                  isListening
                    ? 'bg-rose-600 scale-105 ring-8 ring-rose-100 animate-pulse'
                    : 'bg-emerald-600 hover:bg-emerald-700 hover:scale-105 ring-8 ring-emerald-50'
                }`}
              >
                {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
              </button>

              <p className="mt-3 font-semibold text-sm text-slate-900">
                {isListening ? 'Tap to Stop Listening' : 'Tap to Speak Quote'}
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Say client name, service items, Indian amounts (e.g. “pachis sau”, “8,000”), and GST.
              </p>
            </div>

            {/* Live Status Feedback */}
            <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 leading-relaxed">{statusBanner}</p>
            </div>

            {/* Editable Transcript Box (Also works directly with Wispr Flow dictation!) */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Spoken Transcript (or dictate with Wispr Flow)
                </label>
                <button
                  onClick={() => applyParsedQuote(transcript)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  <RefreshCw className="w-3 h-3" /> Update Quote
                </button>
              </div>
              <textarea
                rows={3}
                value={transcript}
                onChange={(e) => {
                  setTranscript(e.target.value);
                  applyParsedQuote(e.target.value);
                }}
                placeholder='e.g. "Rahul ke liye Manali trip ka quote banao: hotel 8,000, cab saade chaar hazaar, aur 5% GST"'
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Quick Sample Voice Commands */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                1-Tap Hinglish Test Commands
              </p>
              <div className="space-y-2">
                {SAMPLE_COMMANDS.map((sample, index) => (
                  <button
                    key={index}
                    onClick={() => handleSampleClick(sample.text)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition text-xs group"
                  >
                    <div className="font-semibold text-slate-800 group-hover:text-emerald-800">
                      {sample.label}
                    </div>
                    <div className="text-slate-500 line-clamp-1 mt-0.5">“{sample.text}”</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Live Editable Estimate Card & Share Actions */}
        <section className="lg:col-span-7 space-y-4">
          <div className="print-only-card bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Quote Header */}
            <div className="bg-slate-900 text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="bg-transparent font-bold text-lg text-white border-b border-transparent hover:border-slate-600 focus:border-emerald-400 focus:outline-none"
                  aria-label="Your business name"
                />
              </div>
              <div className="text-xs text-slate-300 sm:text-right">
                <div className="uppercase tracking-wider font-semibold text-emerald-400">Estimate / Quote</div>
                <div>
                  {new Date().toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </div>
              </div>
            </div>

            {/* Client & Service Metadata */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <User className="w-3 h-3" /> Prepared For
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="mt-1 w-full font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Project / Package
                </label>
                <input
                  type="text"
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                  className="mt-1 w-full font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Line Items Table */}
            <div className="p-6">
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border ${
                      item.lowConfidence
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                      className="flex-1 text-sm font-medium text-slate-800 bg-transparent px-2 py-1 focus:outline-none"
                      placeholder="Service item"
                    />
                    <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-500" />
                      <input
                        type="number"
                        value={item.amount}
                        onChange={(e) => updateItem(item.id, 'amount', e.target.value)}
                        className="w-24 text-right text-sm font-semibold text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="no-print p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={addItem}
                className="no-print mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line Item
              </button>

              {/* Totals Summary */}
              <div className="mt-6 pt-4 border-t border-slate-200 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium">₹{formatINR(subtotal)}</span>
                </div>

                <div className="flex items-center justify-between text-slate-600">
                  <div className="flex items-center gap-2">
                    <span>GST (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      value={gstRate}
                      onChange={(e) => setGstRate(parseFloat(e.target.value) || 0)}
                      className="w-14 text-center text-xs font-semibold bg-slate-100 border border-slate-200 rounded px-1.5 py-1"
                    />
                  </div>
                  <span className="font-medium">₹{formatINR(gstAmount)}</span>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-base font-bold text-slate-900">Grand Total</span>
                  <span className="text-2xl font-extrabold text-emerald-700">
                    ₹{formatINR(grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Action Bar */}
          <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={handleWhatsAppShare}
              className="sm:col-span-2 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3.5 px-5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send Quote on WhatsApp
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleCopyText}
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold py-3.5 px-3 rounded-xl text-xs transition cursor-pointer"
                title="Copy WhatsApp formatted text"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>

              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold py-3.5 px-3 rounded-xl text-xs transition cursor-pointer"
                title="Save or print PDF"
              >
                <Printer className="w-4 h-4" />
                PDF
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}