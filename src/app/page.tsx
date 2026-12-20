"use client";

import { MAX_EXPOSE_FILE_BYTES, EXPOSE_FILE_SIZE_ERROR } from '@/lib/exposeFileLimits';
import { importBrowserExposeFile } from '@/lib/browserExposeFileImport';
import { editExposeReview, validateExposeReview, syncReviewedPremium } from '@/lib/exposeReview';
import { FEDERAL_STATE_NAMES } from '@/lib/exposeAcquisition';
import { ExposeFolderImport } from '@/components/immocalc/ExposeFolderImport';
import { extractOcrTextData } from "@/lib/exposeOcr";
import { parseNumber } from "@/lib/numbers";

import { useState, useEffect, useRef } from "react";
import {
  IconAlertTriangle,
  IconCheck,
  IconArrowsDown,
  IconChevronDown,
  IconCircleCheck,
  IconFileUpload,
  IconLink,
  IconListNumbers,
  IconLock,
  IconLockOpen,
  IconLogout,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import { PortfolioView, type PortfolioObject } from '@/components/immocalc/PortfolioView';
import { StandardResultPanel } from '@/components/immocalc/StandardResultPanel';
import { TargetsDialog, loadTargets, saveTargets } from '@/components/immocalc/TargetsDialog';
import {
  BrandMark,
  CalcField,
  ICON_STROKE,
  Interim,
  Messlatte,
  StatusBadge,
  StepCard,
  formatEuro,
  formatPercent,
} from '@/components/immocalc/ui';
import { nextCopyName } from '@/domain/immocalc/objectCopy';
import { assessTarget, overallStatus, type InvestmentTargets } from '@/domain/immocalc/targets';
import { ActivePropertyBar } from '@/components/immocalc/ActivePropertyBar';
import { CalculatorModeTabs, type CalculatorMode } from '@/components/immocalc/CalculatorModeTabs';
import { InvestmentReportButton } from '@/components/immocalc/InvestmentReportButton';
import { PremiumAccessPanel } from '@/components/immocalc/PremiumAccessPanel';
import { PremiumAnalysisPanel } from '@/components/immocalc/PremiumAnalysisPanel';
import { useAuth } from '@/context/AuthContext';
import { ThemeToggle } from '@/context/ThemeContext';
import {
  normalizePremiumLoans,
  type PremiumInvestmentInput,
  type PremiumPlanId,
} from '@/domain/immocalc/premium';
import { normalizePremiumTax } from '@/domain/immocalc/tax';
import {
  calculateCashFlowMarginTarget,
  calculateCashFlowTarget,
  calculateReverse,
  calculateStandard,
  LAND_TRANSFER_TAX_RATES_2026,
} from '@/lib/calculations';
import type {
  InvestmentReportData,
  InvestmentTone,
} from '@/lib/investmentReport';
import {
  extractExposeFacts,
  extractExposeTextData,
  type ExposeFacts,
  type ExposeImportResult,
} from '@/lib/exposeImport';
import { decodeBrowserExposeHandoff } from '@/lib/browserExposeHandoff';
import { supabase } from '@/lib/supabase';

// Interface for saved objects
interface SavedObject {
  id: string;
  db_id?: string;
  date: string;
  calc: CalcState;
  rev: ReverseState;
  mieten: string[];
  rentIncrease: number;
  premium: SavedPremiumState | null;
  exposeFacts: ExposeFacts | null;
}

interface SavedPremiumState {
  plan: PremiumPlanId;
  input: PremiumInvestmentInput;
}

type ExposeImportNotice = {
  tone: "success" | "error";
  text: string;
};

type PendingExposeImport = ExposeImportResult & {
  facts?: ExposeFacts;
};

// Helper für Zahlen-Parsing und Formatierung

const formatAcc = (val: number) => {
  if (isNaN(val) || !isFinite(val)) return "0,00";
  return val.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const normalizeExposeUrl = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
};

const COMFORT_CASH_FLOW_MARGIN_PERCENT = 10;
const REPORT_BREAK_EVEN_BUFFER_PERCENT = 10;

// Interface for standard calculation
interface CalcState {
  objektname: string;
  exposeUrl: string;
  anzahlEinheiten: string;
  kaufpreis: string;
  bundesland: string;
  notarProzent: string;
  hasMakler: boolean;
  maklerProzent: string;
  eigenkapital: string;
  zins: string;
  tilgung: string;
  mietePM: string;
  mietePA: string;
  potenzialMietsteigerung: string;
  potenzialLeerstandPm: string;
  potenzialStellplaetzePm: string;
  potenzialSolarPm: string;
  potenzialSonstigePm: string;
  wohnflaeche: string;
  baujahr: string;
  instandhaltungQm: string;
  verwaltungPm: string;
  ruecklagePm: string;
  hausgeldNichtUmlagefaehigPm: string;
  sonstigeEigentuemerKostenPm: string;
}

// Interface for reverse calculation
interface ReverseState {
  wohnflaeche: string;
  angebotspreis: string;
  bundesland: string;
  notarProzent: string;
  hasMakler: boolean;
  maklerProzent: string;
  eigenkapital: string;
  zins: string;
  tilgung: string;
  zielMietePA: string;
  zielMietePM: string;
  zielMietpreisQm: string;
  instandhaltungQm: string;
  verwaltungPm: string;
  ruecklagePm: string;
  hausgeldNichtUmlagefaehigPm: string;
  sonstigeEigentuemerKostenPm: string;
}

const initialCalcState: CalcState = {
  objektname: "Musterstraße 1",
  exposeUrl: "",
  anzahlEinheiten: "3",
  kaufpreis: "350.000,00",
  bundesland: "NRW",
  notarProzent: "2,00",
  hasMakler: true,
  maklerProzent: "3,57",
  eigenkapital: "",
  zins: "4,00",
  tilgung: "1,50",
  mietePM: "2.200,00",
  mietePA: "26.400,00",
  potenzialMietsteigerung: "15,00",
  potenzialLeerstandPm: "0,00",
  potenzialStellplaetzePm: "0,00",
  potenzialSolarPm: "0,00",
  potenzialSonstigePm: "0,00",
  wohnflaeche: "268,00",
  baujahr: "1980",
  instandhaltungQm: "1,00",
  verwaltungPm: "30,00",
  ruecklagePm: "50,00",
  hausgeldNichtUmlagefaehigPm: "",
  sonstigeEigentuemerKostenPm: ""
};

const initialRevState: ReverseState = {
  wohnflaeche: "268,00",
  angebotspreis: "350.000,00",
  bundesland: "NRW",
  notarProzent: "2,00",
  hasMakler: true,
  maklerProzent: "3,57",
  eigenkapital: "",
  zins: "4,00",
  tilgung: "1,50",
  zielMietePA: "32.160,00",
  zielMietePM: "2.680,00",
  zielMietpreisQm: "10,00",
  instandhaltungQm: "1,00",
  verwaltungPm: "30,00",
  ruecklagePm: "50,00",
  hausgeldNichtUmlagefaehigPm: "",
  sonstigeEigentuemerKostenPm: ""
};

const emptyCalcState: CalcState = {
  objektname: "",
  exposeUrl: "",
  anzahlEinheiten: "",
  kaufpreis: "",
  bundesland: "NRW",
  notarProzent: "",
  hasMakler: false,
  maklerProzent: "",
  eigenkapital: "",
  zins: "",
  tilgung: "",
  mietePM: "0,00",
  mietePA: "0,00",
  potenzialMietsteigerung: "15,00",
  potenzialLeerstandPm: "",
  potenzialStellplaetzePm: "",
  potenzialSolarPm: "",
  potenzialSonstigePm: "",
  wohnflaeche: "",
  baujahr: "",
  instandhaltungQm: "",
  verwaltungPm: "",
  ruecklagePm: "",
  hausgeldNichtUmlagefaehigPm: "",
  sonstigeEigentuemerKostenPm: ""
};

const emptyRevState: ReverseState = {
  wohnflaeche: "",
  angebotspreis: "",
  bundesland: "NRW",
  notarProzent: "",
  hasMakler: false,
  maklerProzent: "",
  eigenkapital: "",
  zins: "",
  tilgung: "",
  zielMietePA: "",
  zielMietePM: "",
  zielMietpreisQm: "",
  instandhaltungQm: "",
  verwaltungPm: "",
  ruecklagePm: "",
  hausgeldNichtUmlagefaehigPm: "",
  sonstigeEigentuemerKostenPm: ""
};

const SAVED_OBJECT_SCHEMA_VERSION = 8;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function areValuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;

  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left)
      && Array.isArray(right)
      && left.length === right.length
      && left.every((value, index) => areValuesEqual(value, right[index]));
  }

  if (!isRecord(left) || !isRecord(right)) return false;

  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key) => (
      Object.prototype.hasOwnProperty.call(right, key)
      && areValuesEqual(left[key], right[key])
    ));
}

function mergeState<T extends object>(defaults: T, value: unknown): T {
  if (!isRecord(value)) return defaults;

  return Object.fromEntries(
    Object.entries(defaults as Record<string, unknown>).map(([key, fallback]) => {
      const candidate = value[key];
      return [key, typeof candidate === typeof fallback ? candidate : fallback];
    }),
  ) as T;
}

const PREMIUM_NUMERIC_FIELDS = [
  "purchasePrice",
  "livingArea",
  "monthlyRent",
  "notaryPercent",
  "brokerPercent",
  "maintenancePerSqmMonthly",
  "managementMonthly",
  "reserveMonthly",
  "vacancyPercent",
  "renovationCosts",
  "otherInitialCosts",
  "costBufferPercent",
  "equityAmount",
  "interestPercent",
  "repaymentPercent",
  "fixedInterestYears",
  "followUpInterestPercent",
  "specialRepaymentAnnual",
  "rentGrowthPercent",
  "costGrowthPercent",
  "valueGrowthPercent",
  "exitCostPercent",
  "forecastYears",
] as const satisfies ReadonlyArray<keyof PremiumInvestmentInput>;

function parseSavedPremiumState(value: unknown): SavedPremiumState | null {
  if (!isRecord(value) || !isRecord(value.input)) return null;
  if (value.plan !== "investor" && value.plan !== "professional") return null;

  const rawInput = value.input;
  if (typeof rawInput.federalState !== "string" || typeof rawInput.hasBroker !== "boolean") {
    return null;
  }

  const numericValues: Record<string, number> = {};
  for (const field of PREMIUM_NUMERIC_FIELDS) {
    const candidate = rawInput[field];
    if (typeof candidate !== "number" || !Number.isFinite(candidate)) return null;
    numericValues[field] = candidate;
  }

  for (const field of ["nonRecoverableHoaMonthly", "otherOwnerCostsMonthly", "rentDefaultPercent", "interestOnlyYears"] as const) {
    const candidate = rawInput[field];
    numericValues[field] = typeof candidate === "number" && Number.isFinite(candidate) ? candidate : 0;
  }

  return {
    plan: value.plan,
    input: {
      ...numericValues,
      additionalLoans: normalizePremiumLoans(rawInput.additionalLoans),
      tax: normalizePremiumTax(rawInput.tax),
      federalState: rawInput.federalState,
      hasBroker: rawInput.hasBroker,
    } as unknown as PremiumInvestmentInput,
  };
}

function parseExposeFacts(value: unknown): ExposeFacts | null {
  if (!isRecord(value) || !Array.isArray(value.facts) || !Array.isArray(value.warnings)) return null;
  const facts = value.facts.flatMap((fact) => (
    isRecord(fact)
      && typeof fact.key === "string"
      && typeof fact.label === "string"
      && typeof fact.value === "string"
      ? [{ key: fact.key, label: fact.label, value: fact.value }]
      : []
  ));
  const warnings = value.warnings.filter((warning): warning is string => typeof warning === "string");
  if (!facts.length && !warnings.length) return null;
  return {
    sourceName: typeof value.sourceName === "string" ? value.sourceName : undefined,
    facts: facts.slice(0, 40),
    warnings: warnings.slice(0, 12),
  };
}

function parseSavedObjectRow(row: unknown): SavedObject | null {
  if (!isRecord(row) || typeof row.id !== "string" || !isRecord(row.calc_data)) return null;

  const payload = row.calc_data;
  const createdAt = typeof row.created_at === "string" ? new Date(row.created_at) : new Date();
  const parsedRentIncrease = typeof payload.rentIncrease === "number" && Number.isFinite(payload.rentIncrease)
    ? Math.min(Math.max(payload.rentIncrease, 0), 50)
    : 0;

  const parsedCalc = mergeState(initialCalcState, payload.calc);
  const parsedRev = mergeState(initialRevState, payload.rev);
  if (!isRecord(payload.rev) || typeof payload.rev.wohnflaeche !== "string") {
    parsedRev.wohnflaeche = parsedCalc.wohnflaeche;
  }
  if (!isRecord(payload.rev) || typeof payload.rev.angebotspreis !== "string") {
    parsedRev.angebotspreis = parsedCalc.kaufpreis;
  }
  if (!isRecord(payload.rev) || typeof payload.rev.zielMietePM !== "string") {
    parsedRev.zielMietePM = formatAcc(parseNumber(parsedRev.zielMietePA) / 12);
  }

  return {
    id: row.id,
    db_id: row.id,
    date: Number.isNaN(createdAt.getTime())
      ? new Date().toISOString().split("T")[0]
      : createdAt.toISOString().split("T")[0],
    calc: parsedCalc,
    rev: parsedRev,
    mieten: Array.isArray(payload.mieten)
      ? payload.mieten.filter((entry): entry is string => typeof entry === "string").slice(0, 10)
      : [""],
    rentIncrease: parsedRentIncrease,
    premium: parseSavedPremiumState(payload.premium),
    exposeFacts: parseExposeFacts(payload.exposeFacts),
  };
}

/** Eingaben eines gespeicherten Objekts für die Standardrechnung (Portfolio-Übersicht). */
function standardInputFromCalc(calc: CalcState) {
  return {
    federalState: calc.bundesland,
    notaryPercent: parseNumber(calc.notarProzent),
    brokerPercent: parseNumber(calc.maklerProzent),
    hasBroker: calc.hasMakler,
    purchasePrice: parseNumber(calc.kaufpreis) || 0,
    annualRent: parseNumber(calc.mietePA) || 0,
    equityAmount: parseNumber(calc.eigenkapital) || 0,
    livingArea: parseNumber(calc.wohnflaeche) || 0,
    maintenancePerSqmMonthly: parseNumber(calc.instandhaltungQm),
    managementMonthly: parseNumber(calc.verwaltungPm),
    reserveMonthly: parseNumber(calc.ruecklagePm),
    nonRecoverableHoaMonthly: parseNumber(calc.hausgeldNichtUmlagefaehigPm),
    otherOwnerCostsMonthly: parseNumber(calc.sonstigeEigentuemerKostenPm),
    interestPercent: parseNumber(calc.zins) || 0,
    repaymentPercent: parseNumber(calc.tilgung) || 0,
    scenarioRentIncreasePercent: 0,
  };
}

export default function Home() {
  // === STANDARD KALKULATION STATE ===
  const [calc, setCalc] = useState<CalcState>(initialCalcState);
  const [rev, setRev] = useState<ReverseState>(initialRevState);

  const { user, signOut } = useAuth();
  const [mieten, setMieten] = useState<string[]>([""]);
  const [savedObjects, setSavedObjects] = useState<SavedObject[]>([]);
  const [targets, setTargets] = useState<InvestmentTargets>(loadTargets);
  const [isTargetsOpen, setIsTargetsOpen] = useState(false);
  const [isMietenRechnerOpen, setIsMietenRechnerOpen] = useState(false);
  const [isNotarLocked, setIsNotarLocked] = useState(true);
  const [isExposeLinkDialogOpen, setIsExposeLinkDialogOpen] = useState(false);
  const [exposeLinkDraft, setExposeLinkDraft] = useState("");
  const [isExposeLinkImporting, setIsExposeLinkImporting] = useState(false);
  const [exposeImportNotice, setExposeImportNotice] = useState<ExposeImportNotice | null>(null);

  // OCR States
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<PendingExposeImport | null>(null);
  const isScanReviewOpen = Boolean(scanResult);
  const [exposeFacts, setExposeFacts] = useState<ExposeFacts | null>(null);
  const [isFlashActive, setIsFlashActive] = useState(false); // NEU: Flash-Effekt State
  const [isSaving, setIsSaving] = useState(false);
  const [syncedFields, setSyncedFields] = useState<Record<string, boolean>>({}); // NEU: Tracking synchronisierter Felder
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scanButtonRef = useRef<HTMLButtonElement>(null);
  const scanDialogRef = useRef<HTMLDivElement>(null);
  const exposeLinkButtonRef = useRef<HTMLButtonElement>(null);
  const exposeLinkInputRef = useRef<HTMLInputElement>(null);
  const exposeLinkDialogRef = useRef<HTMLFormElement>(null);
  const exposeImportNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // UX-Hilfen für Einheiten-Rechner
  const mietenRefs = useRef<(HTMLInputElement | null)[]>([]);
  const rechnerRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const mietenFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingFocusIndex, setPendingFocusIndex] = useState<number | null>(null);
  const [mietenFeedbackActive, setMietenFeedbackActive] = useState(false);
  const [mietenFeedbackSeen, setMietenFeedbackSeen] = useState(false);

  // Tab State
  const [activeTab, setActiveTab] = useState<CalculatorMode>('standard');
  const [selectedPremiumPlan, setSelectedPremiumPlan] = useState<PremiumPlanId>('investor');
  const [premiumNotice, setPremiumNotice] = useState<string | null>(null);
  const [isPremiumUnlocked, setIsPremiumUnlocked] = useState(false);
  const [premiumInput, setPremiumInput] = useState<PremiumInvestmentInput | null>(null);
  const [premiumDraftRevision, setPremiumDraftRevision] = useState(0);

  useEffect(() => {
    if (pendingFocusIndex !== null && mietenRefs.current[pendingFocusIndex]) {
      mietenRefs.current[pendingFocusIndex]?.focus();
      setPendingFocusIndex(null);
    }
  }, [pendingFocusIndex, mieten]);

  useEffect(() => {
    return () => {
      if (mietenFeedbackTimerRef.current) {
        clearTimeout(mietenFeedbackTimerRef.current);
      }
      if (exposeImportNoticeTimerRef.current) {
        clearTimeout(exposeImportNoticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const loadFromSupabase = async () => {
      try {
        const { data, error } = await supabase
          .from('immocalc_saved_objects')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        const loadedObjects = (data || [])
          .map(parseSavedObjectRow)
          .filter((entry): entry is SavedObject => entry !== null);
        setSavedObjects(loadedObjects);
      } catch (e) {
        console.error("Failed to load saved objects", e);
      }
    };
    loadFromSupabase();
  }, [user]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      // Rechner schließen
      if (isMietenRechnerOpen &&
        rechnerRef.current && !rechnerRef.current.contains(event.target as Node) &&
        toggleBtnRef.current && !toggleBtnRef.current.contains(event.target as Node)) {
        setIsMietenRechnerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMietenRechnerOpen]);

  useEffect(() => {
    if (!isScanReviewOpen) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : scanButtonRef.current;
    scanDialogRef.current?.focus();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setScanResult(null);
      if (event.key === "Tab") {
        const controls = scanDialogRef.current?.querySelectorAll<HTMLElement>('input, select, button:not([disabled]), a[href]');
        if (!controls?.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === scanDialogRef.current)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === scanDialogRef.current)) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
      previouslyFocused?.focus();
    };
  }, [isScanReviewOpen]);

  useEffect(() => {
    if (!isExposeLinkDialogOpen) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : exposeLinkButtonRef.current;
    exposeLinkDialogRef.current?.focus();
    exposeLinkInputRef.current?.focus();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsExposeLinkDialogOpen(false);
    };
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
      previouslyFocused?.focus();
    };
  }, [isExposeLinkDialogOpen]);


  // Helper zum Aktualisieren des States (Standard & Synchronisation nach unten)
  const updateCalc = (field: keyof CalcState, value: string | boolean) => {
    if (field === "wohnflaeche" && typeof value === "string") {
      setRev(prev => {
        const next = { ...prev, wohnflaeche: value };
        const area = parseNumber(value);
        if (area > 0) {
          const monthlyRent = parseNumber(next.zielMietpreisQm) * area;
          next.zielMietePM = formatAcc(monthlyRent);
          next.zielMietePA = formatAcc(monthlyRent * 12);
        }
        return next;
      });
    }

    if (field === "kaufpreis" && typeof value === "string") {
      setRev(prev => ({ ...prev, angebotspreis: value }));
    }

    if (field === "eigenkapital" && typeof value === "string") {
      setRev(prev => ({ ...prev, eigenkapital: value }));
    }

    setCalc(prev => {
      const next = { ...prev, [field]: value };

      // Bidirektionale Miete
      if (field === "mietePM" && typeof value === "string" && !isMietenRechnerOpen) {
        const pm = parseNumber(value);
        if (!isNaN(pm)) next.mietePA = formatAcc(pm * 12);
      } else if (field === "mietePA" && typeof value === "string" && !isMietenRechnerOpen) {
        const pa = parseNumber(value);
        if (!isNaN(pa)) next.mietePM = formatAcc(pa / 12);
      }

      return next;
    });
  };

  const updateFederalState = (value: string) => {
    setCalc(prev => ({ ...prev, bundesland: value }));
    setRev(prev => ({ ...prev, bundesland: value }));
    setSyncedFields(prev => ({ ...prev, bundesland: false }));
  };

  const updateCalcMieteFromRechner = (currentMieten: string[], isOpen: boolean) => {
    if (!isOpen) return; // Nur überschreiben, wenn Rechner offen ist
    let sum = 0;
    currentMieten.forEach(m => {
      const v = parseNumber(m);
      if (!isNaN(v)) sum += v;
    });

    // Setzen der neuen Miete im State, triggert updateCalc Logik durch direkten Setzer
    setCalc(prev => {
      const newPm = formatAcc(sum);
      const newPa = formatAcc(sum * 12);
      return { ...prev, mietePM: newPm, mietePA: newPa };
    });
  };

  const triggerMietenFeedback = (currentMieten: string[]) => {
    const hasInput = currentMieten.some(miete => miete.trim() !== "");
    if (!hasInput) {
      setMietenFeedbackSeen(false);
      setMietenFeedbackActive(false);
      return;
    }

    setMietenFeedbackSeen(true);
    setMietenFeedbackActive(true);

    if (mietenFeedbackTimerRef.current) {
      clearTimeout(mietenFeedbackTimerRef.current);
    }

    mietenFeedbackTimerRef.current = setTimeout(() => {
      setMietenFeedbackActive(false);
    }, 900);
  };

  const mietenSummeDisplay = String(Math.min(
    Math.round(mieten.reduce((sum, miete) => sum + parseNumber(miete), 0)),
    9999999
  ));

  const handleMieteChange = (index: number, value: string) => {
    const limitedValue = value.slice(0, 7);
    const newMieten = [...mieten];
    newMieten[index] = limitedValue;
    setMieten(newMieten);
    updateCalcMieteFromRechner(newMieten, isMietenRechnerOpen);
    triggerMietenFeedback(newMieten);
  };

  const addMiete = () => {
    if (mieten.length < 10) {
      setMieten([...mieten, ""]);
      setPendingFocusIndex(mieten.length);
    }
  };

  const removeMiete = (index: number) => {
    const newMieten = mieten.filter((_, i) => i !== index);
    setMieten(newMieten);
    updateCalcMieteFromRechner(newMieten, isMietenRechnerOpen);
    triggerMietenFeedback(newMieten);
  };

  const toggleMietenRechner = () => {
    const newState = !isMietenRechnerOpen;
    setIsMietenRechnerOpen(newState);
    if (newState) {
      setPendingFocusIndex(0);
    }
  };

  const handleBlurCalc = (field: keyof CalcState) => {
    const rawVal = calc[field];
    if (typeof rawVal === "string") {
      const val = parseNumber(rawVal);
      updateCalc(field, formatAcc(Math.max(val, 0)));
    }
  };

  const handleEnterKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  // === Exposé-Import: Bilder und Dokumente werden lokal ausgelesen. ===
  const scanImageFile = async (file: File) => {

    if (file.size > MAX_EXPOSE_FILE_BYTES) {
      alert(EXPOSE_FILE_SIZE_ERROR);
      return;
    }

    setIsScanning(true);
    let worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>> | null = null;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker('deu');
      const { data: { text } } = await worker.recognize(file);

      processOcrText(text);
    } catch (error) {
      console.error("OCR Error:", error);
      alert("Fehler bei der Texterkennung. Bitte versuche es mit einem klareren Bild.");
    } finally {
      if (worker) await worker.terminate();
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExposeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      await scanImageFile(file);
      return;
    }

    if (file.size > MAX_EXPOSE_FILE_BYTES) {
      alert(EXPOSE_FILE_SIZE_ERROR);
      return;
    }

    setIsScanning(true);
    try {
      const payload = await importBrowserExposeFile(file);
      setScanResult({ ...payload.data, facts: payload.facts });
    } catch (error) {
      console.error("Exposé-Dateiimport fehlgeschlagen:", error);
      const message = error instanceof Error ? error.message : "Die Datei konnte nicht ausgewertet werden.";
      showExposeImportNotice({ tone: "error", text: message });
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const processOcrText = (text: string) => {
    const results = extractOcrTextData(text);

    if (Object.keys(results).length > 0) {
      setScanResult({ ...results, facts: extractExposeFacts(text, "Bildscan") });
    } else {
      alert("Es konnten keine eindeutigen Daten erkannt werden. Bitte stelle sicher, dass Kaufpreis, Fläche oder Miete im Text sichtbar sind.");
    }
  };

  const applyScanResult = () => {
    if (!scanResult || validateExposeReview(scanResult)) return;
    const reviewed = Object.fromEntries(Object.entries(scanResult).map(([key, value]) => [key, typeof value === 'string' ? value.trim() || undefined : value])) as PendingExposeImport;
    if (reviewed.bundesland) {
      setCalc(prev => ({ ...prev, bundesland: reviewed.bundesland! }));
      setRev(prev => ({ ...prev, bundesland: reviewed.bundesland! }));
    }
    if (reviewed.maklerProzent !== undefined) {
      setCalc(prev => ({ ...prev, maklerProzent: reviewed.maklerProzent!, hasMakler: reviewed.hasMakler ?? prev.hasMakler }));
      setRev(prev => ({ ...prev, maklerProzent: reviewed.maklerProzent!, hasMakler: reviewed.hasMakler ?? prev.hasMakler }));
    }
    if (reviewed.address) updateCalc("objektname", reviewed.address);
    else if (reviewed.objektname && !calc.objektname.trim()) updateCalc("objektname", reviewed.objektname);
    if (reviewed.kaufpreis) updateCalc("kaufpreis", reviewed.kaufpreis);
    if (reviewed.wohnflaeche) updateCalc("wohnflaeche", reviewed.wohnflaeche);
    if (reviewed.mietePA) updateCalc("mietePA", reviewed.mietePA);
    else if (reviewed.mietePM) updateCalc("mietePM", reviewed.mietePM);
    if (reviewed.anzahlEinheiten) updateCalc("anzahlEinheiten", reviewed.anzahlEinheiten);
    if (reviewed.baujahr) updateCalc("baujahr", reviewed.baujahr);
    setPremiumInput(current => current ? syncReviewedPremium(current, reviewed) : null);
    setPremiumDraftRevision(current => current + 1);
    if (reviewed.facts) setExposeFacts(reviewed.facts);
    setScanResult(null);
  };

  const openExposeLinkDialog = () => {
    setExposeLinkDraft(calc.exposeUrl);
    setIsExposeLinkDialogOpen(true);
  };

  const showExposeImportNotice = (notice: ExposeImportNotice) => {
    if (exposeImportNoticeTimerRef.current) clearTimeout(exposeImportNoticeTimerRef.current);
    setExposeImportNotice(notice);
    exposeImportNoticeTimerRef.current = setTimeout(() => setExposeImportNotice(null), 6_000);
  };

  const applyImportedExpose = (
    data: ExposeImportResult,
    exposeUrl: string,
    facts?: ExposeFacts,
  ) => {
    setPremiumInput(current => current ? syncReviewedPremium(current, data) : null);
    setPremiumDraftRevision(current => current + 1);
    const importedArea = data.wohnflaeche ? parseNumber(data.wohnflaeche) : 0;
    const importedPrice = data.kaufpreis ? parseNumber(data.kaufpreis) : 0;
    const importedRent = data.mietePA ? parseNumber(data.mietePA) / 12 : data.mietePM ? parseNumber(data.mietePM) : 0;

    setCalc(prev => ({
      ...prev,
      bundesland: data.bundesland ?? prev.bundesland,
      maklerProzent: data.maklerProzent ?? prev.maklerProzent,
      hasMakler: data.hasMakler ?? prev.hasMakler,
      exposeUrl,
      objektname: data.address || (!prev.objektname.trim() && data.objektname ? data.objektname : prev.objektname),
      kaufpreis: importedPrice > 0 ? formatAcc(importedPrice) : prev.kaufpreis,
      wohnflaeche: importedArea > 0 ? formatAcc(importedArea) : prev.wohnflaeche,
      mietePM: importedRent > 0 ? formatAcc(importedRent) : prev.mietePM,
      mietePA: data.mietePA ?? (importedRent > 0 ? formatAcc(importedRent * 12) : prev.mietePA),
      anzahlEinheiten: data.anzahlEinheiten ?? prev.anzahlEinheiten,
      baujahr: data.baujahr ?? prev.baujahr,
    }));

    setRev(prev => {
      const next = { ...prev, bundesland: data.bundesland ?? prev.bundesland, maklerProzent: data.maklerProzent ?? prev.maklerProzent, hasMakler: data.hasMakler ?? prev.hasMakler };
      if (importedPrice > 0) next.angebotspreis = formatAcc(importedPrice);
      if (importedArea > 0) {
        next.wohnflaeche = formatAcc(importedArea);
        const targetRent = parseNumber(next.zielMietpreisQm) * importedArea;
        next.zielMietePM = formatAcc(targetRent);
        next.zielMietePA = formatAcc(targetRent * 12);
      }
      return next;
    });

    if (facts) setExposeFacts(facts);
  };

  useEffect(() => {
    const handoff = decodeBrowserExposeHandoff(window.location.hash);
    if (!handoff) return;

    // Die Nutzdaten stehen ausschließlich im Fragment und werden deshalb weder
    // an den Server noch als Referrer an das Exposé-Portal übertragen.
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    // Der Ablauf bleibt absichtlich bestehen, wenn React die Effect-Initialisierung
    // im Entwicklungsmodus einmal testweise beendet und neu startet.
    window.requestAnimationFrame(() => {
      const data = extractExposeTextData(handoff.bodyText, handoff.title);
      const hasCalculationData = Boolean(data.kaufpreis || data.wohnflaeche || data.mietePM);

      if (!hasCalculationData) {
        showExposeImportNotice({
          tone: "error",
          text: "Aus dem geöffneten Exposé konnten keine eindeutigen Rechendaten übernommen werden.",
        });
        return;
      }

      applyImportedExpose(
        data,
        handoff.sourceUrl,
        extractExposeFacts(handoff.bodyText, handoff.title),
      );
      const importedFields = [
        data.kaufpreis && "Kaufpreis",
        data.wohnflaeche && "Wohnfläche",
        data.mietePM && "Kaltmiete",
        data.baujahr && "Baujahr",
      ].filter(Boolean);
      showExposeImportNotice({
        tone: "success",
        text: `Aus ImmoScout24 übernommen: ${importedFields.join(", ") || "Exposé-Daten"}.`,
      });
      setIsFlashActive(true);
      window.setTimeout(() => setIsFlashActive(false), 800);
    });
  }, []);

  const applyExposeLink = async () => {
    const normalizedUrl = normalizeExposeUrl(exposeLinkDraft);
    if (normalizedUrl === null) {
      alert("Bitte füge einen gültigen http- oder https-Link ein.");
      return;
    }

    if (!normalizedUrl) {
      updateCalc("exposeUrl", "");
      setIsExposeLinkDialogOpen(false);
      return;
    }

    setIsExposeLinkImporting(true);
    setIsExposeLinkDialogOpen(false);
    updateCalc("exposeUrl", normalizedUrl);

    try {
      const response = await fetch("/api/expose-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalizedUrl }),
      });
      const payload = await response.json() as {
        data?: ExposeImportResult;
        facts?: ExposeFacts;
        sourceUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        throw new Error(payload.error ?? "Die Rechendaten konnten nicht aus dem Exposé gelesen werden.");
      }

      applyImportedExpose(payload.data, payload.sourceUrl ?? normalizedUrl, payload.facts);
      const importedFields = [
        payload.data.kaufpreis && "Kaufpreis",
        payload.data.wohnflaeche && "Wohnfläche",
        payload.data.mietePM && "Kaltmiete",
        payload.data.baujahr && "Baujahr",
      ].filter(Boolean);
      showExposeImportNotice({
        tone: "success",
        text: `Übernommen: ${importedFields.join(", ") || "Exposé-Daten"}. Die Berechnung wurde aktualisiert.`,
      });
      setIsFlashActive(true);
      window.setTimeout(() => setIsFlashActive(false), 800);
    } catch (error) {
      console.error("Exposé-Import fehlgeschlagen:", error);
      const message = error instanceof Error ? error.message : "Das Exposé konnte nicht importiert werden.";
      showExposeImportNotice({
        tone: "error",
        text: `${message} Der Link wurde gespeichert. Wenn die Seite den Abruf blockiert, nutze bitte den Foto-Scan.`,
      });
    } finally {
      setIsExposeLinkImporting(false);
    }
  };

  // Berechnungen Standard
  const kaufpreis = parseNumber(calc.kaufpreis) || 0;
  const wohnflaeche = parseNumber(calc.wohnflaeche) || 0;
  const mietePA = parseNumber(calc.mietePA) || 0;
  const eigenkapital = parseNumber(calc.eigenkapital) || 0;
  const zins = parseNumber(calc.zins) || 0;
  const tilgung = parseNumber(calc.tilgung) || 0;
  const [rentIncrease, setRentIncrease] = useState<number>(0);
  const activeSavedObject = savedObjects.find((object) => (
    object.calc.objektname.trim() === calc.objektname.trim()
    && parseNumber(object.calc.wohnflaeche) === parseNumber(calc.wohnflaeche)
    && parseNumber(object.calc.kaufpreis) === parseNumber(calc.kaufpreis)
  ));
  const ownerCosts = {
    nonRecoverableHoaMonthly: parseNumber(calc.hausgeldNichtUmlagefaehigPm),
    otherOwnerCostsMonthly: parseNumber(calc.sonstigeEigentuemerKostenPm),
  };
  const currentPremiumState = premiumInput
    ? {
        plan: selectedPremiumPlan,
        input: { ...premiumInput, ...ownerCosts, interestOnlyYears: premiumInput.interestOnlyYears ?? 0, additionalLoans: normalizePremiumLoans(premiumInput.additionalLoans) },
      }
    : null;
  const activePropertyIsSaved = Boolean(
    activeSavedObject
    && areValuesEqual(activeSavedObject.calc, calc)
    && areValuesEqual(activeSavedObject.rev, rev)
    && areValuesEqual(activeSavedObject.mieten, mieten)
    && activeSavedObject.rentIncrease === rentIncrease
    && areValuesEqual(activeSavedObject.exposeFacts, exposeFacts)
    && areValuesEqual(activeSavedObject.premium, currentPremiumState),
  );
  const grunderwerbsteuer: Record<string, number> = LAND_TRANSFER_TAX_RATES_2026;
  const standardCalculationInput = {
    federalState: calc.bundesland,
    notaryPercent: parseNumber(calc.notarProzent),
    brokerPercent: parseNumber(calc.maklerProzent),
    hasBroker: calc.hasMakler,
    purchasePrice: kaufpreis,
    annualRent: mietePA,
    equityAmount: eigenkapital,
    livingArea: wohnflaeche,
    maintenancePerSqmMonthly: parseNumber(calc.instandhaltungQm),
    managementMonthly: parseNumber(calc.verwaltungPm),
    reserveMonthly: parseNumber(calc.ruecklagePm),
    ...ownerCosts,
    interestPercent: zins,
    repaymentPercent: tilgung,
    scenarioRentIncreasePercent: 0,
  };
  const standardResult = calculateStandard(standardCalculationInput);
  const standardCase = standardResult.base;

  const potenzialMietsteigerung = Math.max(
    0,
    parseNumber(calc.potenzialMietsteigerung),
  );
  const potenzialLeerstandPm = Math.max(0, parseNumber(calc.potenzialLeerstandPm));
  const potenzialStellplaetzePm = Math.max(0, parseNumber(calc.potenzialStellplaetzePm));
  const potenzialSolarPm = Math.max(0, parseNumber(calc.potenzialSolarPm));
  const potenzialSonstigePm = Math.max(0, parseNumber(calc.potenzialSonstigePm));
  const potenzialBasisMietePm = standardCase.monthlyRent * (1 + potenzialMietsteigerung / 100);
  const potenzialZusatzErtraegePm =
    potenzialLeerstandPm +
    potenzialStellplaetzePm +
    potenzialSolarPm +
    potenzialSonstigePm;
  const potenzialMietePm = potenzialBasisMietePm + potenzialZusatzErtraegePm;
  const potenzialMietePa = potenzialMietePm * 12;
  const potenzialResult = calculateStandard({
    ...standardCalculationInput,
    annualRent: potenzialMietePa,
  });

  const gesamtNkProzent = standardResult.acquisitionCosts.totalPercent;
  const maklerEuro = standardResult.acquisitionCosts.brokerAmount;
  const nkEuro = standardResult.acquisitionCosts.totalAmount;
  const summeGesamt = standardResult.totalInvestment;
  const eingesetztesEigenkapital = standardResult.equityUsed;
  const darlehensbetrag = standardResult.financing.principal;
  const finanzierungsquote = standardResult.financingRatioPercent;
  const mietePmSzenario = standardCase.monthlyRent;
  const cashFlowPA = standardCase.cashFlowAnnual;
  const cashFlowPM = standardCase.cashFlowMonthly;
  const mietpreisQm = standardCase.monthlyRentPerSqm;
  const kaufpreisQm = standardResult.squareMeterValues.purchasePricePerSqm;
  const zinsEuroPA = standardResult.financing.interestAnnual;
  const tilgungPM = standardResult.financing.repaymentMonthly;
  const bruttoRendite = standardCase.grossRentalYieldPercent;
  const nettoRendite = standardCase.netRentalYieldPercent;
  const kaufpreisFaktor = standardCase.purchasePriceFactor;
  const roe = standardCase.returnOnEquityPercent;
  const hasEquity = eingesetztesEigenkapital > 0;
  const laufendeKostenPM = standardResult.operatingCosts.totalMonthly;
  const defaultPremiumInput: PremiumInvestmentInput = {
    purchasePrice: kaufpreis,
    livingArea: wohnflaeche,
    monthlyRent: parseNumber(calc.mietePA) / 12,
    federalState: calc.bundesland,
    notaryPercent: parseNumber(calc.notarProzent),
    brokerPercent: parseNumber(calc.maklerProzent),
    hasBroker: calc.hasMakler,
    maintenancePerSqmMonthly: parseNumber(calc.instandhaltungQm),
    managementMonthly: parseNumber(calc.verwaltungPm),
    reserveMonthly: parseNumber(calc.ruecklagePm),
    ...ownerCosts,
    vacancyPercent: 0,
    rentDefaultPercent: 0,
    renovationCosts: 0,
    otherInitialCosts: 0,
    costBufferPercent: 10,
    equityAmount: eigenkapital,
    interestPercent: zins,
    repaymentPercent: tilgung,
    fixedInterestYears: 10,
    interestOnlyYears: 0,
    followUpInterestPercent: 5.5,
    specialRepaymentAnnual: 0,
    rentGrowthPercent: 1.5,
    costGrowthPercent: 2,
    valueGrowthPercent: 1.5,
    exitCostPercent: 3,
    forecastYears: 10,
  };

  const kostenAnteil = standardCase.chart.operatingCosts.percentOfRent;
  const zinsAnteil = standardCase.chart.interest.percentOfRent;
  const tilgungAnteil = standardCase.chart.repayment.percentOfRent;
  const cashflowAnteil = standardCase.chart.positiveCashFlow.percentOfRent;
  const tilgungAusMietePA = standardCase.chart.repayment.annualAmount;
  const deckungslueckePA = standardCase.chart.coverageGapAnnual;


  const updateRev = (field: keyof ReverseState, value: string | boolean) => {
    // Wenn ein Feld manuell geändert wird, verliert es den Synchronisations-Status
    setSyncedFields(prev => ({ ...prev, [field]: false }));

    setRev(prev => {
      const next = { ...prev, [field]: value };

      // Fläche und Ziel-m²-Miete bestimmen gemeinsam die Ziel-Monats- und Jahresmiete.
      if ((field === "zielMietpreisQm" || field === "wohnflaeche") && typeof value === "string") {
        const qm = parseNumber(next.zielMietpreisQm);
        const fl = parseNumber(next.wohnflaeche);
        if (fl > 0) {
          const monthlyRent = qm * fl;
          next.zielMietePM = formatAcc(monthlyRent);
          next.zielMietePA = formatAcc(monthlyRent * 12);
        }
      }

      if (field === "zielMietePM" && typeof value === "string") {
        const monthlyRent = parseNumber(value);
        const fl = parseNumber(next.wohnflaeche);
        next.zielMietePA = formatAcc(monthlyRent * 12);
        if (fl > 0) next.zielMietpreisQm = formatAcc(monthlyRent / fl);
      }

      // Synchronisation: Wenn Ziel-Jahresmiete geändert wird, berechne Monats- und m²-Miete.
      if (field === "zielMietePA" && typeof value === "string") {
        const pa = parseNumber(value);
        const fl = parseNumber(next.wohnflaeche);
        next.zielMietePM = formatAcc(pa / 12);
        if (fl > 0) next.zielMietpreisQm = formatAcc(pa / fl / 12);
      }

      return next;
    });
  };

  const handleBlurRev = (field: keyof ReverseState) => {
    const rawVal = rev[field];
    if (typeof rawVal === "string") {
      const val = parseNumber(rawVal);
      updateRev(field, formatAcc(Math.max(val, 0)));
    }
  };

  const reverseResult = calculateReverse({
    federalState: rev.bundesland,
    notaryPercent: parseNumber(rev.notarProzent),
    brokerPercent: parseNumber(rev.maklerProzent),
    hasBroker: rev.hasMakler,
    targetAnnualRent: parseNumber(rev.zielMietePA),
    offeredPurchasePrice: parseNumber(calc.kaufpreis),
    equityAmount: parseNumber(rev.eigenkapital),
    livingArea: parseNumber(calc.wohnflaeche),
    maintenancePerSqmMonthly: parseNumber(rev.instandhaltungQm),
    managementMonthly: parseNumber(rev.verwaltungPm),
    reserveMonthly: parseNumber(rev.ruecklagePm),
    nonRecoverableHoaMonthly: parseNumber(rev.hausgeldNichtUmlagefaehigPm),
    otherOwnerCostsMonthly: parseNumber(rev.sonstigeEigentuemerKostenPm),
    interestPercent: parseNumber(rev.zins),
    repaymentPercent: parseNumber(rev.tilgung),
    scenarioRentIncreasePercent: rentIncrease,
  });
  const revGesamtNkProzent = reverseResult.base.acquisitionCosts.totalPercent;
  const revKaufpreis = reverseResult.base.maxPurchasePrice;
  const revMaxGesamtKaufpreis = reverseResult.base.totalInvestment;
  const revNkEuro = reverseResult.base.acquisitionCosts.totalAmount;
  const revMaklerEuro = reverseResult.base.acquisitionCosts.brokerAmount;
  const revKaufpreisNeu = reverseResult.scenario.maxPurchasePrice;
  const revBasisMietePA = reverseResult.base.annualRent;
  const revSzenarioMietePM = reverseResult.scenario.monthlyRent;
  const revSzenarioMietpreisQm = reverseResult.scenario.monthlyRentPerSqm;
  const revLaufendeKostenPA = reverseResult.operatingCosts.totalAnnual;
  const revAngebot = reverseResult.offerAnalysis;
  const revFinanzierungsquoteAngebot = kaufpreis > 0
    ? revAngebot.financedAmount / kaufpreis * 100
    : 0;
  const reportReverseInput = {
    federalState: calc.bundesland,
    notaryPercent: parseNumber(calc.notarProzent),
    brokerPercent: parseNumber(calc.maklerProzent),
    hasBroker: calc.hasMakler,
    targetAnnualRent: standardResult.base.annualRent,
    offeredPurchasePrice: kaufpreis,
    equityAmount: eigenkapital,
    livingArea: wohnflaeche,
    maintenancePerSqmMonthly: parseNumber(calc.instandhaltungQm),
    managementMonthly: parseNumber(calc.verwaltungPm),
    reserveMonthly: parseNumber(calc.ruecklagePm),
    ...ownerCosts,
    interestPercent: zins,
    repaymentPercent: tilgung,
    scenarioRentIncreasePercent: 0,
  };
  const reportBreakEven = calculateCashFlowTarget(reportReverseInput, 0);
  const reportComfort = calculateCashFlowMarginTarget(
    reportReverseInput,
    COMFORT_CASH_FLOW_MARGIN_PERCENT,
  );
  const reportCurrentRentValue = calculateReverse(reportReverseInput);
  const reportTargetRentPerSqm = 10;
  const reportTargetRentAnnual = wohnflaeche * reportTargetRentPerSqm * 12;
  const reportTargetRentReverse = calculateReverse({
    ...reportReverseInput,
    targetAnnualRent: reportTargetRentAnnual,
  });
  const reportTargetRentAtOffer = calculateStandard({
    ...standardCalculationInput,
    annualRent: reportTargetRentAnnual,
  });
  const reportTargetRentOfferGap =
    kaufpreis - reportTargetRentReverse.base.maxPurchasePrice;
  const reportBreakEvenBufferMonthlyRent =
    reportBreakEven.requiredMonthlyRentAtOffer *
    (1 + REPORT_BREAK_EVEN_BUFFER_PERCENT / 100);
  const reportBreakEvenBufferMonthlyRentGap =
    reportBreakEvenBufferMonthlyRent - standardResult.base.monthlyRent;
  const reportOfferValueGap = kaufpreis - reportCurrentRentValue.base.maxPurchasePrice;
  const reportOfferValueGapPercent = reportCurrentRentValue.base.maxPurchasePrice > 0
    ? reportOfferValueGap / reportCurrentRentValue.base.maxPurchasePrice * 100
    : 0;
  const dealTone: InvestmentTone = hasEquity
    ? roe > 12
      ? 'positive'
      : roe >= 5
        ? 'neutral'
        : 'negative'
    : cashFlowPM >= 500
      ? 'positive'
      : cashFlowPM >= 0
        ? 'neutral'
        : 'negative';
  const dealLabel = dealTone === 'positive'
    ? 'Positives Szenario'
    : dealTone === 'neutral'
      ? 'Neutrales Szenario'
      : 'Negatives Szenario';
  const comfortRentChange = standardResult.base.monthlyRent > 0
    ? reportBreakEvenBufferMonthlyRentGap / standardResult.base.monthlyRent * 100
    : 0;
  const plausibility: InvestmentReportData['plausibility'] = comfortRentChange <= 0
    ? {
        tone: 'positive',
        label: 'Sicherheitsziel bereits erreicht',
        explanation: `Die aktuelle Miete erreicht unter den eingegebenen Annahmen bereits die Break-even-Miete zuzüglich ${formatAcc(REPORT_BREAK_EVEN_BUFFER_PERCENT)} % Sicherheitspuffer. Markt- und Vertragsdaten sind dennoch separat zu prüfen.`,
      }
    : comfortRentChange <= 10
      ? {
          tone: 'positive',
          label: 'moderat, aber zu belegen',
          explanation: `Für die Break-even-Miete zuzüglich ${formatAcc(REPORT_BREAK_EVEN_BUFFER_PERCENT)} % Sicherheitspuffer wären rechnerisch ${formatAcc(comfortRentChange)} % mehr Kaltmiete erforderlich. Das kann marktseitig erreichbar sein, muss aber mit Mietspiegel, Verträgen und Mietrecht belegt werden.`,
        }
      : comfortRentChange <= 20
        ? {
            tone: 'neutral',
            label: 'deutlich prüfbedürftig',
            explanation: `Für die Break-even-Miete zuzüglich ${formatAcc(REPORT_BREAK_EVEN_BUFFER_PERCENT)} % Sicherheitspuffer wären rechnerisch ${formatAcc(comfortRentChange)} % mehr Kaltmiete erforderlich. Ohne belastbare Neuvermietungs- oder Mietspiegeldaten sollte dieser Aufschlag nicht als gesichert angesetzt werden.`,
          }
        : {
            tone: 'negative',
            label: 'anspruchsvoll',
            explanation: `Für die Break-even-Miete zuzüglich ${formatAcc(REPORT_BREAK_EVEN_BUFFER_PERCENT)} % Sicherheitspuffer wären rechnerisch ${formatAcc(comfortRentChange)} % mehr Kaltmiete erforderlich. Das ist eine hohe Abweichung vom Ist-Stand und erfordert eine zwingende Markt- und Mietrechtsprüfung.`,
          };
  const investmentReportData: InvestmentReportData = {
    generatedAt: new Date(),
    object: {
      name: calc.objektname.trim() || 'Unbenannte Immobilie',
      livingArea: wohnflaeche,
      unitCount: parseNumber(calc.anzahlEinheiten),
      yearBuilt: parseNumber(calc.baujahr),
      federalState: calc.bundesland,
    },
    status: {
      tone: dealTone,
      label: dealLabel,
      summary: dealTone === 'positive'
        ? `Das aktuelle Szenario liefert ${formatAcc(cashFlowPM)} EUR Cashflow pro Monat und erreicht damit einen komfortablen positiven Bereich.`
        : dealTone === 'neutral'
          ? `Das aktuelle Szenario ist rechnerisch tragfähig, bietet mit ${formatAcc(cashFlowPM)} EUR Cashflow pro Monat aber nur einen begrenzten Sicherheitspuffer.`
          : `Das aktuelle Szenario erzeugt ${formatAcc(cashFlowPM)} EUR Cashflow pro Monat. Kaufpreis, Miete und Finanzierung sollten vor einer Entscheidung angepasst werden.`,
    },
    acquisition: {
      purchasePrice: kaufpreis,
      totalInvestment: standardResult.totalInvestment,
      acquisitionCostPercent: standardResult.acquisitionCosts.totalPercent,
      landTransferTaxPercent: standardResult.acquisitionCosts.landTransferTaxPercent,
      landTransferTaxAmount: standardResult.acquisitionCosts.landTransferTaxAmount,
      notaryPercent: standardResult.acquisitionCosts.notaryPercent,
      notaryAmount: standardResult.acquisitionCosts.notaryAmount,
      brokerPercent: standardResult.acquisitionCosts.brokerPercent,
      brokerAmount: standardResult.acquisitionCosts.brokerAmount,
      equityAmount: standardResult.equityUsed,
      loanAmount: standardResult.financing.principal,
      financingRatioPercent: standardResult.financingRatioPercent,
    },
    rent: {
      monthly: standardResult.base.monthlyRent,
      annual: standardResult.base.annualRent,
      perSqm: standardResult.base.monthlyRentPerSqm,
      operatingCostsMonthly: standardResult.operatingCosts.totalMonthly,
      operatingCostsAnnual: standardResult.operatingCosts.totalAnnual,
      noiMonthly: standardResult.base.noiMonthly,
      noiAnnual: standardResult.base.noiAnnual,
    },
    financing: {
      interestPercent: standardResult.financing.interestPercent,
      repaymentPercent: standardResult.financing.repaymentPercent,
      annuityPercent: standardResult.financing.annuityPercent,
      interestMonthly: standardResult.financing.interestMonthly,
      repaymentMonthly: standardResult.financing.repaymentMonthly,
      debtServiceMonthly: standardResult.financing.annuityMonthly,
    },
    performance: {
      cashFlowMonthly: standardResult.base.cashFlowMonthly,
      cashFlowAnnual: standardResult.base.cashFlowAnnual,
      grossYieldPercent: standardResult.base.grossRentalYieldPercent,
      netYieldPercent: standardResult.base.netRentalYieldPercent,
      purchasePriceFactor: standardResult.base.purchasePriceFactor,
      returnOnEquityPercent: hasEquity
        ? standardResult.base.returnOnEquityPercent
        : null,
    },
    potential: {
      rentIncreasePercent: potenzialMietsteigerung,
      baseRentAfterIncreaseMonthly: potenzialBasisMietePm,
      vacancyReactivationMonthly: potenzialLeerstandPm,
      parkingMonthly: potenzialStellplaetzePm,
      solarMonthly: potenzialSolarPm,
      otherMonthly: potenzialSonstigePm,
      monthly: potenzialResult.base.monthlyRent,
      annual: potenzialResult.base.annualRent,
      perSqm: potenzialResult.base.monthlyRentPerSqm,
      cashFlowMonthly: potenzialResult.base.cashFlowMonthly,
      totalInvestmentPerSqm: potenzialResult.squareMeterValues.totalInvestmentPerSqm,
    },
    targetRent: {
      rentPerSqm: reportTargetRentPerSqm,
      monthly: reportTargetRentReverse.base.monthlyRent,
      annual: reportTargetRentReverse.base.annualRent,
      maxPurchasePrice: reportTargetRentReverse.base.maxPurchasePrice,
      totalInvestment: reportTargetRentReverse.base.totalInvestment,
      purchasePricePerSqm: reportTargetRentReverse.base.purchasePricePerSqm,
      totalInvestmentPerSqm: reportTargetRentReverse.base.totalInvestmentPerSqm,
      acquisitionCosts: reportTargetRentReverse.base.acquisitionCosts.totalAmount,
      loanAmount: reportTargetRentReverse.base.financedAmount,
      cashFlowAtOfferMonthly: reportTargetRentAtOffer.base.cashFlowMonthly,
      offerGap: reportTargetRentOfferGap,
    },
    reverse: {
      valueAtCurrentRent: reportCurrentRentValue.base.maxPurchasePrice,
      totalInvestmentAtCurrentRent: reportCurrentRentValue.base.totalInvestment,
      offerValueGap: reportOfferValueGap,
      offerValueGapPercent: reportOfferValueGapPercent,
      breakEvenBuffer: {
        bufferPercent: REPORT_BREAK_EVEN_BUFFER_PERCENT,
        requiredMonthlyRent: reportBreakEvenBufferMonthlyRent,
        requiredAnnualRent: reportBreakEvenBufferMonthlyRent * 12,
        requiredRentPerSqm: wohnflaeche > 0
          ? reportBreakEvenBufferMonthlyRent / wohnflaeche
          : 0,
        monthlyRentGapToCurrent: reportBreakEvenBufferMonthlyRentGap,
        rentChangePercentToCurrent: standardResult.base.monthlyRent > 0
          ? reportBreakEvenBufferMonthlyRentGap /
            standardResult.base.monthlyRent * 100
          : 0,
        cashFlowMonthly:
          reportBreakEvenBufferMonthlyRent -
          reportBreakEven.requiredMonthlyRentAtOffer,
      },
      breakEven: {
        requiredMonthlyRent: reportBreakEven.requiredMonthlyRentAtOffer,
        requiredAnnualRent: reportBreakEven.requiredAnnualRentAtOffer,
        requiredRentPerSqm: reportBreakEven.requiredMonthlyRentPerSqmAtOffer,
        monthlyRentGap: reportBreakEven.monthlyRentGapAtOffer,
        rentChangePercent: reportBreakEven.requiredRentChangePercentAtOffer,
      },
      comfort: {
        targetCashFlowPercent: reportComfort.targetCashFlowMarginPercent,
        targetCashFlowMonthlyAtOffer: reportComfort.targetCashFlowMonthlyAtOffer,
        targetCashFlowMonthlyAtCurrentRent:
          reportComfort.targetCashFlowMonthlyAtCurrentRent,
        requiredMonthlyRent: reportComfort.requiredMonthlyRentAtOffer,
        requiredAnnualRent: reportComfort.requiredAnnualRentAtOffer,
        requiredRentPerSqm: reportComfort.requiredMonthlyRentPerSqmAtOffer,
        monthlyRentGap: reportComfort.monthlyRentGapAtOffer,
        rentChangePercent: reportComfort.requiredRentChangePercentAtOffer,
        maxPurchasePriceAtCurrentRent: reportComfort.maxPurchasePriceAtCurrentRent,
        totalInvestmentAtCurrentRent: reportComfort.totalInvestmentAtCurrentRent,
      },
    },
    plausibility,
  };

  // Manuelle Synchronisation
  const syncFromCalcToRev = () => {
    const syncedArea = parseNumber(calc.wohnflaeche);
    const syncedTargetPrice = formatAcc(syncedArea > 0 ? parseNumber(calc.mietePA) / syncedArea / 12 : 0);
    setRev(prev => ({
      ...prev,
      bundesland: calc.bundesland,
      notarProzent: calc.notarProzent,
      hasMakler: calc.hasMakler,
      maklerProzent: calc.maklerProzent,
      eigenkapital: calc.eigenkapital,
      zins: calc.zins,
      tilgung: calc.tilgung,
      instandhaltungQm: calc.instandhaltungQm,
      verwaltungPm: calc.verwaltungPm,
      ruecklagePm: calc.ruecklagePm,
      hausgeldNichtUmlagefaehigPm: calc.hausgeldNichtUmlagefaehigPm,
      sonstigeEigentuemerKostenPm: calc.sonstigeEigentuemerKostenPm,
      wohnflaeche: calc.wohnflaeche,
      angebotspreis: calc.kaufpreis,
      zielMietePA: calc.mietePA,
      zielMietePM: calc.mietePM,
      zielMietpreisQm: syncedTargetPrice
    }));
    // Alle synchronisierten Felder markieren
    setSyncedFields({
      bundesland: true,
      notarProzent: true,
      hasMakler: true,
      maklerProzent: true,
      eigenkapital: true,
      zins: true,
      tilgung: true,
      instandhaltungQm: true,
      verwaltungPm: true,
      ruecklagePm: true,
      wohnflaeche: true,
      angebotspreis: true,
      zielMietePA: true,
      zielMietePM: true,
      zielMietpreisQm: true
    });

    // Trigger Flash Effekt
    setIsFlashActive(true);
    setTimeout(() => setIsFlashActive(false), 800);
  };

  const handlePremiumUnlock = () => {
    setPremiumInput((current) => current ?? defaultPremiumInput);
    setIsPremiumUnlocked(true);
    setPremiumNotice(null);
  };

  const handleSaveObject = async () => {
    if (isSaving) return;
    if (!user) {
      alert("Du musst eingeloggt sein, um Objekte speichern zu können.");
      return;
    }
    
    let trimmedName = calc.objektname.trim();
    if (!trimmedName) {
      // Automatically generate a name if empty instead of blocking the save
      const dateStr = new Date().toLocaleDateString('de-DE');
      trimmedName = `Unbenanntes Objekt (${dateStr})`;
      updateCalc("objektname", trimmedName);
    }

    // Prüfen, ob Objekt mit diesem Namen bereits existiert
    const existingIndex = savedObjects.findIndex(o => o.calc.objektname.trim() === trimmedName);
    let nameToSave = trimmedName;
    let existingDbId: string | undefined = undefined;

    if (existingIndex !== -1) {
      const wantOverwrite = window.confirm(`Ein Objekt mit dem Namen "${trimmedName}" existiert bereits.\n\nMöchtest du es überschreiben?\n(Klicke "Abbrechen", um eine Kopie unter neuem Namen zu speichern)`);
      if (wantOverwrite) {
        existingDbId = savedObjects[existingIndex].db_id;
      } else {
        const newName = window.prompt("Bitte gib einen neuen Namen für dieses Objekt ein:", trimmedName + " (Kopie)");
        if (!newName || !newName.trim()) return;
        nameToSave = newName.trim();
        updateCalc("objektname", nameToSave);
      }
    }

    setIsSaving(true);
    try {
      const persistedPremiumInput = premiumInput
        ? {
            ...premiumInput,
            additionalLoans: normalizePremiumLoans(premiumInput.additionalLoans),
            ...ownerCosts,
            purchasePrice: kaufpreis,
            livingArea: wohnflaeche,
            federalState: calc.bundesland,
            notaryPercent: parseNumber(calc.notarProzent),
            brokerPercent: parseNumber(calc.maklerProzent),
            hasBroker: calc.hasMakler,
          }
        : null;
      const payload = {
        user_id: user.id,
        calc_data: {
          schemaVersion: SAVED_OBJECT_SCHEMA_VERSION,
          calc: { ...calc, objektname: nameToSave },
          rev,
          mieten,
          rentIncrease,
          exposeFacts,
          premium: persistedPremiumInput
            ? {
                plan: selectedPremiumPlan,
                input: persistedPremiumInput,
              }
            : null,
        }
      };

      if (existingDbId) {
        const { error } = await supabase
          .from('immocalc_saved_objects')
          .update(payload)
          .eq('id', existingDbId)
          .eq('user_id', user.id);

        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase
          .from('immocalc_saved_objects')
          .insert(payload);

        if (error) {
          throw error;
        }
      }

      const { data, error } = await supabase
        .from('immocalc_saved_objects')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      setSavedObjects(
        (data || [])
          .map(parseSavedObjectRow)
          .filter((entry): entry is SavedObject => entry !== null),
      );

      showExposeImportNotice({ tone: "success", text: `„${nameToSave}“ ist gespeichert.` });
    } catch (e) {
      const details = isRecord(e)
        ? JSON.stringify({
            message: e.message,
            code: e.code,
            details: e.details,
            hint: e.hint,
          })
        : String(e);
      console.error(`Speichern fehlgeschlagen: ${details}`);
      alert("Das Objekt konnte nicht gespeichert werden. Bitte prüfe deine Verbindung und versuche es erneut.");
    } finally {
      setIsSaving(false);
    }
  };

  const changeMode = (mode: CalculatorMode) => {
    setActiveTab(mode);
    setPremiumNotice(null);
  };

  // „Objekt kopieren“: gleiche Werte unter neuem Namen, zum Speichern als eigene Variante.
  const handleDuplicateObject = (sourceName: string = calc.objektname) => {
    const copyName = nextCopyName(sourceName, savedObjects.map((object) => object.calc.objektname));
    setCalc((current) => ({ ...current, objektname: copyName }));
    showExposeImportNotice({ tone: "success", text: `Kopie „${copyName}“ angelegt. Werte ändern und speichern.` });
  };

  // Eigene Ziele als Ampel (Messlatte)
  const hasRent = mietePA > 0 && kaufpreis > 0;
  const targetAssessments = {
    grossYield: assessTarget("grossYield", hasRent ? bruttoRendite : null, targets.grossYield),
    netYield: assessTarget("netYield", hasRent ? nettoRendite : null, targets.netYield),
    cashOnCash: assessTarget("cashOnCash", hasRent && hasEquity ? roe : null, targets.cashOnCash),
    cashFlowMonthly: assessTarget("cashFlowMonthly", hasRent ? cashFlowPM : null, targets.cashFlowMonthly),
  };
  const overallTarget = overallStatus(Object.values(targetAssessments));

  const portfolioObjects: PortfolioObject[] = savedObjects.map((object) => {
    const result = calculateStandard(standardInputFromCalc(object.calc));
    return {
      id: object.id,
      name: object.calc.objektname || "Unbenanntes Objekt",
      date: object.date,
      purchasePrice: parseNumber(object.calc.kaufpreis) || 0,
      totalInvestment: result.totalInvestment,
      loan: result.financing.principal,
      annualRent: result.base.annualRent,
      cashFlowMonthly: result.base.cashFlowMonthly,
      netOperatingIncomeAnnual: result.base.noiMonthly * 12,
      grossYieldPercent: result.base.grossRentalYieldPercent,
    };
  });

  const handleLoadObject = (obj: SavedObject) => {
    setCalc(obj.calc);
    setRev({
      ...(obj.rev || rev),
      wohnflaeche: obj.calc.wohnflaeche,
      angebotspreis: obj.calc.kaufpreis,
    });
    setMieten(obj.mieten || [""]);
    setRentIncrease(obj.rentIncrease || 0);
    setExposeFacts(obj.exposeFacts);
    setPremiumInput(obj.premium?.input ?? null);
    setSelectedPremiumPlan(obj.premium?.plan ?? "investor");
    setIsPremiumUnlocked(obj.premium !== null);
    setPremiumNotice(null);
    setPremiumDraftRevision((current) => current + 1);
  };

  const handleClearData = () => {
    if (window.confirm("Möchtest du wirklich alle eingegebenen Werte löschen?")) {
      setCalc(emptyCalcState);
      setRev(emptyRevState);
      setSyncedFields({});
      setMieten([""]);
      setRentIncrease(0);
      setExposeFacts(null);
      setPremiumInput(null);
      setSelectedPremiumPlan("investor");
      setIsPremiumUnlocked(false);
      setPremiumNotice(null);
      setPremiumDraftRevision((current) => current + 1);
      setScanResult(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setIsFlashActive(true);
      setTimeout(() => setIsFlashActive(false), 800);
    }
  };

  const handleDeleteObject = async (id: string) => {
    const obj = savedObjects.find(o => o.id === id);
    if (obj?.db_id && user) {
      const shouldDelete = window.confirm(`Möchtest du „${obj.calc.objektname || "Unbenanntes Objekt"}“ wirklich löschen?`);
      if (!shouldDelete) return;

      const { error } = await supabase
        .from('immocalc_saved_objects')
        .delete()
        .eq('id', obj.db_id)
        .eq('user_id', user.id);

      if (error) {
        console.error("Löschen fehlgeschlagen:", error);
        alert("Das Objekt konnte nicht gelöscht werden. Bitte versuche es erneut.");
        return;
      }
    }
    setSavedObjects(savedObjects.filter(o => o.id !== id));
  };

  return (
    <div className="ic-app">
      <a className="ic-skip" href="#inhalt">Zum Inhalt springen</a>

      {/* Kopfzeile: Marke, Rechenmodus, Werkzeuge */}
      <header className="ic-header">
        <div className="ic-header__inner">
          <div className="ic-brand">
            <BrandMark />
            <div className="ic-brand__text">
              <h1>ImmoCalc</h1>
              <span>von ImmoCow</span>
            </div>
          </div>

          <CalculatorModeTabs activeMode={activeTab} onModeChange={changeMode} />

          <div className="ic-header__actions">
            <button
              ref={scanButtonRef}
              type="button"
              className="ic-btn ic-btn--ghost ic-btn--icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={isScanning}
              title="Exposé hochladen"
              aria-label={isScanning ? "Exposé wird ausgewertet" : "Exposé hochladen"}
            >
              {isScanning ? (
                <span className="spinner-small" aria-hidden="true" />
              ) : (
                <IconFileUpload size={18} stroke={ICON_STROKE} aria-hidden="true" />
              )}
            </button>
            <input type="file" ref={fileInputRef} onChange={handleExposeUpload} accept="image/*,.pdf,.docx,.txt,.html,.htm,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/html" className="sr-only" tabIndex={-1} />

            <button
              ref={exposeLinkButtonRef}
              type="button"
              className={`ic-btn ic-btn--ghost ic-btn--icon${calc.exposeUrl ? " is-active" : ""}`}
              onClick={openExposeLinkDialog}
              disabled={isExposeLinkImporting}
              title={isExposeLinkImporting ? "Exposé wird importiert" : calc.exposeUrl ? "Exposé-Link bearbeiten" : "Exposé-Link hinzufügen"}
              aria-label={isExposeLinkImporting ? "Exposé wird importiert" : calc.exposeUrl ? "Exposé-Link bearbeiten" : "Exposé-Link hinzufügen"}
              aria-haspopup="dialog"
            >
              {isExposeLinkImporting ? (
                <span className="spinner-small" aria-hidden="true" />
              ) : (
                <IconLink size={18} stroke={ICON_STROKE} aria-hidden="true" />
              )}
            </button>

            <ExposeFolderImport busy={Boolean(scanResult) || isScanning} onImport={setScanResult} />

            <span className="ic-header__divider" aria-hidden="true" />
            <ThemeToggle compact />
            <button type="button" className="ic-btn ic-btn--ghost ic-btn--icon" onClick={() => void signOut()} title="Abmelden" aria-label="Abmelden">
              <IconLogout size={18} stroke={ICON_STROKE} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="ic-main" id="inhalt">
        {activeTab !== 'portfolio' && (
          <ActivePropertyBar
            metrics={[
              { label: "Kaufpreis / m²", value: wohnflaeche > 0 ? formatEuro(kaufpreisQm, { rounded: true }) : "–" },
              { label: "Miete / m²", value: wohnflaeche > 0 && standardCase.monthlyRent > 0 ? formatEuro(standardCase.monthlyRentPerSqm) : "–" },
              { label: "Bankrate / Monat", value: formatEuro(standardResult.financing.annuityMonthly) },
              { label: "Cashflow / Monat", value: formatEuro(standardCase.cashFlowMonthly, { sign: true }), tone: standardCase.cashFlowMonthly < 0 ? "negative" : standardCase.cashFlowMonthly > 0 ? "positive" : undefined },
            ]}
            objectName={calc.objektname}
            livingArea={calc.wohnflaeche}
            purchasePrice={calc.kaufpreis}
            yearBuilt={calc.baujahr}
            units={calc.anzahlEinheiten}
            isSaved={activePropertyIsSaved}
            isSaving={isSaving}
            isFlashActive={isFlashActive}
            onObjectNameChange={(value) => updateCalc("objektname", value)}
            onLivingAreaChange={(value) => updateCalc("wohnflaeche", value)}
            onPurchasePriceChange={(value) => updateCalc("kaufpreis", value)}
            onYearBuiltChange={(value) => updateCalc("baujahr", value)}
            onUnitsChange={(value) => updateCalc("anzahlEinheiten", value)}
            onLivingAreaBlur={() => handleBlurCalc("wohnflaeche")}
            onPurchasePriceBlur={() => handleBlurCalc("kaufpreis")}
            onEnterKey={handleEnterKey}
            onSave={handleSaveObject}
            onDuplicate={handleDuplicateObject}
            onClear={handleClearData}
          />
        )}

        {exposeImportNotice && (
          <div
            className={`ic-toast ic-toast--${exposeImportNotice.tone}`}
            role={exposeImportNotice.tone === "error" ? "alert" : "status"}
            aria-live="polite"
          >
            {exposeImportNotice.tone === "success" ? (
              <IconCircleCheck size={18} stroke={ICON_STROKE} aria-hidden="true" />
            ) : (
              <IconAlertTriangle size={18} stroke={ICON_STROKE} aria-hidden="true" />
            )}
            <span>{exposeImportNotice.text}</span>
          </div>
        )}

        {activeTab === 'premium' && !isPremiumUnlocked && (
          <PremiumAccessPanel
            selectedPlan={selectedPremiumPlan}
            notice={premiumNotice}
            onPlanChange={(plan) => {
              setSelectedPremiumPlan(plan);
              setPremiumNotice(null);
            }}
            onUnlock={handlePremiumUnlock}
          />
        )}

        {activeTab === 'premium' && isPremiumUnlocked && (
          <PremiumAnalysisPanel
            key={`${calc.objektname}-${calc.kaufpreis}-${calc.wohnflaeche}-${premiumDraftRevision}`}
            plan={selectedPremiumPlan}
            seed={{
              objectName: calc.objektname,
              purchasePrice: kaufpreis,
              livingArea: wohnflaeche,
              yearBuilt: parseNumber(calc.baujahr),
              monthlyRent: parseNumber(calc.mietePA) / 12,
              federalState: calc.bundesland,
              notaryPercent: parseNumber(calc.notarProzent),
              brokerPercent: parseNumber(calc.maklerProzent),
              hasBroker: calc.hasMakler,
              maintenancePerSqmMonthly: parseNumber(calc.instandhaltungQm),
              managementMonthly: parseNumber(calc.verwaltungPm),
              reserveMonthly: parseNumber(calc.ruecklagePm),
              ...ownerCosts,
              equityAmount: eigenkapital,
              interestPercent: zins,
              repaymentPercent: tilgung,
            }}
            initialInput={premiumInput ?? defaultPremiumInput}
            exposeFacts={exposeFacts}
            onInputChange={setPremiumInput}
            onBackToPlans={() => setIsPremiumUnlocked(false)}
          />
        )}

        {activeTab === 'standard' && (
          <>
            {/* Handy: Ergebnis bleibt beim Tippen im Blick */}
            <a className={`ic-live ic-live--${overallTarget}`} href="#ergebnis">
              <StatusBadge status={overallTarget} />
              <span className="ic-live__value">
                <strong>{formatEuro(cashFlowPM, { sign: true, rounded: true })}</strong> Cashflow
              </span>
              <span className="ic-live__value">
                <strong>{hasRent ? formatPercent(bruttoRendite) : "–"}</strong> brutto
              </span>
            </a>

            <div id="standard-panel" className="ic-workspace">
              <div className="ic-steps">
                <StepCard
                  number={1}
                  title="Miete"
                  interim={
                    <>
                      <Messlatte compact label="Bruttorendite" assessment={targetAssessments.grossYield} format={formatPercent} />
                      <Interim label="Kaufpreisfaktor" value={hasRent ? `${formatAcc(kaufpreisFaktor)}-fach` : "–"} />
                    </>
                  }
                >
                  <CalcField
                    id="monthly-rent"
                    label="Kaltmiete / Monat"
                    variant="required"
                    suffix="€"
                    value={calc.mietePM}
                    onChange={(value) => updateCalc("mietePM", value)}
                    onBlur={() => handleBlurCalc("mietePM")}
                    onKeyDown={handleEnterKey}
                    readOnly={isMietenRechnerOpen}
                  />
                  <CalcField
                    id="annual-rent"
                    label="Kaltmiete / Jahr"
                    variant="required"
                    suffix="€"
                    value={calc.mietePA}
                    onChange={(value) => updateCalc("mietePA", value)}
                    onBlur={() => handleBlurCalc("mietePA")}
                    onKeyDown={handleEnterKey}
                    readOnly={isMietenRechnerOpen}
                  />
                  <div className="ic-field ic-field--action">
                    <span className="ic-field__label" aria-hidden="true">Mehrere Einheiten</span>
                    <button
                      ref={toggleBtnRef}
                      type="button"
                      onClick={toggleMietenRechner}
                      className={`ic-btn ic-btn--secondary ic-units__toggle${mietenFeedbackActive ? " is-confirmed" : ""}`}
                      aria-expanded={isMietenRechnerOpen}
                      aria-controls="unit-rents"
                    >
                      <IconListNumbers size={18} stroke={ICON_STROKE} aria-hidden="true" />
                      <span>Einzeln eintragen</span>
                      {mietenFeedbackSeen && (
                        <span className="ic-units__sum" aria-label={`Werte übernommen: ${mietenSummeDisplay} Euro`}>
                          <IconCheck size={14} stroke={2.5} aria-hidden="true" />
                          {mietenSummeDisplay} €
                        </span>
                      )}
                    </button>
                  </div>

                  {isMietenRechnerOpen && (
                    <div id="unit-rents" ref={rechnerRef} className="ic-units">
                      <p className="ic-units__intro">Kaltmiete je Einheit im Monat. Die Summe wird oben übernommen.</p>
                      <div className="ic-units__list">
                        {mieten.map((miete, index) => (
                          <div key={index} className="ic-units__row">
                            <label className="sr-only" htmlFor={`unit-rent-${index}`}>Kaltmiete Einheit {index + 1}</label>
                            <div className="ic-field__control">
                              <input
                                id={`unit-rent-${index}`}
                                ref={(el) => { mietenRefs.current[index] = el; }}
                                type="text"
                                inputMode="decimal"
                                placeholder={`Einheit ${index + 1}`}
                                value={miete}
                                maxLength={7}
                                autoComplete="off"
                                onChange={(e) => handleMieteChange(index, e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    if (index < mieten.length - 1) {
                                      mietenRefs.current[index + 1]?.focus();
                                    } else if (mieten.length < 10) {
                                      addMiete();
                                    }
                                  }
                                }}
                              />
                              <span className="ic-field__suffix" aria-hidden="true">€</span>
                            </div>
                            {mieten.length > 1 && (
                              <button
                                type="button"
                                className="ic-btn ic-btn--ghost ic-btn--icon"
                                onClick={() => removeMiete(index)}
                                aria-label={`Einheit ${index + 1} entfernen`}
                                title="Entfernen"
                              >
                                <IconX size={18} stroke={ICON_STROKE} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      {mieten.length < 10 && (
                        <button type="button" className="ic-btn ic-btn--quiet" onClick={addMiete}>
                          <IconPlus size={16} stroke={ICON_STROKE} aria-hidden="true" />
                          Einheit hinzufügen
                        </button>
                      )}
                    </div>
                  )}
                </StepCard>

                <StepCard
                  number={2}
                  title="Kaufnebenkosten"
                  interim={
                    <>
                      <Interim label={`Nebenkosten (${formatPercent(gesamtNkProzent)})`} value={formatEuro(nkEuro, { rounded: true })} />
                      <Interim label="Gesamtinvestition" value={formatEuro(summeGesamt, { rounded: true })} />
                    </>
                  }
                >
                  <div className="ic-field ic-field--required">
                    <label className="ic-field__label" htmlFor="federal-state">Bundesland</label>
                    <div className="ic-field__control ic-field__control--select">
                      <select id="federal-state" value={calc.bundesland} onChange={(e) => updateFederalState(e.target.value)}>
                        {Object.keys(grunderwerbsteuer).sort().map((bl) => (
                          <option key={bl} value={bl}>{bl} ({formatAcc(grunderwerbsteuer[bl])} %)</option>
                        ))}
                      </select>
                      <IconChevronDown className="ic-field__chevron" size={18} stroke={ICON_STROKE} aria-hidden="true" />
                    </div>
                    <small className="ic-field__helper">Bestimmt die Grunderwerbsteuer.</small>
                  </div>

                  <CalcField
                    id="notary-percent"
                    label="Notar und Grundbuch"
                    suffix="%"
                    value={calc.notarProzent}
                    onChange={(value) => updateCalc("notarProzent", value)}
                    onBlur={() => handleBlurCalc("notarProzent")}
                    onKeyDown={handleEnterKey}
                    readOnly={isNotarLocked}
                    action={
                      <button
                        type="button"
                        className="ic-field__action"
                        onClick={() => setIsNotarLocked(!isNotarLocked)}
                        aria-pressed={!isNotarLocked}
                        aria-label={isNotarLocked ? "Notarkosten zum Bearbeiten entsperren" : "Notarkosten sperren"}
                        title={isNotarLocked ? "Entsperren" : "Sperren"}
                      >
                        <span className="ic-swap" data-state={isNotarLocked ? "a" : "b"}>
                          <IconLock size={16} stroke={ICON_STROKE} aria-hidden="true" />
                          <IconLockOpen size={16} stroke={ICON_STROKE} aria-hidden="true" />
                        </span>
                      </button>
                    }
                  />

                  <div className={`ic-field ic-field--optional${calc.hasMakler ? "" : " is-disabled"}`}>
                    <label className="ic-field__label ic-check">
                      <input id="has-broker" type="checkbox" checked={calc.hasMakler} onChange={(e) => updateCalc("hasMakler", e.target.checked)} />
                      Maklerprovision
                    </label>
                    <div className="ic-field__control">
                      <input
                        id="broker-percent"
                        aria-label="Maklerprovision in Prozent"
                        aria-describedby="broker-amount"
                        inputMode="decimal"
                        type="text"
                        value={calc.maklerProzent}
                        disabled={!calc.hasMakler}
                        autoComplete="off"
                        onChange={(e) => updateCalc("maklerProzent", e.target.value)}
                        onBlur={() => handleBlurCalc("maklerProzent")}
                        onKeyDown={handleEnterKey}
                      />
                      <span className="ic-field__suffix" aria-hidden="true">%</span>
                    </div>
                    <small id="broker-amount" className="ic-field__helper">
                      {calc.hasMakler ? `entspricht ${formatEuro(maklerEuro, { rounded: true })}` : "ohne Makler"}
                    </small>
                  </div>
                </StepCard>

                <StepCard
                  number={3}
                  title="Laufende Kosten"
                  note="nicht umlagefähig"
                  interim={
                    <>
                      <Messlatte compact label="Nettorendite" assessment={targetAssessments.netYield} format={formatPercent} />
                      <Interim label="Kosten / Monat" value={formatEuro(laufendeKostenPM)} />
                    </>
                  }
                  more={
                    <>
                      <CalcField
                        id="calc-owner-hoa"
                        label="Hausgeld, nicht umlagefähig / Monat"
                        suffix="€"
                        value={calc.hausgeldNichtUmlagefaehigPm}
                        onChange={(value) => updateCalc("hausgeldNichtUmlagefaehigPm", value)}
                        onBlur={() => handleBlurCalc("hausgeldNichtUmlagefaehigPm")}
                        onKeyDown={handleEnterKey}
                        helper="Nur den Rest eintragen, der nicht schon als Verwaltung, Rücklage oder Instandhaltung erfasst ist."
                      />
                      <CalcField
                        id="calc-owner-other"
                        label="Sonstige Eigentümerkosten / Monat"
                        suffix="€"
                        value={calc.sonstigeEigentuemerKostenPm}
                        onChange={(value) => updateCalc("sonstigeEigentuemerKostenPm", value)}
                        onBlur={() => handleBlurCalc("sonstigeEigentuemerKostenPm")}
                        onKeyDown={handleEnterKey}
                        helper="Nur Kosten, die in keinem anderen Feld stehen."
                      />
                    </>
                  }
                  moreLabel="Hausgeld und sonstige Kosten"
                >
                  <CalcField
                    id="maintenance-monthly"
                    label="Instandhaltung / m² / Monat"
                    suffix="€"
                    value={calc.instandhaltungQm}
                    onChange={(value) => updateCalc("instandhaltungQm", value)}
                    onBlur={() => handleBlurCalc("instandhaltungQm")}
                    onKeyDown={handleEnterKey}
                  />
                  <CalcField
                    id="management-monthly"
                    label="Verwaltung / Monat"
                    suffix="€"
                    value={calc.verwaltungPm}
                    onChange={(value) => updateCalc("verwaltungPm", value)}
                    onBlur={() => handleBlurCalc("verwaltungPm")}
                    onKeyDown={handleEnterKey}
                  />
                  <CalcField
                    id="reserve-monthly"
                    label="Rücklage / Monat"
                    suffix="€"
                    value={calc.ruecklagePm}
                    onChange={(value) => updateCalc("ruecklagePm", value)}
                    onBlur={() => handleBlurCalc("ruecklagePm")}
                    onKeyDown={handleEnterKey}
                  />
                </StepCard>

                <StepCard
                  number={4}
                  title="Finanzierung"
                  interim={
                    <>
                      <Messlatte
                        compact
                        label="Cashflow / Monat"
                        assessment={targetAssessments.cashFlowMonthly}
                        format={(value) => formatEuro(value, { sign: true, rounded: true })}
                      />
                      <Interim label="Bankrate / Monat" value={formatEuro(standardResult.financing.annuityMonthly)} />
                    </>
                  }
                >
                  <CalcField
                    id="equity-amount"
                    label="Eigenkapital"
                    suffix="€"
                    placeholder="0,00"
                    value={calc.eigenkapital}
                    onChange={(value) => updateCalc("eigenkapital", value)}
                    onBlur={() => handleBlurCalc("eigenkapital")}
                    onKeyDown={handleEnterKey}
                    helper={
                      eingesetztesEigenkapital > 0
                        ? `Darlehen ${formatEuro(darlehensbetrag, { rounded: true })} (${formatPercent(finanzierungsquote)} vom Kaufpreis)`
                        : `Leer = Vollfinanzierung: Darlehen ${formatEuro(darlehensbetrag, { rounded: true })}`
                    }
                  />
                  <CalcField
                    id="interest-percent"
                    label="Zins"
                    suffix="%"
                    value={calc.zins}
                    onChange={(value) => updateCalc("zins", value)}
                    onBlur={() => handleBlurCalc("zins")}
                    onKeyDown={handleEnterKey}
                  />
                  <CalcField
                    id="repayment-percent"
                    label="Tilgung"
                    suffix="%"
                    value={calc.tilgung}
                    onChange={(value) => updateCalc("tilgung", value)}
                    onBlur={() => handleBlurCalc("tilgung")}
                    onKeyDown={handleEnterKey}
                    helper="Rate = Zins + Tilgung, ohne Sondertilgung."
                  />
                </StepCard>

                <StepCard
                  number={5}
                  title="Mietpotenzial"
                  note="optional, nur für die PDF-Auswertung"
                  collapsible
                  defaultOpen={false}
                  interim={<Interim label="Potenzial-Miete / Monat" value={formatEuro(potenzialMietePm)} />}
                >
                  <p className="ic-step__lead">
                    Diese Werte fließen nur in das Mietpotenzial der PDF-Auswertung. Sie ändern die Ist-Miete nicht und enthalten keine Renovierungskosten.
                  </p>
                  <CalcField
                    id="potential-rent-increase"
                    label="Mietsteigerung Bestand"
                    suffix="%"
                    value={calc.potenzialMietsteigerung}
                    onChange={(value) => updateCalc("potenzialMietsteigerung", value)}
                    onBlur={() => handleBlurCalc("potenzialMietsteigerung")}
                    onKeyDown={handleEnterKey}
                    helper="Vorbelegt mit 15 %."
                  />
                  <CalcField
                    id="potential-vacancy"
                    label="Leerstand reaktiviert / Monat"
                    suffix="€"
                    value={calc.potenzialLeerstandPm}
                    onChange={(value) => updateCalc("potenzialLeerstandPm", value)}
                    onBlur={() => handleBlurCalc("potenzialLeerstandPm")}
                    onKeyDown={handleEnterKey}
                  />
                  <CalcField
                    id="potential-parking"
                    label="Stellplätze / Monat"
                    suffix="€"
                    value={calc.potenzialStellplaetzePm}
                    onChange={(value) => updateCalc("potenzialStellplaetzePm", value)}
                    onBlur={() => handleBlurCalc("potenzialStellplaetzePm")}
                    onKeyDown={handleEnterKey}
                  />
                  <CalcField
                    id="potential-solar"
                    label="PV / Solar / Monat"
                    suffix="€"
                    value={calc.potenzialSolarPm}
                    onChange={(value) => updateCalc("potenzialSolarPm", value)}
                    onBlur={() => handleBlurCalc("potenzialSolarPm")}
                    onKeyDown={handleEnterKey}
                  />
                  <CalcField
                    id="potential-other"
                    label="Sonstige Einnahmen / Monat"
                    suffix="€"
                    value={calc.potenzialSonstigePm}
                    onChange={(value) => updateCalc("potenzialSonstigePm", value)}
                    onBlur={() => handleBlurCalc("potenzialSonstigePm")}
                    onKeyDown={handleEnterKey}
                  />
                </StepCard>
              </div>

              <StandardResultPanel
                values={{
                  hasRent,
                  monthlyRent: mietePmSzenario,
                  cashFlowMonthly: cashFlowPM,
                  cashFlowAnnual: cashFlowPA,
                  totalInvestment: summeGesamt,
                  loan: darlehensbetrag,
                  equity: eingesetztesEigenkapital,
                  rateMonthly: standardResult.financing.annuityMonthly,
                  purchaseFactor: kaufpreisFaktor,
                  pricePerSqm: kaufpreisQm,
                  rentPerSqm: mietpreisQm,
                  interestMonthly: zinsEuroPA / 12,
                  repaymentMonthly: tilgungPM,
                  operatingMonthly: laufendeKostenPM,
                  noiMonthly: standardCase.noiMonthly,
                  shares: { costs: kostenAnteil, interest: zinsAnteil, repayment: tilgungAnteil, cashFlow: cashflowAnteil },
                  coverageGapMonthly: deckungslueckePA / 12,
                  repaymentFromRentMonthly: tilgungAusMietePA / 12,
                }}
                assessments={targetAssessments}
                overall={overallTarget}
                onEditTargets={() => setIsTargetsOpen(true)}
                reportButton={<InvestmentReportButton data={investmentReportData} />}
              />
            </div>
          </>
        )}

        {activeTab === 'portfolio' && (
          <PortfolioView
            objects={portfolioObjects}
            onLoad={(id) => {
              const object = savedObjects.find((entry) => entry.id === id);
              if (object) {
                handleLoadObject(object);
                changeMode('standard');
              }
            }}
            onDuplicate={(id) => {
              const object = savedObjects.find((entry) => entry.id === id);
              if (object) {
                handleLoadObject(object);
                handleDuplicateObject(object.calc.objektname);
                changeMode('standard');
              }
            }}
            onDelete={(id) => void handleDeleteObject(id)}
            onNew={() => changeMode('standard')}
          />
        )}

      {activeTab === 'reverse' && (
        <div id="reverse-panel" className="ic-workspace" role="tabpanel" aria-labelledby="reverse-tab">
          <div className="ic-steps">
            <StepCard
              number={1}
              title="Zielmiete"
              note="Was soll die Immobilie einbringen?"
              interim={
                <>
                  <Interim label="Break-even-Miete für den Angebotspreis" value={`${formatAcc(revAngebot.requiredMonthlyRentPerSqm)} €/m²`} />
                  <Interim label="pro Monat" value={formatEuro(revAngebot.requiredMonthlyRent)} />
                </>
              }
            >
              <CalcField
                id="target-living-area"
                label="Wohnfläche"
                variant="required"
                suffix="m²"
                value={calc.wohnflaeche}
                synced={Boolean(syncedFields.wohnflaeche)}
                onChange={(value) => updateCalc("wohnflaeche", value)}
                onBlur={() => handleBlurCalc("wohnflaeche")}
                onKeyDown={handleEnterKey}
              />
              <CalcField
                id="target-rent-sqm"
                label="Zielmiete / m²"
                variant="required"
                suffix="€"
                value={rev.zielMietpreisQm}
                synced={Boolean(syncedFields.zielMietpreisQm)}
                onChange={(value) => updateRev("zielMietpreisQm", value)}
                onBlur={() => handleBlurRev("zielMietpreisQm")}
                onKeyDown={handleEnterKey}
              />
              <CalcField
                id="target-monthly-rent"
                label="Zielmiete / Monat"
                variant="required"
                suffix="€"
                value={rev.zielMietePM}
                synced={Boolean(syncedFields.zielMietePM)}
                onChange={(value) => updateRev("zielMietePM", value)}
                onBlur={() => handleBlurRev("zielMietePM")}
                onKeyDown={handleEnterKey}
              />
              <CalcField
                id="target-annual-rent"
                label="Zielmiete / Jahr"
                suffix="€"
                value={rev.zielMietePA}
                synced={Boolean(syncedFields.zielMietePA)}
                onChange={(value) => updateRev("zielMietePA", value)}
                onBlur={() => handleBlurRev("zielMietePA")}
                onKeyDown={handleEnterKey}
              />
              <div className="ic-actual">
                <div className="ic-actual__head">
                  <strong>Ist-Stand aus der Kalkulation</strong>
                  <button type="button" className="ic-btn ic-btn--quiet" onClick={syncFromCalcToRev}>
                    <IconArrowsDown size={16} stroke={ICON_STROKE} aria-hidden="true" />
                    Ist-Daten übernehmen
                  </button>
                </div>
                <dl className="ic-actual__list">
                  <div><dt>Miete / m²</dt><dd>{formatAcc(standardResult.base.monthlyRentPerSqm)} €</dd></div>
                  <div><dt>Kaltmiete / Monat</dt><dd>{formatEuro(standardResult.base.monthlyRent)}</dd></div>
                  <div><dt>Kaltmiete / Jahr</dt><dd>{formatEuro(standardResult.base.annualRent)}</dd></div>
                </dl>
              </div>
            </StepCard>

            <StepCard
              number={2}
              title="Kaufnebenkosten und Finanzierung"
              interim={
                <>
                  <Interim label={`Nebenkosten (${formatAcc(revGesamtNkProzent)} %)`} value={formatEuro(revNkEuro, { rounded: true })} />
                  <Interim label="Darlehen für das Angebot" value={formatEuro(revAngebot.financedAmount, { rounded: true })} />
                </>
              }
            >
              <div className={`ic-field ic-field--optional${syncedFields.bundesland ? ' is-synced' : ''}`}>
                <label className="ic-field__label" htmlFor="reverse-federal-state">Bundesland</label>
                <div className="ic-field__control ic-field__control--select">
                  <select id="reverse-federal-state" value={rev.bundesland} onChange={(e) => updateFederalState(e.target.value)}>
                    {Object.keys(grunderwerbsteuer).sort().map(bl => (
                      <option key={bl} value={bl}>{bl} ({formatAcc(grunderwerbsteuer[bl])} %)</option>
                    ))}
                  </select>
                  <IconChevronDown className="ic-field__chevron" size={16} stroke={ICON_STROKE} aria-hidden="true" />
                </div>
                <small className="ic-field__helper">Bestimmt die Grunderwerbsteuer.</small>
              </div>
              <CalcField
                id="reverse-notary-percent"
                label="Notar und Grundbuch"
                suffix="%"
                value={rev.notarProzent}
                readOnly
                synced={Boolean(syncedFields.notarProzent)}
              />
              <CalcField
                id="reverse-broker-percent"
                label={
                  <span className="ic-check">
                    <input id="reverse-has-broker" type="checkbox" checked={rev.hasMakler} onChange={(e) => updateRev("hasMakler", e.target.checked)} />
                    Maklerprovision
                  </span>
                }
                suffix="%"
                value={rev.maklerProzent}
                disabled={!rev.hasMakler}
                synced={Boolean(syncedFields.maklerProzent)}
                onChange={(value) => updateRev("maklerProzent", value)}
                onBlur={() => handleBlurRev("maklerProzent")}
                onKeyDown={handleEnterKey}
                helper={rev.hasMakler ? `entspricht ${formatEuro(revMaklerEuro, { rounded: true })}` : undefined}
              />
              <CalcField
                id="reverse-equity-amount"
                label="Eigenkapital"
                suffix="€"
                placeholder="0,00"
                value={rev.eigenkapital}
                synced={Boolean(syncedFields.eigenkapital)}
                onChange={(value) => updateRev("eigenkapital", value)}
                onBlur={() => handleBlurRev("eigenkapital")}
                onKeyDown={handleEnterKey}
                helper="Leer = Vollfinanzierung inklusive Nebenkosten."
              />
              <CalcField
                id="reverse-interest"
                label="Zins"
                suffix="%"
                value={rev.zins}
                synced={Boolean(syncedFields.zins)}
                onChange={(value) => updateRev("zins", value)}
                onBlur={() => handleBlurRev("zins")}
                onKeyDown={handleEnterKey}
              />
              <CalcField
                id="reverse-repayment"
                label="Tilgung"
                suffix="%"
                value={rev.tilgung}
                synced={Boolean(syncedFields.tilgung)}
                onChange={(value) => updateRev("tilgung", value)}
                onBlur={() => handleBlurRev("tilgung")}
                onKeyDown={handleEnterKey}
                helper={`Finanzierungsquote ${formatAcc(revFinanzierungsquoteAngebot)} %`}
              />
            </StepCard>

            <StepCard
              number={3}
              title="Laufende Kosten"
              note="nicht umlagefähig"
              moreLabel="Hausgeld und sonstige Kosten"
              more={
                <>
                  <CalcField
                    id="rev-owner-hoa"
                    label="Hausgeld, nicht umlagefähig / Monat"
                    suffix="€"
                    value={rev.hausgeldNichtUmlagefaehigPm}
                    onChange={(value) => updateRev("hausgeldNichtUmlagefaehigPm", value)}
                    onBlur={() => handleBlurRev("hausgeldNichtUmlagefaehigPm")}
                    onKeyDown={handleEnterKey}
                    helper="Nur den Rest nach Abzug von Verwaltung, Rücklage und Instandhaltung."
                  />
                  <CalcField
                    id="rev-owner-other"
                    label="Sonstige Eigentümerkosten / Monat"
                    suffix="€"
                    value={rev.sonstigeEigentuemerKostenPm}
                    onChange={(value) => updateRev("sonstigeEigentuemerKostenPm", value)}
                    onBlur={() => handleBlurRev("sonstigeEigentuemerKostenPm")}
                    onKeyDown={handleEnterKey}
                    helper="Nur Kosten, die in keinem anderen Feld stehen."
                  />
                </>
              }
              interim={<Interim label="Laufende Kosten / Jahr" value={formatEuro(-revLaufendeKostenPA, { rounded: true })} />}
            >
              <CalcField
                id="reverse-maintenance"
                label="Instandhaltung / m² / Monat"
                suffix="€"
                value={rev.instandhaltungQm}
                onChange={(value) => updateRev("instandhaltungQm", value)}
                onBlur={() => handleBlurRev("instandhaltungQm")}
                onKeyDown={handleEnterKey}
              />
              <CalcField
                id="reverse-management"
                label="Verwaltung / Monat"
                suffix="€"
                value={rev.verwaltungPm}
                onChange={(value) => updateRev("verwaltungPm", value)}
                onBlur={() => handleBlurRev("verwaltungPm")}
                onKeyDown={handleEnterKey}
              />
              <CalcField
                id="reverse-reserve"
                label="Rücklage / Monat"
                suffix="€"
                value={rev.ruecklagePm}
                onChange={(value) => updateRev("ruecklagePm", value)}
                onBlur={() => handleBlurRev("ruecklagePm")}
                onKeyDown={handleEnterKey}
              />
            </StepCard>
          </div>

          <aside className="ic-result" aria-label="Ergebnis Rückwärts-Rechner" aria-live="polite">
            <div className="ic-result__verdict">
              <div className="ic-result__verdict-top">
                <span className="ic-result__eyebrow">Höchster tragbarer Kaufpreis</span>
                {revAngebot.offeredPurchasePrice > 0 && (
                  <StatusBadge
                    status={revAngebot.isAffordableAtTargetRent ? 'good' : 'bad'}
                    label={revAngebot.isAffordableAtTargetRent ? 'Angebot tragfähig' : 'Zielmiete reicht nicht'}
                  />
                )}
              </div>
              <p className="ic-result__headline">
                <span className="ic-result__number">{formatEuro(revKaufpreis, { rounded: true })}</span>
                <span className="ic-result__unit">vor Nebenkosten, bei Cashflow 0 €</span>
              </p>
              <p className="ic-result__text">
                Bis zu diesem Preis trägt die Zielmiete laufende Kosten, Zins und Tilgung.
              </p>
            </div>

            {revAngebot.offeredPurchasePrice > 0 && (
              <div className="ic-result__section">
                <div className="ic-result__section-head">
                  <h3>Angebot im Vergleich</h3>
                  <span className={`ic-result__aside ${revKaufpreis >= revAngebot.offeredPurchasePrice ? 'is-positive' : 'is-negative'}`}>
                    {formatEuro(revKaufpreis - revAngebot.offeredPurchasePrice, { sign: true, rounded: true })}
                  </span>
                </div>
                <dl className="ic-facts">
                  <div><dt>Angebotspreis</dt><dd>{formatEuro(revAngebot.offeredPurchasePrice, { rounded: true })}</dd></div>
                  <div><dt>Nötige Miete / Monat</dt><dd>{formatEuro(revAngebot.requiredMonthlyRent)}</dd></div>
                  <div><dt>Gesamtinvestition</dt><dd>{formatEuro(revAngebot.totalInvestment, { rounded: true })}</dd></div>
                  <div><dt>Eigenkapital</dt><dd>{formatEuro(revAngebot.equityUsed, { rounded: true })}</dd></div>
                </dl>
              </div>
            )}

            <div className="ic-result__section">
              <div className="ic-result__section-head">
                <h3>Kennzahlen</h3>
              </div>
              <dl className="ic-facts">
                <div><dt>Gesamtkaufpreis inkl. Nebenkosten</dt><dd>{formatEuro(revMaxGesamtKaufpreis, { rounded: true })}</dd></div>
                <div><dt>Nebenkosten</dt><dd>{formatEuro(revNkEuro, { rounded: true })}</dd></div>
                <div><dt>Zielmiete / Jahr</dt><dd>{formatEuro(revBasisMietePA, { rounded: true })}</dd></div>
                <div><dt>Laufende Kosten / Jahr</dt><dd>{formatEuro(-revLaufendeKostenPA, { rounded: true })}</dd></div>
              </dl>
            </div>

            <div className="ic-result__section">
              <div className="ic-result__section-head">
                <h3><label htmlFor="rent-increase">Was, wenn die Miete steigt?</label></h3>
                <button type="button" className="ic-btn ic-btn--quiet" onClick={() => setRentIncrease(15)}>+15 %</button>
              </div>
              <input
                id="rent-increase"
                className="ic-range"
                type="range"
                min="0" max="50" step="1"
                value={rentIncrease}
                onChange={(e) => setRentIncrease(parseInt(e.target.value))}
                aria-valuetext={`plus ${rentIncrease} Prozent`}
              />
              <dl className="ic-facts ic-facts--spaced">
                <div><dt>Miete bei +{rentIncrease} %</dt><dd>{formatEuro(revSzenarioMietePM)}</dd></div>
                <div><dt>entspricht</dt><dd>{formatAcc(revSzenarioMietpreisQm)} €/m²</dd></div>
                <div><dt>Kaufpreis heute</dt><dd>{formatEuro(revKaufpreis, { rounded: true })}</dd></div>
                <div><dt>Kaufpreis bei +{rentIncrease} %</dt><dd className="is-positive">{formatEuro(revKaufpreisNeu, { rounded: true })}</dd></div>
              </dl>
            </div>
          </aside>
        </div>
      )}

      </main>

      <CalculatorModeTabs placement="bottom" activeMode={activeTab} onModeChange={changeMode} />

      {isTargetsOpen && (
        <TargetsDialog
          targets={targets}
          onClose={() => setIsTargetsOpen(false)}
          onSave={(next) => {
            setTargets(next);
            saveTargets(next);
            setIsTargetsOpen(false);
          }}
        />
      )}

      {isExposeLinkDialogOpen && (
        <div className="ic-overlay">
          <form
            ref={exposeLinkDialogRef}
            className="ic-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="expose-link-title"
            tabIndex={-1}
            onSubmit={(event) => {
              event.preventDefault();
              applyExposeLink();
            }}
          >
            <div className="ic-dialog__panel">
              <div className="ic-dialog__head">
                <div>
                  <h2 id="expose-link-title">Exposé-Link einfügen</h2>
                  <p>Die öffentlich sichtbaren Objektdaten werden übernommen, die Rechnung startet sofort.</p>
                </div>
              </div>
              <div className="ic-field ic-field--required">
                <label className="ic-field__label" htmlFor="expose-link-input">Link zum Inserat oder Exposé</label>
                <div className="ic-field__control">
                  <input
                    ref={exposeLinkInputRef}
                    id="expose-link-input"
                    type="text"
                    inputMode="url"
                    placeholder="https://…"
                    value={exposeLinkDraft}
                    onChange={(event) => setExposeLinkDraft(event.target.value)}
                  />
                </div>
              </div>
              <div className="ic-dialog__actions">
                <span className="ic-dialog__spacer" />
                <button type="button" className="ic-btn ic-btn--ghost" onClick={() => setIsExposeLinkDialogOpen(false)} disabled={isExposeLinkImporting}>
                  Abbrechen
                </button>
                <button type="submit" className="ic-btn ic-btn--primary" disabled={isExposeLinkImporting}>
                  {isExposeLinkImporting ? 'Wird gelesen …' : 'Übernehmen und rechnen'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {scanResult && (
        <div className="ic-overlay">
          <div
            ref={scanDialogRef}
            className="ic-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="scan-result-title"
            tabIndex={-1}
          >
            <div className="ic-dialog__panel">
              <div className="ic-dialog__head">
                <div>
                  <h2 id="scan-result-title">Erkannte Werte prüfen</h2>
                  <p>Korrigiere hier, was nicht stimmt. Erst mit „Werte übernehmen“ ändert sich die Rechnung. Leere Felder lassen den bisherigen Wert stehen.</p>
                </div>
              </div>
              <div className="ic-review">
                <div className="ic-field ic-field--optional ic-review__wide">
                  <label className="ic-field__label" htmlFor="import-address">Straße / Objekt</label>
                  <div className="ic-field__control">
                    <input id="import-address" type="text" value={scanResult.address ?? ''} placeholder="Adresse ergänzen" onChange={event => setScanResult(previous => previous && editExposeReview(previous, 'address', event.target.value))} />
                  </div>
                </div>
                <div className="ic-field ic-field--optional ic-review__wide">
                  <label className="ic-field__label" htmlFor="import-state">Bundesland</label>
                  <div className="ic-field__control ic-field__control--select">
                    <select id="import-state" value={scanResult.bundesland ?? ''} onChange={event => setScanResult(previous => previous && editExposeReview(previous, 'bundesland', event.target.value))}>
                      <option value="">Bisherige Auswahl beibehalten</option>
                      {Object.entries(FEDERAL_STATE_NAMES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                    </select>
                    <IconChevronDown className="ic-field__chevron" size={16} stroke={ICON_STROKE} aria-hidden="true" />
                  </div>
                  <small className="ic-field__helper">Bei geänderter Adresse bitte auch das Bundesland prüfen. PLZ-Zuordnung: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> (CC BY 4.0).</small>
                </div>
                {([
                  ['kaufpreis', 'Kaufpreis', '€'],
                  ['wohnflaeche', 'Wohnfläche', 'm²'],
                  ['mietePM', 'Kaltmiete / Monat', '€'],
                  ['mietePA', 'Kaltmiete / Jahr', '€'],
                  ['maklerProzent', 'Käuferprovision inkl. MwSt.', '%'],
                  ['anzahlEinheiten', 'Wohneinheiten', ''],
                  ['baujahr', 'Baujahr', ''],
                ] as const).map(([field, label, unit]) => (
                  <div className="ic-field ic-field--optional" key={field}>
                    <label className="ic-field__label" htmlFor={`import-${field}`}>{label}</label>
                    <div className="ic-field__control">
                      <input id={`import-${field}`} type="text" inputMode={field === 'baujahr' ? 'numeric' : 'decimal'} value={scanResult[field] ?? ''} placeholder="unverändert" onChange={event => setScanResult(previous => previous && editExposeReview(previous, field, event.target.value))} />
                      {unit && <span className="ic-field__suffix" aria-hidden="true">{unit}</span>}
                    </div>
                  </div>
                ))}
                <p className="ic-dialog__note ic-review__wide">Für eine provisionsfreie Immobilie 0 % eintragen. Eigene Änderungen werden als Nutzerkorrektur gekennzeichnet.</p>
                {scanResult.commissionWarning && <p role="alert" className="ic-result__warning ic-review__wide">{scanResult.commissionWarning}</p>}
                {validateExposeReview(scanResult) && <p role="alert" className="ic-result__warning ic-review__wide">{validateExposeReview(scanResult)}</p>}
              </div>
              <div className="ic-dialog__actions">
                <span className="ic-dialog__spacer" />
                <button type="button" className="ic-btn ic-btn--ghost" onClick={() => setScanResult(null)}>
                  Abbrechen
                </button>
                <button type="button" className="ic-btn ic-btn--primary" onClick={applyScanResult} disabled={Boolean(validateExposeReview(scanResult))}>
                  Werte übernehmen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
