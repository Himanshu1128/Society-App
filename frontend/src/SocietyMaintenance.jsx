import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, AlertCircle, Lock, History, Clock } from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:5000/api"
    : "https://society-app-mv1b.onrender.com/api");

const DEFAULT_MAINTENANCE_AMOUNT = 1750;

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

const formatINR = (amount) =>
  `₹${Number(amount ?? DEFAULT_MAINTENANCE_AMOUNT).toLocaleString("en-IN")}`;

const getNextMonthMeta = (baseDate = new Date()) => {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 10);
  const year = next.getFullYear();
  const monthName = MONTH_NAMES[next.getMonth()];
  return {
    year,
    month: `${monthName} ${year}`,
    dueDate: toDateKey(next),
  };
};

export default function SocietyMaintenance({ user, darkMode, showToast }) {
  const nowDate = useMemo(() => new Date(), []);
  const currentYear = nowDate.getFullYear();
  const nextMonthMeta = useMemo(() => getNextMonthMeta(nowDate), [nowDate]);

  const previousYearOptions = useMemo(
    () => [currentYear - 1, currentYear - 2],
    [currentYear]
  );

  const [selectedArchiveYear, setSelectedArchiveYear] = useState(
    currentYear - 1
  );
  const [currentYearMaintenance, setCurrentYearMaintenance] = useState([]);
  const [archiveYearMaintenance, setArchiveYearMaintenance] = useState([]);
  const [loadingMaintenance, setLoadingMaintenance] = useState(false);
  const [payingKey, setPayingKey] = useState(null);

  const cardCls = darkMode
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-800";
  const inputCls = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400 focus:ring-emerald-500"
    : "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:ring-emerald-500";
  const headingCls = darkMode ? "text-slate-100" : "text-slate-800";
  const subTextCls = darkMode ? "text-slate-400" : "text-slate-500";

  const unitParam = encodeURIComponent(String(user?.unitNumber || "").trim());

  const fetchMaintenanceData = async (archiveYear, silent = false) => {
    if (!user?.unitNumber) return;
    if (!silent) setLoadingMaintenance(true);
    try {
      const [currRes, nextRes, archRes, allRes] = await Promise.all([
        fetch(
          `${API_URL}/maintenance?unitNumber=${unitParam}&year=${currentYear}`
        ),
        nextMonthMeta.year !== currentYear
          ? fetch(
              `${API_URL}/maintenance?unitNumber=${unitParam}&year=${nextMonthMeta.year}`
            )
          : Promise.resolve(null),
        fetch(
          `${API_URL}/maintenance?unitNumber=${unitParam}&year=${archiveYear}`
        ),
        fetch(`${API_URL}/maintenance?unitNumber=${unitParam}`),
      ]);

      const currData = currRes.ok ? await currRes.json() : [];
      const nextData = nextRes && nextRes.ok ? await nextRes.json() : [];
      const archData = archRes.ok ? await archRes.json() : [];
      const allData = allRes.ok ? await allRes.json() : [];

      const currList = Array.isArray(currData)
        ? currData
        : currData?.records || [];
      const nextList = Array.isArray(nextData)
        ? nextData
        : nextData?.records || [];
      const archList = Array.isArray(archData)
        ? archData
        : archData?.records || [];
      const allList = Array.isArray(allData) ? allData : allData?.records || [];

      const baseCurr =
        currList.length > 0
          ? currList
          : allList.filter((m) => extractYear(m) === currentYear);

      const nextMonthDbRow = [...nextList, ...allList].find(
        (m) => m.month === nextMonthMeta.month
      );

      const mergedCurrentRows = nextMonthDbRow
        ? [...baseCurr, nextMonthDbRow].filter(
            (row, index, arr) =>
              arr.findIndex(
                (r) => (r._id || r.month) === (row._id || row.month)
              ) === index
          )
        : [
            ...baseCurr,
            {
              _id: `upcoming-${nextMonthMeta.dueDate}`,
              isVirtualUpcoming: true,
              month: nextMonthMeta.month,
              year: nextMonthMeta.year,
              amount: DEFAULT_MAINTENANCE_AMOUNT,
              dueDate: nextMonthMeta.dueDate,
              status: "Upcoming",
            },
          ];

      const finalArch =
        archList.length > 0
          ? archList
          : allList.filter((m) => extractYear(m) === Number(archiveYear));

      setCurrentYearMaintenance(mergedCurrentRows);
      setArchiveYearMaintenance(finalArch);
    } catch (err) {
      if (!silent && showToast) {
        showToast(
          err?.message || "Maintenance data load nahi ho paya.",
          "error"
        );
      }
    } finally {
      if (!silent) setLoadingMaintenance(false);
    }
  };

  useEffect(() => {
    if (user?.unitNumber) {
      fetchMaintenanceData(selectedArchiveYear);
    }
  }, [user?.unitNumber, selectedArchiveYear, currentYear, nextMonthMeta.month]);

  const handleMaintenancePay = async (item) => {
    const rowKey = item._id || item.month;
    if (payingKey) return;
    setPayingKey(rowKey);

    try {
      const isVirtual = Boolean(item.isVirtualUpcoming);
      const res = await fetch(
        isVirtual
          ? `${API_URL}/maintenance/pay-upcoming`
          : `${API_URL}/maintenance/${item._id}/pay`,
        {
          method: isVirtual ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: isVirtual
            ? JSON.stringify({
                unitNumber: user.unitNumber,
                ownerName: user.name,
                year: item.year,
                month: item.month,
                dueDate: item.dueDate,
                amount: Number(item.amount ?? DEFAULT_MAINTENANCE_AMOUNT),
              })
            : undefined,
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (showToast) {
          showToast(data.error || "Payment update fail ho gaya.", "error");
        }
        return;
      }

      await fetchMaintenanceData(selectedArchiveYear, true);
      if (showToast) {
        showToast(`${item.month} (${formatINR(item.amount)}) paid!`);
      }
    } catch {
      if (showToast) showToast("Server connect nahi ho pa raha.", "error");
    } finally {
      setPayingKey(null);
    }
  };

  const renderMaintenanceBadge = (status) => {
    if (status === "On Time" || status === "Early Pay") {
      return darkMode
        ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
        : "bg-emerald-50 text-emerald-800 border-emerald-200";
    }
    if (status === "Delayed Paid") {
      return darkMode
        ? "bg-blue-950/70 text-blue-300 border-blue-800"
        : "bg-blue-50 text-blue-800 border-blue-200";
    }
    if (status === "Delayed") {
      return darkMode
        ? "bg-red-950/60 text-red-300 border-red-800"
        : "bg-red-50 text-red-700 border-red-200";
    }
    return darkMode
      ? "bg-amber-950/60 text-amber-300 border-amber-800"
      : "bg-amber-50 text-amber-800 border-amber-200";
  };

  const renderMaintenanceTable = (rows, title, subtitle) => (
    <div className={`rounded-xl border overflow-hidden ${cardCls}`}>
      <div
        className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${
          darkMode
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
                <th className="px-4 py-3 text-right">Action / Receipt</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                darkMode ? "divide-slate-800" : "divide-slate-100"
              }`}
            >
              {rows.map((m) => {
                const rowKey = m._id || m.month;
                const isPaid =
                  m.status === "On Time" ||
                  m.status === "Early Pay" ||
                  m.status === "Delayed Paid";
                const canPayNow = m.status === "Delayed" || m.status === "Upcoming";

                return (
                  <tr
                    key={rowKey}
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
                        {isPaid ? (
                          <CheckCircle2 size={12} />
                        ) : m.status === "Upcoming" ? (
                          <Clock size={12} />
                        ) : (
                          <AlertCircle size={12} />
                        )}
                        {m.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isPaid ? (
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
                      ) : canPayNow ? (
                        <button
                          type="button"
                          disabled={payingKey === rowKey}
                          onClick={() => handleMaintenancePay(m)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white"
                        >
                          {payingKey === rowKey
                            ? "Paying..."
                            : `Pay ${formatINR(m.amount)}`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-not-allowed opacity-50 ${
                            darkMode
                              ? "bg-slate-800 border-slate-700 text-slate-400"
                              : "bg-slate-100 border-slate-300 text-slate-500"
                          }`}
                        >
                          Pay
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-5xl space-y-6">
      <div>
        <h2 className={`text-2xl font-bold ${headingCls}`}>
          Society Maintenance
        </h2>
        <p className={`text-sm ${subTextCls}`}>
          Dwarkesh Grand • Unit {user?.unitNumber} • Monthly Dues & Payment
          Ledger
        </p>
      </div>

      {renderMaintenanceTable(
        currentYearMaintenance,
        `Society Maintenance • ${currentYear} (Current Year)`,
        `Standard Rate: ${formatINR(DEFAULT_MAINTENANCE_AMOUNT)}`
      )}

      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History size={18} className="text-slate-400" />
            <h3 className={`text-lg font-bold ${headingCls}`}>
              Previous Years Maintenance
            </h3>
          </div>

          <select
            value={selectedArchiveYear}
            onChange={(e) => setSelectedArchiveYear(Number(e.target.value))}
            className={`border rounded-lg px-3 py-2 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 ${inputCls}`}
          >
            {previousYearOptions.map((yr) => (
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