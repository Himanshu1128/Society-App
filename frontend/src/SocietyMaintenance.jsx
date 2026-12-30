import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Lock,
  History,
  Clock,
  RefreshCw,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:5000/api"
    : "https://society-app-mv1b.onrender.com/api");

const DEFAULT_MAINTENANCE_AMOUNT = 1750;
const DUE_DAY_OF_MONTH = 10; // Delayed starts automatically from 11th
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_PREFIX = "society_maintenance_cache_v1";

const memoryCache = new Map();

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const toDateKey = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const normalizeDateKey = (val) => {
  if (!val) return "";
  if (typeof val === "string") {
    const trimmed = val.trim();
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? "" : toDateKey(parsed);
  }
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? "" : toDateKey(parsed);
};

const extractYear = (item) => {
  if (item?.year !== undefined && item?.year !== null && item?.year !== "") {
    return Number(item.year);
  }
  const dueKey = normalizeDateKey(item?.dueDate);
  return dueKey ? Number(dueKey.slice(0, 4)) : NaN;
};

const extractMonthIndex = (item) => {
  const rawMonth = String(item?.month || "").toLowerCase();
  const idxByName = MONTH_NAMES.findIndex((m) =>
    rawMonth.startsWith(m.toLowerCase())
  );
  if (idxByName !== -1) return idxByName;

  const dueKey = normalizeDateKey(item?.dueDate);
  if (dueKey) {
    const mNum = Number(dueKey.slice(5, 7));
    if (mNum >= 1 && mNum <= 12) return mNum - 1;
  }
  return -1;
};

const formatINR = (amount) =>
  `₹${Number(amount ?? DEFAULT_MAINTENANCE_AMOUNT).toLocaleString("en-IN")}`;

const isPaidStatus = (status) =>
  status === "On Time" || status === "Early Pay" || status === "Delayed Paid";

const isDelayedOrUnpaidStatus = (status) =>
  status === "Delayed" || status === "Unpaid";

const formatPaidLog = (m) => {
  if (!isPaidStatus(m.status)) return "—";
  if (m.paidOn && m.paidTime) return `${m.paidOn} • ${m.paidTime}`;
  if (m.paidAt) {
    const d = new Date(m.paidAt);
    if (!Number.isNaN(d.getTime())) {
      const dateStr = toDateKey(d);
      const timeStr = d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      return `${dateStr} • ${timeStr}`;
    }
  }
  if (m.paidOn) return m.paidOn;
  return "Paid (timestamp pending)";
};

const computeAutoStatus = ({
  existingStatus,
  monthIndex,
  year,
  dueDate,
  todayKey,
  currentYear,
  currentMonthIndex,
}) => {
  if (isPaidStatus(existingStatus)) return existingStatus;

  if (year < currentYear) return "Delayed";
  if (year > currentYear) return "Upcoming";

  if (monthIndex < currentMonthIndex) return "Delayed";
  if (monthIndex > currentMonthIndex) return "Upcoming";

  if (dueDate && todayKey > dueDate) return "Delayed";
  return existingStatus === "Delayed" || existingStatus === "Unpaid"
    ? existingStatus
    : "Running";
};

const getCacheKey = (unitNumber, year) =>
  `${CACHE_PREFIX}:${String(unitNumber || "")
    .trim()
    .toUpperCase()}:${year}`;

const readCache = (key) => {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < CACHE_TTL_MS) {
    return mem.records;
  }
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.records)) return null;
    if (Date.now() - parsed.ts >= CACHE_TTL_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.records;
  } catch {
    return null;
  }
};

const writeCache = (key, records) => {
  const payload = { ts: Date.now(), records };
  memoryCache.set(key, payload);
  try {
    sessionStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
};

export default function SocietyMaintenance({ user, darkMode, showToast }) {
  const nowDate = useMemo(() => new Date(), []);
  const currentYear = nowDate.getFullYear();
  const currentMonthIndex = nowDate.getMonth();
  const todayKey = toDateKey(nowDate);

  const cacheKey = useMemo(
    () => getCacheKey(user?.unitNumber, currentYear),
    [user?.unitNumber, currentYear]
  );

  const [allRecords, setAllRecords] = useState(() => readCache(cacheKey) || []);
  const archiveYearOptions = useMemo(
    () => [currentYear - 1, currentYear - 2],
    [currentYear]
  );
  const [selectedArchiveYear, setSelectedArchiveYear] = useState(
    currentYear - 1
  );
  const [loadingMaintenance, setLoadingMaintenance] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const cardCls = darkMode
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-800";
  const inputCls = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400 focus:ring-emerald-500"
    : "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:ring-emerald-500";
  const headingCls = darkMode ? "text-slate-100" : "text-slate-800";
  const subTextCls = darkMode ? "text-slate-400" : "text-slate-500";

  const unitParam = encodeURIComponent(String(user?.unitNumber || "").trim());

  const fetchMaintenanceData = async ({ silent = false } = {}) => {
    if (!user?.unitNumber) return;
    const cached = readCache(cacheKey);
    if (!silent && !cached) setLoadingMaintenance(true);
    if (silent) setRefreshing(true);

    try {
      const res = await fetch(`${API_URL}/maintenance?unitNumber=${unitParam}`);
      if (!res.ok) throw new Error(`Maintenance API error (${res.status})`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.records || [];
      setAllRecords(list);
      writeCache(cacheKey, list);
    } catch (err) {
      if (!silent && showToast) {
        showToast(
          err?.message || "Maintenance data load nahi ho paya.",
          "error"
        );
      }
    } finally {
      setLoadingMaintenance(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!user?.unitNumber) return;
    const cached = readCache(cacheKey);
    if (cached) {
      setAllRecords(cached);
      fetchMaintenanceData({ silent: true });
    } else {
      fetchMaintenanceData({ silent: false });
    }
  }, [user?.unitNumber, cacheKey]);

  useEffect(() => {
    if (!archiveYearOptions.includes(selectedArchiveYear)) {
      setSelectedArchiveYear(archiveYearOptions[0]);
    }
  }, [archiveYearOptions, selectedArchiveYear]);

  const currentYearMaintenance = useMemo(() => {
    const yearDocs = allRecords.filter((m) => extractYear(m) === currentYear);
    const byMonthIndex = new Map();

    yearDocs.forEach((doc) => {
      const idx = extractMonthIndex(doc);
      if (idx !== -1 && !byMonthIndex.has(idx)) {
        byMonthIndex.set(idx, doc);
      }
    });

    return MONTH_NAMES.map((monthName, idx) => {
      const dueDate = `${currentYear}-${String(idx + 1).padStart(
        2,
        "0"
      )}-${String(DUE_DAY_OF_MONTH).padStart(2, "0")}`;
      const existing = byMonthIndex.get(idx);
      const resolvedDueDate = normalizeDateKey(existing?.dueDate) || dueDate;

      const status = computeAutoStatus({
        existingStatus: existing?.status,
        monthIndex: idx,
        year: currentYear,
        dueDate: resolvedDueDate,
        todayKey,
        currentYear,
        currentMonthIndex,
      });

      if (existing) {
        return {
          ...existing,
          month: existing.month || `${monthName} ${currentYear}`,
          dueDate: resolvedDueDate,
          status,
          monthIndex: idx,
        };
      }

      return {
        _id: `virtual-${currentYear}-${idx + 1}`,
        month: `${monthName} ${currentYear}`,
        year: currentYear,
        amount: DEFAULT_MAINTENANCE_AMOUNT,
        dueDate: resolvedDueDate,
        status,
        monthIndex: idx,
        isVirtual: true,
      };
    });
  }, [allRecords, currentYear, currentMonthIndex, todayKey]);

  const prevYearDelayedUnpaid = useMemo(() => {
    return allRecords
      .filter((m) => {
        const yr = extractYear(m);
        return (
          !Number.isNaN(yr) &&
          yr < currentYear &&
          isDelayedOrUnpaidStatus(m.status)
        );
      })
      .sort((a, b) =>
        normalizeDateKey(a.dueDate).localeCompare(normalizeDateKey(b.dueDate))
      );
  }, [allRecords, currentYear]);

  const archiveYearMaintenance = useMemo(() => {
    return allRecords
      .filter((m) => extractYear(m) === Number(selectedArchiveYear))
      .sort((a, b) => extractMonthIndex(a) - extractMonthIndex(b));
  }, [allRecords, selectedArchiveYear]);

  const renderMaintenanceBadge = (status) => {
    if (isPaidStatus(status)) {
      return darkMode
        ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
        : "bg-emerald-50 text-emerald-800 border-emerald-200";
    }
    if (status === "Running") {
      return darkMode
        ? "bg-blue-950/70 text-blue-300 border-blue-800"
        : "bg-blue-50 text-blue-800 border-blue-200";
    }
    if (isDelayedOrUnpaidStatus(status)) {
      return darkMode
        ? "bg-red-950/60 text-red-300 border-red-800"
        : "bg-red-50 text-red-700 border-red-200";
    }
    return darkMode
      ? "bg-amber-950/60 text-amber-300 border-amber-800"
      : "bg-amber-50 text-amber-800 border-amber-200";
  };

  const renderActionCell = (m) => {
    if (isPaidStatus(m.status)) {
      return (
        <button
          type="button"
          disabled
          title="Receipt viewing coming soon"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-not-allowed opacity-50 ${
            darkMode
              ? "bg-slate-800 border-slate-700 text-slate-400"
              : "bg-slate-100 border-slate-300 text-slate-500"
          }`}
        >
          <Lock size={12} /> View Receipt
        </button>
      );
    }

    const isUpcoming = m.status === "Upcoming";
    const buttonLabel = isUpcoming
      ? `Pay Early ${formatINR(m.amount)}`
      : `Pay ${formatINR(m.amount)}`;

    return (
      <button
        type="button"
        disabled
        title="Payment will be updated by Admin"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-not-allowed opacity-50 ${
          darkMode
            ? "bg-slate-800 border-slate-700 text-slate-400"
            : "bg-slate-100 border-slate-300 text-slate-500"
        }`}
      >
        <Lock size={12} /> {buttonLabel}
      </button>
    );
  };

  const renderMaintenanceTable = (
    rows,
    title,
    subtitle,
    highlightRed = false
  ) => (
    <div
      className={`rounded-xl border overflow-hidden ${cardCls} ${
        highlightRed
          ? darkMode
            ? "border-red-900/70"
            : "border-red-200"
          : ""
      }`}
    >
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${
          highlightRed
            ? darkMode
              ? "bg-red-950/40 border-red-900/70 text-red-300"
              : "bg-red-50 border-red-200 text-red-800"
            : darkMode
            ? "bg-slate-800/70 border-slate-800 text-slate-300"
            : "bg-slate-50 border-slate-200 text-slate-700"
        }`}
      >
        <span>{title}</span>
        <span>{subtitle}</span>
      </div>

      {loadingMaintenance ? (
        <p className={`p-5 text-sm ${subTextCls}`}>Loading...</p>
      ) : rows.length === 0 ? (
        <p className={`p-5 text-sm ${subTextCls}`}>
          Is period ke maintenance records nahi hain.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead
              className={`text-xs uppercase ${
                darkMode
                  ? "bg-slate-800/50 text-slate-400"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <tr>
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Paid Log</th>
                <th className="px-4 py-3 text-right">Action / Receipt</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                darkMode ? "divide-slate-800" : "divide-slate-100"
              }`}
            >
              {rows.map((m) => (
                <tr
                  key={m._id || `${m.month}-${m.dueDate}`}
                  className={
                    darkMode ? "hover:bg-slate-800/40" : "hover:bg-slate-50"
                  }
                >
                  <td className={`px-4 py-3 font-semibold ${headingCls}`}>
                    {m.month}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {formatINR(m.amount)}
                  </td>
                  <td className={`px-4 py-3 text-xs ${subTextCls}`}>
                    {m.dueDate}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${renderMaintenanceBadge(
                        m.status
                      )}`}
                    >
                      {isPaidStatus(m.status) ? (
                        <CheckCircle2 size={12} />
                      ) : m.status === "Upcoming" || m.status === "Running" ? (
                        <Clock size={12} />
                      ) : (
                        <AlertCircle size={12} />
                      )}
                      {m.status}
                    </span>
                  </td>
                  <td className={`px-4 py-3 text-xs ${subTextCls}`}>
                    {formatPaidLog(m)}
                  </td>
                  <td className="px-4 py-3 text-right">{renderActionCell(m)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className={`text-2xl font-bold ${headingCls}`}>
            Society Maintenance
          </h2>
          <p className={`text-sm ${subTextCls}`}>
            Dwarkesh Grand • Unit {user?.unitNumber} • Monthly Dues & Payment
            Ledger
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMaintenanceData({ silent: true })}
          disabled={refreshing}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border self-start sm:self-auto disabled:opacity-50 ${
            darkMode
              ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
              : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
          }`}
          title="Refresh maintenance records"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Syncing..." : "Refresh"}
        </button>
      </div>

      {renderMaintenanceTable(
        currentYearMaintenance,
        `Society Maintenance • ${currentYear} (Jan – Dec)`,
        `Due 10th • Auto-Delayed from 11th • ${formatINR(
          DEFAULT_MAINTENANCE_AMOUNT
        )}`
      )}

      {prevYearDelayedUnpaid.length > 0 &&
        renderMaintenanceTable(
          prevYearDelayedUnpaid,
          `Previous Years Delayed / Unpaid Dues (${prevYearDelayedUnpaid.length})`,
          "Action Pending • Moves to History once Paid",
          true
        )}

      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History size={18} className="text-slate-400" />
            <h3 className={`text-lg font-bold ${headingCls}`}>
              Maintenance History
            </h3>
          </div>

          <select
            value={selectedArchiveYear}
            onChange={(e) => setSelectedArchiveYear(Number(e.target.value))}
            className={`border rounded-lg px-3 py-2 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 ${inputCls}`}
          >
            {archiveYearOptions.map((yr) => (
              <option key={yr} value={yr}>
                1 Jan {yr} - 31 Dec {yr}
              </option>
            ))}
          </select>
        </div>

        {renderMaintenanceTable(
          archiveYearMaintenance,
          `Archive • 1 Jan ${selectedArchiveYear} - 31 Dec ${selectedArchiveYear}`,
          "Read-only Ledger"
        )}
      </div>
    </div>
  );
}