import { useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Calendar,
  MapPin,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Trash2,
  RotateCcw,
  Plus,
  History,
  XCircle,
  X,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:5000/api"
    : "https://society-app-mv1b.onrender.com/api");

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

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HISTORY_PER_PAGE = 10;
const MAX_CLUB_CAPACITY = 4;
const LOGS_REFRESH_INTERVAL_MS = 45000;
const SUBTAB_STORAGE_KEY = "clubhouse_subTab";

const formatDateTime = (ts) => {
  if (!ts) return "—";
  return new Date(ts).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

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

const toCalendarKey = (year, monthIndex, day) => {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
};

const flattenClubhouseLogs = (docs) => {
  if (!Array.isArray(docs)) return [];
  const rows = [];
  docs.forEach((doc) => {
    const docDate = normalizeDateKey(doc.date);
    if (Array.isArray(doc.persons) && doc.persons.length > 0) {
      doc.persons.forEach((p, idx) => {
        rows.push({
          id: p._id || `${doc._id}-${idx}`,
          logId: doc._id,
          unitNumber: doc.unitNumber,
          date: normalizeDateKey(p.date) || docDate,
          memberName: p.name,
          relation: p.relation || "Family",
          zone: p.zone || "Clubhouse Lounge",
          entryTime: p.entryTime,
          exitTime: p.exitTime || null,
        });
      });
    } else if (doc.memberName) {
      rows.push({
        id: doc._id,
        logId: doc._id,
        unitNumber: doc.unitNumber,
        date: docDate,
        memberName: doc.memberName,
        relation: doc.relation || "Family",
        zone: doc.zone || "Clubhouse Lounge",
        entryTime: doc.entryTime,
        exitTime: doc.exitTime || null,
      });
    }
  });
  return rows;
};

const getInitialSubTab = (initialTab) => {
  try {
    const saved = sessionStorage.getItem(SUBTAB_STORAGE_KEY);
    if (saved === "logs" || saved === "booking") {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return initialTab === "booking" ? "booking" : "logs";
};

export default function Clubhouse({
  user,
  darkMode,
  showToast,
  initialTab = "logs",
}) {
  const [subTab, setSubTab] = useState(() => getInitialSubTab(initialTab)); // "logs" | "booking"
  const lastInitialTabRef = useRef(initialTab);

  // Sync only when parent explicitly switches initialTab prop (not on page refresh)
  useEffect(() => {
    if (
      (initialTab === "logs" || initialTab === "booking") &&
      initialTab !== lastInitialTabRef.current
    ) {
      lastInitialTabRef.current = initialTab;
      setSubTab(initialTab);
    }
  }, [initialTab]);

  // Persist active subTab so page refresh stays on the same tab
  useEffect(() => {
    try {
      sessionStorage.setItem(SUBTAB_STORAGE_KEY, subTab);
    } catch {
      // ignore storage errors
    }
  }, [subTab]);

  const [nowDate, setNowDate] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNowDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const todayKey = toDateKey(nowDate);
  const yesterday = new Date(nowDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);

  // 1. Logs state (from MongoDB clubhouse_logs)
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [capacityPopupOpen, setCapacityPopupOpen] = useState(false);
  const [logDateInput, setLogDateInput] = useState("");
  const [appliedLogDate, setAppliedLogDate] = useState("");
  const resetTimerRef = useRef(null);

  // 2. Bookings state (from MongoDB clubhouse_bookings)
  const [viewYear, setViewYear] = useState(nowDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(nowDate.getMonth());
  const [bookedDates, setBookedDates] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const [replaceModalOpen, setReplaceModalOpen] = useState(false);
  const [cancelTargetBooking, setCancelTargetBooking] = useState(null);
  const [forceOpenForm, setForceOpenForm] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);

  const [selectedDate, setSelectedDate] = useState("");
  const [eventType, setEventType] = useState("Birthday Party");
  const [guests, setGuests] = useState("");
  const [timeSlot, setTimeSlot] = useState("Evening (6 PM – 11 PM)");
  const [bookingNotes, setBookingNotes] = useState("");

  const cardCls = darkMode
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-800";
  const inputCls = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400 focus:ring-emerald-500"
    : "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:ring-emerald-500";
  const headingCls = darkMode ? "text-slate-100" : "text-slate-800";
  const subTextCls = darkMode ? "text-slate-400" : "text-slate-500";

  const unitParam = encodeURIComponent(String(user?.unitNumber || "").trim());

  const fetchClubhouseLogs = async (silent = false) => {
    if (!user?.unitNumber) return;
    if (!silent) setLoadingLogs(true);
    try {
      const res = await fetch(
        `${API_URL}/clubhouse/logs?unitNumber=${unitParam}`
      );
      if (!res.ok) throw new Error(`Logs API error (${res.status})`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.logs || [];
      setLogs(flattenClubhouseLogs(list));
    } catch (err) {
      if (!silent && showToast) {
        showToast(err?.message || "Clubhouse logs load nahi ho paye.", "error");
      }
    } finally {
      if (!silent) setLoadingLogs(false);
    }
  };

  const fetchClubhouseBookings = async (silent = false) => {
    if (!user?.unitNumber) return;
    if (!silent) setLoadingBookings(true);
    try {
      const [bookingsRes, datesRes] = await Promise.all([
        fetch(`${API_URL}/clubhouse/bookings?unitNumber=${unitParam}`),
        fetch(`${API_URL}/clubhouse/booked-dates`),
      ]);
      if (!bookingsRes.ok) {
        throw new Error(`Bookings API error (${bookingsRes.status})`);
      }
      const bookingsData = await bookingsRes.json();
      const datesData = datesRes.ok ? await datesRes.json() : [];

      const list = Array.isArray(bookingsData)
        ? bookingsData
        : bookingsData?.bookings || [];
      const normalizedBookings = list.map((b) => ({
        ...b,
        eventDate: normalizeDateKey(b.eventDate),
      }));

      setBookings(normalizedBookings);
      setBookedDates(
        Array.isArray(datesData)
          ? datesData.map(normalizeDateKey).filter(Boolean)
          : []
      );
    } catch (err) {
      if (!silent && showToast) {
        showToast(
          err?.message || "Clubhouse bookings load nahi ho payi.",
          "error"
        );
      }
    } finally {
      if (!silent) setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (!user?.unitNumber) return;
    if (subTab === "logs") {
      fetchClubhouseLogs();
    } else if (subTab === "booking") {
      fetchClubhouseBookings();
    }
  }, [user?.unitNumber, subTab]);

  // Auto-refresh current-day Entry/Exit logs every 45 seconds
  useEffect(() => {
    if (!user?.unitNumber || subTab !== "logs") return;
    const interval = setInterval(() => {
      fetchClubhouseLogs(true);
    }, LOGS_REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [user?.unitNumber, subTab]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  // Current day logs (upar)
  const currentDayLogs = useMemo(
    () => logs.filter((item) => item.date === todayKey),
    [logs, todayKey]
  );

  const insideCount = useMemo(
    () => currentDayLogs.filter((l) => !l.exitTime).length,
    [currentDayLogs]
  );

  // History logs (current day strictly excluded)
  const historyFilteredLogs = useMemo(() => {
    const pastLogs = logs.filter((item) => item.date && item.date !== todayKey);
    if (!appliedLogDate) return pastLogs;
    return pastLogs.filter((item) => item.date === appliedLogDate);
  }, [logs, appliedLogDate, todayKey]);

  const scheduleHistoryReset = () => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      setAppliedLogDate("");
      setLogDateInput("");
      if (showToast) {
        showToast("History date filter 2 min baad reset ho gaya.");
      }
    }, 120000);
  };

  const handleLogDateChange = (value) => {
    if (value && value >= todayKey) {
      if (showToast) {
        showToast(
          "Current date history mein allowed nahi hai. Pichli date chunein.",
          "error"
        );
      }
      return;
    }
    setLogDateInput(value);
  };

  const handleLogFilterSubmit = (e) => {
    e.preventDefault();
    if (logDateInput && logDateInput >= todayKey) {
      if (showToast) {
        showToast(
          "Current date history mein show nahi hogi. Pichli date chunein.",
          "error"
        );
      }
      return;
    }
    setAppliedLogDate(logDateInput);
    scheduleHistoryReset();
  };

  const handleLogFilterReset = () => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setLogDateInput("");
    setAppliedLogDate("");
  };

  // Bookings split
  const { recentBookings, historyBookings } = useMemo(() => {
    const sorted = [...bookings].sort(
      (a, b) =>
        new Date(b.requestedAt || b.createdAt || 0).getTime() -
        new Date(a.requestedAt || a.createdAt || 0).getTime()
    );
    const recent = [];
    const history = [];

    sorted.forEach((b) => {
      const eventDateKey = normalizeDateKey(b.eventDate);
      if (b.status === "Rejected" || b.status === "Cancelled") {
        history.push(b);
      } else if (b.status === "Requested") {
        recent.push(b);
      } else {
        const isNextDayAfterEvent = eventDateKey && eventDateKey < todayKey;
        if (isNextDayAfterEvent) {
          history.push(b);
        } else {
          recent.push(b);
        }
      }
    });

    return { recentBookings: recent, historyBookings: history };
  }, [bookings, todayKey]);

  const activeBlockingBooking = useMemo(
    () =>
      recentBookings.find(
        (b) => b.status === "Requested" || b.status === "Booked"
      ) || null,
    [recentBookings]
  );

  const shouldShowForm = !activeBlockingBooking || forceOpenForm;

  const totalHistoryPages = Math.max(
    1,
    Math.ceil(historyBookings.length / HISTORY_PER_PAGE)
  );
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const historyStartIdx = (safeHistoryPage - 1) * HISTORY_PER_PAGE;
  const paginatedHistory = historyBookings.slice(
    historyStartIdx,
    historyStartIdx + HISTORY_PER_PAGE
  );

  // Calendar calculation
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDateClick = (dateKey, isBooked) => {
    if (isBooked) {
      if (showToast) {
        showToast(
          "Yeh date pehle se booked hai. Kripya green date chunein.",
          "error"
        );
      }
      return;
    }
    setSelectedDate((prev) => (prev === dateKey ? "" : dateKey));
  };

  const handleOpenNewBookingCard = () => {
    if (activeBlockingBooking) {
      setReplaceModalOpen(true);
    } else {
      setForceOpenForm(true);
    }
  };

  const cancelBookingInDb = async (bookingId) => {
    const res = await fetch(`${API_URL}/clubhouse/bookings/${bookingId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Cancelled" }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Booking cancel nahi ho payi.");
    }
    await fetchClubhouseBookings(true);
  };

  const handleConfirmReplaceAndNew = async () => {
    if (!activeBlockingBooking) return;
    try {
      await cancelBookingInDb(activeBlockingBooking._id);
      setReplaceModalOpen(false);
      setSelectedDate("");
      setGuests("");
      setBookingNotes("");
      setForceOpenForm(true);
      if (showToast) {
        showToast(
          "Purani booking cancel hokar history mein save ho gayi. Ab nayi booking karein."
        );
      }
    } catch (e) {
      if (showToast) showToast(e.message, "error");
    }
  };

  const handleConfirmCancelSingleBooking = async () => {
    if (!cancelTargetBooking) return;
    try {
      await cancelBookingInDb(cancelTargetBooking._id);
      setCancelTargetBooking(null);
      setForceOpenForm(false);
      if (showToast) {
        showToast("Booking cancel ho gayi aur history mein save ho gayi.");
      }
    } catch (e) {
      if (showToast) showToast(e.message, "error");
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (submittingBooking) return;

    if (activeBlockingBooking) {
      setReplaceModalOpen(true);
      return;
    }
    if (!selectedDate) {
      if (showToast) {
        showToast(
          "Pehle calendar se ek available (green) date select karein.",
          "error"
        );
      }
      return;
    }

    setSubmittingBooking(true);
    try {
      const res = await fetch(`${API_URL}/clubhouse/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitNumber: user.unitNumber,
          ownerName: user.name,
          ownerPhone: user.phone || "",
          eventType,
          guests: Number(guests) || 1,
          eventDate: selectedDate,
          timeSlot,
          notes: bookingNotes.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (showToast) {
          showToast(
            data.error || "Booking request submit nahi ho payi.",
            "error"
          );
        }
        return;
      }

      setSelectedDate("");
      setGuests("");
      setBookingNotes("");
      setForceOpenForm(false);
      await fetchClubhouseBookings(true);

      if (showToast) {
        showToast("Booking request submit ho gayi! Status: Requested.");
      }
    } catch {
      if (showToast) showToast("Server connect nahi ho pa raha.", "error");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const renderBookingStatusBadge = (status) => {
    if (status === "Booked") {
      return darkMode
        ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
        : "bg-emerald-50 text-emerald-800 border-emerald-200";
    }
    if (status === "Rejected" || status === "Cancelled") {
      return darkMode
        ? "bg-red-950/70 text-red-300 border-red-800"
        : "bg-red-50 text-red-700 border-red-200";
    }
    return darkMode
      ? "bg-amber-950/70 text-amber-300 border-amber-800"
      : "bg-amber-50 text-amber-800 border-amber-200";
  };

  const renderBookingCard = (b, isHistory = false) => {
    const canOwnerCancel = b.status === "Requested" || b.status === "Booked";

    return (
      <div
        key={b._id}
        className={`rounded-xl border p-4 space-y-2.5 ${cardCls} ${
          isHistory ? "opacity-90" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className={`font-bold text-sm ${headingCls}`}>{b.eventType}</p>
            <p className={`text-xs ${subTextCls}`}>
              Function Date:{" "}
              <strong className={headingCls}>{b.eventDate}</strong> •{" "}
              {b.timeSlot} • Guests: {b.guests}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${renderBookingStatusBadge(
                b.status
              )}`}
            >
              {b.status}
            </span>

            {canOwnerCancel && (
              <button
                type="button"
                onClick={() => setCancelTargetBooking(b)}
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border transition ${
                  darkMode
                    ? "border-red-800 text-red-300 hover:bg-red-950/70"
                    : "border-red-200 text-red-700 hover:bg-red-50"
                }`}
                title="Cancel booking"
              >
                <Trash2 size={13} /> Cancel
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          <div
            className={`rounded-lg px-3 py-2 border ${
              darkMode
                ? "bg-slate-800/60 border-slate-700"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <span className={subTextCls}>Requested On: </span>
            <strong className={headingCls}>
              {formatDateTime(b.requestedAt)}
            </strong>
          </div>

          {b.status === "Booked" && b.confirmedAt && (
            <div
              className={`rounded-lg px-3 py-2 border ${
                darkMode
                  ? "bg-emerald-950/40 border-emerald-800 text-emerald-200"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              <span>Confirmed On: </span>
              <strong>{formatDateTime(b.confirmedAt)}</strong>
            </div>
          )}

          {b.status === "Rejected" && b.rejectedAt && (
            <div
              className={`rounded-lg px-3 py-2 border ${
                darkMode
                  ? "bg-red-950/40 border-red-800 text-red-200"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              <span>Rejected On: </span>
              <strong>{formatDateTime(b.rejectedAt)}</strong>
            </div>
          )}

          {b.status === "Cancelled" && b.cancelledAt && (
            <div
              className={`rounded-lg px-3 py-2 border ${
                darkMode
                  ? "bg-red-950/40 border-red-800 text-red-200"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              <span>Cancelled On: </span>
              <strong>{formatDateTime(b.cancelledAt)}</strong>
            </div>
          )}
        </div>

        {b.status === "Rejected" && b.rejectionReason && (
          <p
            className={`text-xs flex items-start gap-1.5 rounded-lg px-3 py-2 border ${
              darkMode
                ? "bg-red-950/30 border-red-900/70 text-red-300"
                : "bg-red-50/70 border-red-200 text-red-800"
            }`}
          >
            <XCircle size={14} className="shrink-0 mt-0.5" />
            <span>
              <strong>Reason:</strong> {b.rejectionReason}
            </span>
          </p>
        )}

        {b.notes && <p className={`text-xs ${subTextCls}`}>Notes: {b.notes}</p>}
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className={`text-2xl font-bold ${headingCls}`}>Clubhouse</h2>
          <p className={`text-sm ${subTextCls}`}>
            Dwarkesh Grand • Unit {user?.unitNumber} • Entry/Exit Logs & Booking
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1.5 rounded-full border self-start sm:self-auto ${
            darkMode
              ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
              : "bg-emerald-50 text-emerald-800 border-emerald-200"
          }`}
        >
          {insideCount}/{MAX_CLUB_CAPACITY} Members Inside Today
        </span>
      </div>

      {/* Sub-category Tabs */}
      <div
        className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${
          darkMode
            ? "bg-slate-900 border-slate-800"
            : "bg-slate-100 border-slate-200"
        }`}
      >
        <button
          type="button"
          onClick={() => setSubTab("logs")}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-medium transition ${
            subTab === "logs"
              ? "bg-emerald-700 text-white shadow-sm"
              : darkMode
              ? "text-slate-300 hover:bg-slate-800"
              : "text-slate-600 hover:bg-white/70"
          }`}
        >
          <Clock size={16} />
          <span className="truncate">Entry/Exit Log</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("booking")}
          className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-medium transition ${
            subTab === "booking"
              ? "bg-emerald-700 text-white shadow-sm"
              : darkMode
              ? "text-slate-300 hover:bg-slate-800"
              : "text-slate-600 hover:bg-white/70"
          }`}
        >
          <Calendar size={16} />
          <span className="truncate">Clubhouse Booking</span>
        </button>
      </div>

      {/* ===== 1. ENTRY / EXIT LOG ===== */}
      {subTab === "logs" && (
        <div className="space-y-6">
          <div className={`rounded-xl border overflow-hidden ${cardCls}`}>
            <div
              className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${
                darkMode
                  ? "bg-slate-800/70 border-slate-800 text-slate-300"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <span>Current Day Logs ({todayKey}) • Auto-refreshes 45s</span>
              <span>
                Inside: {insideCount}/{MAX_CLUB_CAPACITY}
              </span>
            </div>

            {loadingLogs ? (
              <p className={`p-5 text-sm ${subTextCls}`}>Loading...</p>
            ) : currentDayLogs.length === 0 ? (
              <p className={`p-5 text-sm ${subTextCls}`}>
                Aaj ki koi entry/exit log nahi hai.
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
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Location / Area</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Entry Time</th>
                      <th className="px-4 py-3">Exit Time</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody
                    className={`divide-y ${
                      darkMode ? "divide-slate-800" : "divide-slate-100"
                    }`}
                  >
                    {currentDayLogs.map((log) => {
                      const isInside = !log.exitTime;
                      return (
                        <tr
                          key={log.id}
                          className={
                            darkMode
                              ? "hover:bg-slate-800/40"
                              : "hover:bg-slate-50"
                          }
                        >
                          <td className="px-4 py-3">
                            <p className={`font-semibold ${headingCls}`}>
                              {log.memberName}
                            </p>
                            <p className={`text-xs ${subTextCls}`}>
                              {log.relation}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 text-xs font-medium">
                              <MapPin size={13} className="text-emerald-500" />
                              {log.zone}
                            </span>
                          </td>
                          <td className={`px-4 py-3 text-xs ${subTextCls}`}>
                            {log.date}
                          </td>
                          <td className="px-4 py-3 text-xs font-medium">
                            {log.entryTime}
                          </td>
                          <td className={`px-4 py-3 text-xs ${subTextCls}`}>
                            {log.exitTime || "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                isInside
                                  ? darkMode
                                    ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
                                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : darkMode
                                  ? "bg-slate-800 text-slate-300 border-slate-700"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {isInside ? "Inside" : "Exited"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History size={18} className="text-slate-400" />
                <h3 className={`text-lg font-bold ${headingCls}`}>
                  History Log
                </h3>
              </div>
              {appliedLogDate && (
                <span className={`text-xs ${subTextCls}`}>
                  Filter: <strong>{appliedLogDate}</strong> (auto-resets in 2
                  min)
                </span>
              )}
            </div>

            <form
              onSubmit={handleLogFilterSubmit}
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-end gap-3 ${cardCls}`}
            >
              <div className="flex-1">
                <label className="block text-xs font-semibold mb-1">
                  History Log Date (Current date blocked)
                </label>
                <input
                  type="date"
                  max={yesterdayKey}
                  value={logDateInput}
                  onChange={(e) => handleLogDateChange(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
                >
                  Submit
                </button>
                {appliedLogDate && (
                  <button
                    type="button"
                    onClick={handleLogFilterReset}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm border ${
                      darkMode
                        ? "border-slate-700 hover:bg-slate-800"
                        : "border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                )}
              </div>
            </form>

            <div className={`rounded-xl border overflow-hidden ${cardCls}`}>
              {historyFilteredLogs.length === 0 ? (
                <p className={`p-5 text-sm ${subTextCls}`}>
                  Is date ka koi history log nahi mila.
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
                        <th className="px-4 py-3">Member</th>
                        <th className="px-4 py-3">Location / Area</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Entry Time</th>
                        <th className="px-4 py-3">Exit Time</th>
                        <th className="px-4 py-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody
                      className={`divide-y ${
                        darkMode ? "divide-slate-800" : "divide-slate-100"
                      }`}
                    >
                      {historyFilteredLogs.map((log) => {
                        const isInside = !log.exitTime;
                        return (
                          <tr
                            key={log.id}
                            className={
                              darkMode
                                ? "hover:bg-slate-800/40"
                                : "hover:bg-slate-50"
                            }
                          >
                            <td className="px-4 py-3">
                              <p className={`font-semibold ${headingCls}`}>
                                {log.memberName}
                              </p>
                              <p className={`text-xs ${subTextCls}`}>
                                {log.relation}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center gap-1 text-xs font-medium">
                                <MapPin
                                  size={13}
                                  className="text-emerald-500"
                                />
                                {log.zone}
                              </span>
                            </td>
                            <td className={`px-4 py-3 text-xs ${subTextCls}`}>
                              {log.date}
                            </td>
                            <td className="px-4 py-3 text-xs font-medium">
                              {log.entryTime}
                            </td>
                            <td className={`px-4 py-3 text-xs ${subTextCls}`}>
                              {log.exitTime || "—"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                  isInside
                                    ? darkMode
                                      ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
                                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                                    : darkMode
                                    ? "bg-slate-800 text-slate-300 border-slate-700"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                {isInside ? "Inside" : "Exited"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== 2. CLUBHOUSE BOOKING ===== */}
      {subTab === "booking" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className={`rounded-xl border p-5 space-y-4 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h3 className={`font-bold text-base ${headingCls}`}>
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrevMonth}
                    className={`p-1.5 rounded-lg border ${
                      darkMode
                        ? "border-slate-700 hover:bg-slate-800"
                        : "border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={goNextMonth}
                    className={`p-1.5 rounded-lg border ${
                      darkMode
                        ? "border-slate-700 hover:bg-slate-800"
                        : "border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-red-500 inline-block" />
                  Booked
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-blue-600 inline-block" />
                  Selected (click again to deselect)
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold">
                {WEEK_DAYS.map((d) => (
                  <div key={d} className={subTextCls}>
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                  <div key={`empty-${idx}`} />
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const dateKey = toCalendarKey(viewYear, viewMonth, day);
                  const isBooked = bookedDates.includes(dateKey);
                  const isSelected = selectedDate === dateKey;

                  let dayClass = "";
                  if (isSelected) {
                    dayClass =
                      "bg-blue-600 text-white border-blue-700 ring-2 ring-blue-400/50 font-bold";
                  } else if (isBooked) {
                    dayClass = darkMode
                      ? "bg-red-900/70 text-red-200 border-red-700 cursor-not-allowed"
                      : "bg-red-100 text-red-800 border-red-300 cursor-not-allowed";
                  } else {
                    dayClass = darkMode
                      ? "bg-emerald-950/70 text-emerald-300 border-emerald-800 hover:bg-emerald-900"
                      : "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100";
                  }

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => handleDateClick(dateKey, isBooked)}
                      className={`h-10 rounded-lg border text-xs font-medium transition flex items-center justify-center ${dayClass}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            {shouldShowForm ? (
              <form
                onSubmit={handleBookingSubmit}
                className={`rounded-xl border p-5 space-y-4 ${cardCls}`}
              >
                <div>
                  <h3 className={`font-bold text-base ${headingCls}`}>
                    Book Clubhouse for Party
                  </h3>
                  <p className={`text-xs ${subTextCls}`}>
                    Available (green) date select karein. Same date par dobara
                    click karne par deselect ho jayegi.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Selected Date
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={selectedDate}
                    placeholder="Calendar se date chunein..."
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ${inputCls}`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Event Type
                    </label>
                    <select
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                    >
                      <option>Birthday Party</option>
                      <option>Anniversary</option>
                      <option>Family Get-together</option>
                      <option>Festival Celebration</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Expected Guests
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      placeholder="e.g. 50"
                      required
                      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Time Slot
                  </label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                  >
                    <option>Morning (8 AM – 1 PM)</option>
                    <option>Afternoon (1 PM – 6 PM)</option>
                    <option>Evening (6 PM – 11 PM)</option>
                    <option>Full Day (8 AM – 11 PM)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    placeholder="Decoration, catering ya koi special requirement..."
                    className={`w-full border rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 ${inputCls}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!selectedDate || submittingBooking}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg text-sm transition"
                >
                  {submittingBooking
                    ? "Submitting..."
                    : "Submit Booking Request"}
                </button>
              </form>
            ) : (
              <div
                className={`rounded-xl border p-6 flex flex-col items-start justify-between gap-4 ${cardCls}`}
              >
                <div className="space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${renderBookingStatusBadge(
                      activeBlockingBooking.status
                    )}`}
                  >
                    <CheckCircle2 size={14} /> Active Booking:{" "}
                    {activeBlockingBooking.status}
                  </span>
                  <h3 className={`font-bold text-base ${headingCls}`}>
                    {activeBlockingBooking.eventType} (
                    {activeBlockingBooking.eventDate})
                  </h3>
                  <p className={`text-xs ${subTextCls}`}>
                    Recent bookings mein aapki booking active hai. Nayi booking
                    ke liye pehle ise cancel karna hoga.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenNewBookingCard}
                  className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
                >
                  <Plus size={16} /> New Booking Request
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className={`text-lg font-bold ${headingCls}`}>
              Recent Bookings ({recentBookings.length})
            </h3>
            {loadingBookings ? (
              <p
                className={`p-4 rounded-xl border text-sm ${cardCls} ${subTextCls}`}
              >
                Loading...
              </p>
            ) : recentBookings.length === 0 ? (
              <p
                className={`p-4 rounded-xl border text-sm ${cardCls} ${subTextCls}`}
              >
                Koi active/recent booking nahi hai.
              </p>
            ) : (
              <div className="space-y-3">
                {recentBookings.map((b) => renderBookingCard(b, false))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History size={18} className="text-slate-400" />
                <h3 className={`text-lg font-bold ${headingCls}`}>
                  Booking History ({historyBookings.length})
                </h3>
              </div>
              {historyBookings.length > 0 && (
                <span className={`text-xs ${subTextCls}`}>
                  Showing {historyStartIdx + 1}–
                  {Math.min(
                    historyStartIdx + HISTORY_PER_PAGE,
                    historyBookings.length
                  )}{" "}
                  of {historyBookings.length}
                </span>
              )}
            </div>

            {paginatedHistory.length === 0 ? (
              <p
                className={`p-4 rounded-xl border text-sm ${cardCls} ${subTextCls}`}
              >
                Koi past, rejected ya cancelled booking history nahi hai.
              </p>
            ) : (
              <>
                <div className="space-y-3">
                  {paginatedHistory.map((b) => renderBookingCard(b, true))}
                </div>

                {totalHistoryPages > 1 && (
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      disabled={safeHistoryPage === 1}
                      className={`px-3 py-1.5 text-xs font-medium border rounded-lg disabled:opacity-40 disabled:cursor-not-allowed ${
                        darkMode
                          ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Previous
                    </button>
                    <span className={`text-xs font-semibold px-2 ${headingCls}`}>
                      Page {safeHistoryPage} of {totalHistoryPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setHistoryPage((p) =>
                          Math.min(totalHistoryPages, p + 1)
                        )
                      }
                      disabled={safeHistoryPage === totalHistoryPages}
                      className={`px-3 py-1.5 text-xs font-medium border rounded-lg disabled:opacity-40 disabled:cursor-not-allowed ${
                        darkMode
                          ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {capacityPopupOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div
            className={`rounded-xl p-5 w-full max-w-sm shadow-2xl border space-y-4 ${cardCls}`}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className={`font-bold text-base ${headingCls}`}>
                Clubhouse Limit Reached
              </h3>
              <button
                type="button"
                onClick={() => setCapacityPopupOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            <p className={`text-sm ${subTextCls}`}>
              <strong>4 person already in club</strong> (per-day limit 4 person
              at a time as per rule). Nayi entry abhi allow nahi hai.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setCapacityPopupOpen(false)}
                className="px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {replaceModalOpen && activeBlockingBooking && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div
            className={`rounded-xl p-5 w-full max-w-sm shadow-2xl border space-y-4 ${cardCls}`}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className={`font-bold text-base ${headingCls}`}>
                Cancel Existing Booking First
              </h3>
              <button
                type="button"
                onClick={() => setReplaceModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            <p className={`text-sm ${subTextCls}`}>
              Recent bookings mein aapki{" "}
              <strong>{activeBlockingBooking.status}</strong> booking (
              <strong>{activeBlockingBooking.eventDate}</strong>) active hai.
              Nayi booking ke liye pehle ise cancel karna hoga — cancel karke
              history mein save karein?
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplaceModalOpen(false)}
                className={`px-4 py-2 text-sm rounded-lg border ${
                  darkMode
                    ? "border-slate-700 hover:bg-slate-800"
                    : "border-slate-300 hover:bg-slate-100"
                }`}
              >
                No
              </button>
              <button
                type="button"
                onClick={handleConfirmReplaceAndNew}
                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold"
              >
                Yes, Cancel & New
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelTargetBooking && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div
            className={`rounded-xl p-5 w-full max-w-sm shadow-2xl border space-y-4 ${cardCls}`}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className={`font-bold text-base ${headingCls}`}>
                Cancel Booking?
              </h3>
              <button
                type="button"
                onClick={() => setCancelTargetBooking(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            <p className={`text-sm ${subTextCls}`}>
              Kya aap <strong>{cancelTargetBooking.eventType}</strong> (
              <strong>{cancelTargetBooking.eventDate}</strong> •{" "}
              {cancelTargetBooking.status}) cancel karna chahte hain? Yeh log
              history mein save ho jayega.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTargetBooking(null)}
                className={`px-4 py-2 text-sm rounded-lg border ${
                  darkMode
                    ? "border-slate-700 hover:bg-slate-800"
                    : "border-slate-300 hover:bg-slate-100"
                }`}
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelSingleBooking}
                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}