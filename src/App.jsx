import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Printer,
  Plus,
  Trash2,
  Sparkles,
  Volume2,
  Building2,
  User,
  IndianRupee,
  RefreshCw,
  Copy,
  Check,
  Phone,
  Smartphone,
  FileText,
  History,
  Tag,
  QrCode,
  ShieldCheck,
  Wand2,
  Play,
  Layers,
  X
} from 'lucide-react';

const INDIAN_LANGUAGES = [
  { code: 'en-IN', label: 'Hinglish / English (IN)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)' }
];

const SAMPLE_COMMANDS = [
  {
    label: 'Travel Package (Qty + Hinglish + GST)',
    category: 'Travel',
    text: 'Rahul Sharma 9876543210 ke liye 3-day Manali trip ka quote banao: 2 deluxe rooms 4,000 each, cab saade chaar hazaar, discount 500, aur 5% GST'
  },
  {
    label: 'Bridal Mehndi & Makeup',
    category: 'Wedding / Beauty',
    text: 'Pooja Verma ke liye Bridal Mehndi package: full hand bridal design 5,500, 4 guest mehndi 600 each, travel 500'
  },
  {
    label: 'Website & AI Chatbot Setup',
    category: 'Tech / Agency',
    text: 'Sharma Dental Clinic ke liye Website Redesign: landing page 12k, domain aur hosting 2.5k, discount 1000, aur 18% GST'
  },
  {
    label: 'Corporate Event Catering',
    category: 'Events',
    text: 'Mehta Events ke liye Corporate Lunch: 50 plates 350 each, stage decor aath hazaar, aur 18% GST'
  }
];

function formatINR(num) {
  const clean = Number.isFinite(num) ? Math.round(num) : 0;
  return clean.toLocaleString('en-IN');
}

function normalizeIndicDigits(str) {
  const digitMap = {
    '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
    '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
    '૦': '0', '૧': '1', '૨': '2', '૩': '3', '૪': '4',
    '૫': '5', '૬': '6', '૭': '7', '૮': '8', '૯': '9'
  };
  return str.replace(/[०-९০-৯૦-૯]/g, (ch) => digitMap[ch] || ch);
}

function normalizeSpokenNumbers(raw) {
  let text = normalizeIndicDigits(raw).toLowerCase();

  const phraseMap = [
    [/saade\s+chaar\s+hazaar|sadhe\s+char\s+hazar|साढ़े\s+चार\s+हजार/g, '4500'],
    [/saade\s+teen\s+hazaar|sadhe\s+teen\s+hazar|साढ़े\s+तीन\s+हजार/g, '3500'],
    [/saade\s+do\s+hazaar|sadhe\s+do\s+hazar|साढ़े\s+दो\s+हजार/g, '2500'],
    [/saade\s+paanch\s+hazaar|sadhe\s+panch\s+hazar|साढ़े\s+पांच\s+हजार/g, '5500'],
    [/dhai\s+hazaar|dhai\s+hazar|ढाई\s+हजार/g, '2500'],
    [/dedh\s+hazaar|dedh\s+hazar|डेढ़\s+हजार/g, '1500'],
    [/pachis\s+sau|pachchis\s+sau|पच्चीस\s+सौ/g, '2500'],
    [/pandrah\s+sau|pandra\s+sau|पंद्रह\s+सौ/g, '1500'],
    [/gyarah\s+sau|gyara\s+sau|ग्यारह\s+सौ/g, '1100'],
    [/ikkyavan\s+sau|ikyavan\s+sau|इक्यावन\s+सौ/g, '5100'],
    [/panch\s+sau|paanch\s+sau|पांच\s+सौ/g, '500'],
    [/aath\s+hazaar|ath\s+hazar|आठ\s+हजार/g, '8000'],
    [/das\s+hazaar|dus\s+hazar|दस\s+हजार/g, '10000'],
    [/paanch\s+hazaar|panch\s+hazar|पांच\s+हजार/g, '5000'],
    [/chaar\s+hazaar|char\s+hazar|चार\s+हजार/g, '4000'],
    [/teen\s+hazaar|teen\s+hazar|तीन\s+हजार/g, '3000'],
    [/do\s+hazaar|do\s+hazar|दो\s+हजार/g, '2000'],
    [/ek\s+hazaar|ek\s+hazar|एक\s+हजार/g, '1000']
  ];

  for (const [pattern, replacement] of phraseMap) {
    text = text.replace(pattern, replacement);
  }

  text = text.replace(/(\d+(?:\.\d+)?)\s*k\b/g, (_, n) =>
    String(Math.round(parseFloat(n) * 1000))
  );

  text = text.replace(/(\d+(?:\.\d+)?)\s*(?:lakh|लाख)\b/g, (_, n) =>
    String(Math.round(parseFloat(n) * 100000))
  );

  return text;
}

function parseHinglishQuote(transcript) {
  const normalizedRaw = normalizeIndicDigits(transcript);
  const cleaned = normalizeSpokenNumbers(normalizedRaw);

  let clientPhone = '';
  const phoneMatch = normalizedRaw.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/);
  if (phoneMatch) {
    clientPhone = phoneMatch[1];
  }

  const withoutPhoneOriginal = normalizedRaw
    .replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '')
    .replace(/\s{2,}/g, ' ');
  const withoutPhoneCleaned = cleaned
    .replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '')
    .replace(/\s{2,}/g, ' ');

  let clientName = 'Valued Customer';
  const hindiClientMatch = withoutPhoneOriginal.match(
    /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})\s+ke\s+liye/i
  );
  const engClientMatch = withoutPhoneOriginal.match(
    /for\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})/i
  );
  if (hindiClientMatch) {
    clientName = hindiClientMatch[1].trim();
  } else if (engClientMatch) {
    clientName = engClientMatch[1].trim();
  }

  let serviceTitle = 'Service Estimate';
  const serviceMatch = withoutPhoneOriginal.match(
    /ke\s+liye\s+(.+?)(?:\s+ka\s+quote|\s+quote|:)/i
  );
  if (serviceMatch && serviceMatch[1]) {
    serviceTitle = serviceMatch[1].trim().replace(/^./, (c) => c.toUpperCase());
  }

  let gstRate = 0;
  const gstMatch =
    withoutPhoneCleaned.match(/(\d+(?:\.\d+)?)\s*%\s*gst/i) ||
    withoutPhoneCleaned.match(/gst\s*(\d+(?:\.\d+)?)\s*%/i);
  if (gstMatch) {
    gstRate = parseFloat(gstMatch[1]);
  }

  let discount = 0;
  const discountMatch = withoutPhoneCleaned.match(/discount\s*(?:of\s*)?(\d[\d,]*)/i);
  if (discountMatch) {
    discount = parseFloat(discountMatch[1].replace(/,/g, '')) || 0;
  }

  let itemsSegment = withoutPhoneCleaned;
  if (withoutPhoneCleaned.includes(':')) {
    itemsSegment = withoutPhoneCleaned.split(':').slice(1).join(':');
  } else if (withoutPhoneCleaned.includes('banao')) {
    itemsSegment = withoutPhoneCleaned.split('banao').slice(1).join(' ');
  }

  itemsSegment = itemsSegment
    .replace(/(?:aur\s+)?\d+(?:\.\d+)?\s*%\s*gst/gi, '')
    .replace(/(?:aur\s+)?discount\s*(?:of\s*)?\d[\d,]*/gi, '');

  const rawChunks = itemsSegment
    .split(/,|\baur\b|\band\b/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const items = [];
  rawChunks.forEach((chunk, idx) => {
    const cleanChunk = chunk.replace(/^(?:add|also|plus)\s+/i, '').trim();

    const qtyRateMatch = cleanChunk.match(
      /^(\d+)\s+([a-zA-Z\s-]+?)\s+(?:at\s+|@\s*)?(\d[\d,]*(?:\.\d+)?)(?:\s*(?:each|per\s+\w+|ka|ki))?$/i
    );

    if (qtyRateMatch) {
      const qty = parseInt(qtyRateMatch[1], 10) || 1;
      const descRaw = qtyRateMatch[2].trim();
      const rate = parseFloat(qtyRateMatch[3].replace(/,/g, '')) || 0;
      const desc = descRaw.charAt(0).toUpperCase() + descRaw.slice(1);

      items.push({
        id: Date.now() + idx,
        description: desc,
        qty,
        rate,
        lowConfidence: rate <= 0
      });
      return;
    }

    const numMatch = cleanChunk.match(/(\d[\d,]*(?:\.\d+)?)/);
    if (numMatch) {
      const rate = parseFloat(numMatch[1].replace(/,/g, ''));
      let desc = cleanChunk
        .replace(numMatch[0], '')
        .replace(/rupees|rs\.?|inr|each|ka|ki|ke/gi, '')
        .trim();

      if (!desc) desc = `Service Item ${idx + 1}`;
      desc = desc.charAt(0).toUpperCase() + desc.slice(1);

      items.push({
        id: Date.now() + idx,
        description: desc,
        qty: 1,
        rate,
        lowConfidence: rate <= 0
      });
    } else if (cleanChunk.length > 2) {
      items.push({
        id: Date.now() + idx,
        description: cleanChunk.charAt(0).toUpperCase() + cleanChunk.slice(1),
        qty: 1,
        rate: 0,
        lowConfidence: true
      });
    }
  });

  if (items.length === 0) {
    items.push({
      id: Date.now(),
      description: serviceTitle,
      qty: 1,
      rate: 0,
      lowConfidence: true
    });
  }

  return {
    clientName,
    clientPhone,
    serviceTitle,
    items,
    gstRate,
    discount
  };
}

export default function App() {
  const [businessName, setBusinessName] = useState(
    () => localStorage.getItem('bq_biz_name') || 'Aarav Tours & Services'
  );
  const [upiId, setUpiId] = useState(
    () => localStorage.getItem('bq_upi_id') || 'aaravservices@upi'
  );
  const [lang, setLang] = useState('en-IN');
  const [voiceMode, setVoiceMode] = useState('new');
  const [isListening, setIsListening] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [transcript, setTranscript] = useState(SAMPLE_COMMANDS[0].text);
  const [statusBanner, setStatusBanner] = useState(
    'Ready — Tap mic to speak in 6 Indian languages, dictate with Wispr Flow, or simulate'
  );
  const [copied, setCopied] = useState(false);
  const [previewTab, setPreviewTab] = useState('invoice');

  const [clientName, setClientName] = useState('Rahul Sharma');
  const [clientPhone, setClientPhone] = useState('9876543210');
  const [serviceTitle, setServiceTitle] = useState('3-Day Manali Trip');
  const [items, setItems] = useState([
    { id: 1, description: 'Deluxe Rooms', qty: 2, rate: 4000, lowConfidence: false },
    { id: 2, description: 'Cab', qty: 1, rate: 4500, lowConfidence: false }
  ]);
  const [discount, setDiscount] = useState(500);
  const [gstRate, setGstRate] = useState(5);
  const [advancePercent, setAdvancePercent] = useState(50);

  const [savedQuotes, setSavedQuotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('bq_history') || '[]');
    } catch {
      return [];
    }
  });

  const recognitionRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('bq_biz_name', businessName);
  }, [businessName]);

  useEffect(() => {
    localStorage.setItem('bq_upi_id', upiId);
  }, [upiId]);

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
      setStatusBanner(
        voiceMode === 'append'
          ? 'Voice Edit Mode — Say "Add drone shoot 3500" or "Discount 1000" or "18% GST"'
          : 'Listening... Speak naturally in Hinglish or your mother tongue'
      );
    };

    recognition.onresult = (event) => {
      let current = '';
      for (let i = 0; i < event.results.length; i++) {
        current += event.results[i][0].transcript;
      }
      setTranscript(current);
      if (event.results[0].isFinal) {
        applyParsedQuote(current, voiceMode);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setStatusBanner('Mic blocked — allow microphone in Chrome or dictate via Wispr Flow.');
      } else {
        setStatusBanner('Audio not caught — dictate directly in the box with Wispr Flow or click Simulate.');
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, [lang, voiceMode]);

  const applyParsedQuote = (text, mode = 'new') => {
    const parsed = parseHinglishQuote(text);

    if (mode === 'append') {
      if (parsed.gstRate > 0) setGstRate(parsed.gstRate);
      if (parsed.discount > 0) setDiscount(parsed.discount);
      if (parsed.clientPhone) setClientPhone(parsed.clientPhone);

      const validNewItems = parsed.items.filter((i) => i.rate > 0);
      if (validNewItems.length > 0) {
        setItems((prev) => [...prev, ...validNewItems]);
        setStatusBanner(`Voice Edit Applied: Added ${validNewItems.length} item(s) to ${clientName}'s quote!`);
      } else {
        setStatusBanner('Voice Edit Applied: Updated tax/discount parameters.');
      }
      return;
    }

    setClientName(parsed.clientName);
    if (parsed.clientPhone) setClientPhone(parsed.clientPhone);
    setServiceTitle(parsed.serviceTitle);
    setItems(parsed.items);
    setGstRate(parsed.gstRate);
    setDiscount(parsed.discount);

    const hasUnclear = parsed.items.some((i) => i.lowConfidence);
    if (hasUnclear) {
      setStatusBanner('Parsed! Highlighted amber items need a quick price check before sending.');
    } else {
      const sub = parsed.items.reduce((acc, i) => acc + i.qty * i.rate, 0);
      const afterDisc = Math.max(0, sub - parsed.discount);
      const tot = afterDisc + (afterDisc * parsed.gstRate) / 100;
      setStatusBanner(
        `NLU Extracted: ${parsed.items.length} items for ${parsed.clientName} • Total ₹${formatINR(tot)}`
      );
    }
  };

  const toggleListening = () => {
    if (!speechSupported || !recognitionRef.current) {
      setStatusBanner('Click inside the Transcript box and dictate with Wispr Flow, or click a scenario below!');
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

  const handleSampleClick = (sampleText, simulate = false) => {
    setVoiceMode('new');
    if (!simulate) {
      setTranscript(sampleText);
      applyParsedQuote(sampleText, 'new');
      return;
    }

    setIsSimulating(true);
    setStatusBanner('Simulating real-time Hinglish speech stream...');
    const words = sampleText.split(' ');
    let idx = 0;
    setTranscript('');
    const interval = setInterval(() => {
      idx += 1;
      const partial = words.slice(0, idx).join(' ');
      setTranscript(partial);
      if (idx >= words.length) {
        clearInterval(interval);
        setIsSimulating(false);
        applyParsedQuote(sampleText, 'new');
      }
    }, 65);
  };

  const updateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'rate') {
          const num = parseFloat(value) || 0;
          return { ...item, rate: num, lowConfidence: num <= 0 };
        }
        if (field === 'qty') {
          const num = Math.max(1, parseInt(value, 10) || 1);
          return { ...item, qty: num };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now(), description: 'Additional Service', qty: 1, rate: 1000, lowConfidence: false }
    ]);
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.qty) || 1) * (Number(item.rate) || 0),
    0
  );
  const taxableAmount = Math.max(0, subtotal - (Number(discount) || 0));
  const gstAmount = (taxableAmount * (Number(gstRate) || 0)) / 100;
  const grandTotal = taxableAmount + gstAmount;
  const advanceAmount = Math.round((grandTotal * advancePercent) / 100);
  const balanceAmount = Math.max(0, Math.round(grandTotal) - advanceAmount);

  const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    businessName
  )}&am=${advanceAmount || Math.round(grandTotal)}&cu=INR`;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(
    upiLink
  )}`;

  const buildWhatsAppMessage = () => {
    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const lines = [
      `*ESTIMATE / QUOTATION*`,
      `*${businessName.toUpperCase()}*`,
      `Date: ${dateStr}`,
      `To: *${clientName}*`,
      `Project: ${serviceTitle}`,
      `--------------------------------`,
      ...items.map((item, i) => {
        const lineTotal = item.qty * item.rate;
        return item.qty > 1
          ? `${i + 1}. ${item.description} (${item.qty} × ₹${formatINR(item.rate)}): ₹${formatINR(lineTotal)}`
          : `${i + 1}. ${item.description}: ₹${formatINR(lineTotal)}`;
      }),
      `--------------------------------`,
      `Subtotal: ₹${formatINR(subtotal)}`,
      ...(discount > 0 ? [`Discount: -₹${formatINR(discount)}`] : []),
      ...(gstRate > 0 ? [`GST (${gstRate}%): ₹${formatINR(gstAmount)}`] : []),
      `*Grand Total: ₹${formatINR(grandTotal)}*`,
      ...(advancePercent > 0
        ? [
            `Booking Advance (${advancePercent}%): *₹${formatINR(advanceAmount)}*`,
            `Balance on Completion: ₹${formatINR(balanceAmount)}`
          ]
        : []),
      ...(upiId ? [`\nPay Advance via UPI: ${upiId}`] : []),
      `\n_Valid for 7 days. Reply YES to confirm._`
    ];

    return lines.join('\n');
  };

  const saveToHistory = () => {
    const entry = {
      id: Date.now(),
      clientName,
      serviceTitle,
      grandTotal,
      date: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      snapshot: { clientName, clientPhone, serviceTitle, items, discount, gstRate, advancePercent }
    };
    const updated = [entry, ...savedQuotes.slice(0, 4)];
    setSavedQuotes(updated);
    localStorage.setItem('bq_history', JSON.stringify(updated));
  };

  const handleWhatsAppShare = () => {
    saveToHistory();
    const encoded = encodeURIComponent(buildWhatsAppMessage());
    const cleanPhone = clientPhone.replace(/\D/g, '');
    const waUrl =
      cleanPhone.length === 10
        ? `https://wa.me/91${cleanPhone}?text=${encoded}`
        : `https://wa.me/?text=${encoded}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyText = async () => {
    await navigator.clipboard.writeText(buildWhatsAppMessage());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isActiveWave = isListening || isSimulating;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-100 to-emerald-50/40 text-slate-900 pb-8">
      {/* Top Navbar */}
      <header className="no-print bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white border-b border-slate-800 sticky top-0 z-20 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center font-bold shadow-md">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base tracking-tight text-white">BoliQuote</h1>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  6 Indian Languages • Zero-Latency
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Lead-to-WhatsApp Quote & UPI Engine for 63M+ Indian MSMEs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-200 bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Wispr Flow Ready
            </span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label="Speech recognition language"
            >
              {INDIAN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Voice Studio & Smart Presets */}
        <section className="no-print lg:col-span-5 space-y-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm">
            {/* Voice Mode Switch */}
            <div className="flex items-center justify-center gap-2 mb-3">
              <button
                onClick={() => setVoiceMode('new')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  voiceMode === 'new'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                New Quote Mode
              </button>
              <button
                onClick={() => setVoiceMode('append')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                  voiceMode === 'append'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Layers className="w-3 h-3" />
                Voice Edit (+ Add / Discount)
              </button>
            </div>

            {/* Mic Button + Animated Waveform Equalizer */}
            <div className="flex flex-col items-center text-center">
              <div className="relative flex items-center justify-center">
                {isActiveWave && (
                  <span className="absolute w-24 h-24 rounded-full bg-rose-400/25 animate-ping" />
                )}
                <button
                  onClick={toggleListening}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-all duration-200 cursor-pointer ${
                    isActiveWave
                      ? 'bg-gradient-to-br from-rose-500 to-rose-700 scale-105 ring-4 ring-rose-200'
                      : 'bg-gradient-to-br from-emerald-500 to-teal-700 hover:scale-105 ring-8 ring-emerald-50'
                  }`}
                >
                  {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                </button>
              </div>

              {/* 5-Bar Live Audio Equalizer Graphic */}
              <div className="mt-2.5 flex items-end justify-center gap-1 h-4" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    style={{ animationDelay: `${bar * 120}ms` }}
                    className={`w-1 rounded-full transition-all duration-300 ${
                      isActiveWave
                        ? 'h-4 bg-rose-500 animate-bounce'
                        : 'h-1.5 bg-emerald-400/70'
                    }`}
                  />
                ))}
              </div>

              <p className="mt-1.5 font-bold text-sm text-slate-900">
                {isListening
                  ? 'Listening... Tap to Finish'
                  : voiceMode === 'append'
                  ? 'Tap to Speak Addition (e.g. "Add drone 3500")'
                  : 'Tap to Speak Full Quote in Hinglish'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
                Parses quantities, Hindi numbers (<em>“pachis sau”</em>), Indic digits (<em>२५००</em>), mobile numbers & GST.
              </p>
            </div>

            {/* Live NLU Status Pill */}
            <div className="mt-3 p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-[11px] font-medium text-emerald-950 leading-snug">{statusBanner}</p>
            </div>

            {/* Full 3-Row Transcript Box */}
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Wand2 className="w-3.5 h-3.5 text-emerald-600" />
                  Live Transcript (or dictate with Wispr Flow)
                </label>
                <div className="flex items-center gap-2.5">
                  {transcript && (
                    <button
                      onClick={() => setTranscript('')}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 hover:text-slate-600 cursor-pointer"
                      title="Clear transcript"
                    >
                      <X className="w-3 h-3" /> Clear
                    </button>
                  )}
                  <button
                    onClick={() => applyParsedQuote(transcript, voiceMode)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Apply
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={transcript}
                onChange={(e) => {
                  setTranscript(e.target.value);
                  applyParsedQuote(e.target.value, voiceMode);
                }}
                placeholder='Speak or dictate: "Rahul 9876543210 ke liye Manali trip: 2 rooms 4000 each, cab saade chaar hazaar, discount 500, 5% GST"'
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs leading-relaxed text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* 1-Tap Scenarios */}
            <div className="mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  1-Tap MSME Voice Scenarios
                </p>
                <button
                  onClick={() => handleSampleClick(SAMPLE_COMMANDS[0].text, true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md cursor-pointer transition"
                >
                  <Play className="w-3 h-3" /> Simulate Live Voice
                </button>
              </div>
              <div className="space-y-1.5">
                {SAMPLE_COMMANDS.map((sample, index) => (
                  <button
                    key={index}
                    onClick={() => handleSampleClick(sample.text, false)}
                    className="w-full text-left p-2 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition text-xs group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 group-hover:text-emerald-800">
                        {sample.label}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {sample.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">“{sample.text}”</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Saved Quotes */}
          {savedQuotes.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
                <History className="w-3.5 h-3.5 text-emerald-600" />
                Recent Quotes (1-Tap Reload)
              </div>
              <div className="space-y-1">
                {savedQuotes.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => {
                      setClientName(q.snapshot.clientName);
                      setClientPhone(q.snapshot.clientPhone || '');
                      setServiceTitle(q.snapshot.serviceTitle);
                      setItems(q.snapshot.items);
                      setDiscount(q.snapshot.discount || 0);
                      setGstRate(q.snapshot.gstRate || 0);
                      setAdvancePercent(q.snapshot.advancePercent ?? 50);
                    }}
                    className="w-full flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition cursor-pointer"
                  >
                    <div className="text-left">
                      <span className="font-semibold text-slate-800">{q.clientName}</span>
                      <span className="text-slate-400"> • {q.serviceTitle}</span>
                    </div>
                    <span className="font-bold text-emerald-700">₹{formatINR(q.grandTotal)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Dual-Mode Quote Studio */}
        <section className="lg:col-span-7 space-y-3">
          <div className="no-print flex items-center justify-between bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button
              onClick={() => setPreviewTab('invoice')}
              className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                previewTab === 'invoice'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Estimate & UPI QR Card
            </button>
            <button
              onClick={() => setPreviewTab('whatsapp')}
              className={`flex-1 flex items-center justify-center gap-2 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                previewTab === 'whatsapp'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Live WhatsApp Preview
            </button>
          </div>

          {previewTab === 'invoice' ? (
            <div className="print-only-card bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Branded Header */}
              <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="bg-transparent font-extrabold text-base text-white border-b border-transparent hover:border-slate-600 focus:border-emerald-400 focus:outline-none"
                      aria-label="Business Name"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300 pl-6">
                    <QrCode className="w-3 h-3 text-emerald-400" />
                    <span>UPI ID:</span>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="bg-transparent text-emerald-200 border-b border-transparent hover:border-slate-700 focus:border-emerald-400 focus:outline-none w-44"
                      placeholder="yourname@upi"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-300 sm:text-right">
                  <div className="uppercase tracking-wider font-bold text-emerald-400">
                    Official Estimate
                  </div>
                  <div>
                    {new Date().toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </div>
                </div>
              </div>

              {/* Client Details Grid */}
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <User className="w-3 h-3" /> Client Name
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="mt-0.5 w-full font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> WhatsApp No.
                  </label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="mt-0.5 w-full font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Project / Package
                  </label>
                  <input
                    type="text"
                    value={serviceTitle}
                    onChange={(e) => setServiceTitle(e.target.value)}
                    className="mt-0.5 w-full font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="p-4 sm:p-5">
                <div className="hidden sm:grid sm:grid-cols-12 gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
                  <div className="col-span-6">Item Description</div>
                  <div className="col-span-2 text-center">Qty</div>
                  <div className="col-span-3 text-right">Rate (₹)</div>
                  <div className="col-span-1"></div>
                </div>

                <div className="space-y-1.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={`grid grid-cols-12 items-center gap-2 p-1.5 rounded-xl border transition ${
                        item.lowConfidence
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        className="col-span-6 text-xs sm:text-sm font-medium text-slate-800 bg-transparent px-1.5 py-0.5 focus:outline-none"
                        placeholder="Item name"
                      />
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
                        className="col-span-2 text-center text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg py-1 focus:outline-none"
                      />
                      <div className="col-span-3 flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                        <IndianRupee className="w-3 h-3 text-slate-400 shrink-0" />
                        <input
                          type="number"
                          value={item.rate}
                          onChange={(e) => updateItem(item.id, 'rate', e.target.value)}
                          className="w-full text-right text-xs font-bold text-slate-900 bg-transparent focus:outline-none"
                        />
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="no-print col-span-1 flex justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  onClick={addItem}
                  className="no-print mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 px-2 py-1 rounded-lg hover:bg-emerald-50 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Line Item
                </button>

                {/* Totals + Scannable UPI QR Section */}
                <div className="mt-4 pt-3.5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  {/* Live Scannable UPI QR Code */}
                  <div className="sm:col-span-4 flex flex-col items-center justify-center p-2.5 rounded-xl bg-gradient-to-b from-slate-50 to-emerald-50/40 border border-slate-200 text-center">
                    <img
                      src={qrImageUrl}
                      alt="UPI Payment QR"
                      className="w-20 h-20 rounded-lg border border-slate-200 bg-white p-1 shadow-xs"
                    />
                    <span className="mt-1 text-[10px] font-bold text-slate-700">
                      Scan to Pay Advance
                    </span>
                    <span className="text-[11px] font-extrabold text-emerald-700">
                      ₹{formatINR(advanceAmount || grandTotal)}
                    </span>
                  </div>

                  {/* Financial Breakdown */}
                  <div className="sm:col-span-8 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-semibold">₹{formatINR(subtotal)}</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Tag className="w-3 h-3 text-slate-400" />
                        <span>Discount (₹)</span>
                        <input
                          type="number"
                          min="0"
                          value={discount}
                          onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                          className="w-16 text-right text-xs font-semibold bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5"
                        />
                      </div>
                      <span className="font-medium text-rose-600">-₹{formatINR(discount)}</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <span>GST (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="28"
                          value={gstRate}
                          onChange={(e) => setGstRate(parseFloat(e.target.value) || 0)}
                          className="w-12 text-center text-xs font-semibold bg-slate-100 border border-slate-200 rounded px-1 py-0.5"
                        />
                      </div>
                      <span className="font-medium">₹{formatINR(gstAmount)}</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <span>Advance (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={advancePercent}
                          onChange={(e) =>
                            setAdvancePercent(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))
                          }
                          className="w-12 text-center text-xs font-semibold bg-slate-100 border border-slate-200 rounded px-1 py-0.5"
                        />
                      </div>
                      <span className="font-semibold text-slate-800 whitespace-nowrap">
                        ₹{formatINR(advanceAmount)}{' '}
                        <span className="text-slate-400 font-normal">(Bal: ₹{formatINR(balanceAmount)})</span>
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="text-sm font-extrabold text-slate-900">Grand Total</span>
                        <p className="text-[10px] text-slate-400">UPI link embedded in WhatsApp</p>
                      </div>
                      <span className="text-xl font-black text-emerald-700">
                        ₹{formatINR(grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Live WhatsApp Phone Mockup Preview */
            <div className="bg-slate-900 p-3 rounded-3xl shadow-md border-4 border-slate-800 max-w-lg mx-auto">
              <div className="bg-[#efeae2] rounded-2xl overflow-hidden shadow-inner">
                <div className="bg-[#075e54] text-white px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-xs">
                      {clientName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-bold">{clientName}</div>
                      <div className="text-[11px] text-emerald-200">
                        {clientPhone ? `+91 ${clientPhone}` : 'WhatsApp Contact'} • online
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded-full">
                    Customer Phone View
                  </span>
                </div>

                <div className="p-4 flex justify-end">
                  <div className="bg-[#d9fdd3] text-slate-900 rounded-2xl rounded-tr-none p-3.5 max-w-sm shadow-sm border border-emerald-200/70">
                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">
                      {buildWhatsAppMessage()}
                    </pre>
                    <div className="mt-2 pt-2 border-t border-emerald-300/60 flex items-center justify-between text-[10px] text-slate-500">
                      <a href={upiLink} className="text-emerald-800 font-bold underline">
                        Pay ₹{formatINR(advanceAmount || grandTotal)} via UPI ↗
                      </a>
                      <span>
                        {new Date().toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}{' '}
                        ✓✓
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              onClick={handleWhatsAppShare}
              className="sm:col-span-2 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3 px-4 rounded-xl shadow-md text-sm transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {clientPhone.length === 10
                ? `Send to +91 ${clientPhone} on WhatsApp`
                : 'Send Quote on WhatsApp'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleCopyText}
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold py-3 px-3 rounded-xl text-xs transition cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>

              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold py-3 px-3 rounded-xl text-xs transition cursor-pointer"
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