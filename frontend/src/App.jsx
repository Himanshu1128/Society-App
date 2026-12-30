import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Clubhouse from "./Club-House.jsx";
import SocietyMaintenance from "./SocietyMaintenance.jsx";
import {
  Home,
  Building2,
  Search,
  Menu,
  X,
  Edit3,
  LogOut,
  AlertCircle,
  Users,
  Phone,
  ShieldCheck,
  User,
  Plus,
  Wrench,
  CheckCircle2,
  Eye,
  Sparkles,
  MessageSquare,
  Moon,
  Sun,
  Upload,
  FileText,
  RefreshCw,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:5000/api"
    : "https://society-app-mv1b.onrender.com/api");

const ITEMS_PER_PAGE = 20;
const COMPLAINT_MAX_CHARS = 200;
const FEEDBACK_MAX_CHARS = 50;

function RupeeReceiptIcon({ size = 18, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M9 7h6" />
      <path d="M9 10h6" />
      <path d="M9 7c2.2 0 3.5 1.1 3.5 2.7S11.2 12.2 9 12.2L14 18" />
    </svg>
  );
}

function DwarkeshLogo({ dark = false }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
          dark ? "bg-emerald-600" : "bg-emerald-700"
        }`}
      >
        <svg
          viewBox="0 0 40 40"
          className="w-7 h-7"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M8 32V16L20 7L32 16V32"
            stroke="#FDE68A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="14" y="20" width="5" height="12" rx="1" fill="#FFFFFF" />
          <rect x="21" y="20" width="5" height="12" rx="1" fill="#A7F3D0" />
          <circle cx="20" cy="14" r="2.2" fill="#FDE68A" />
        </svg>
      </div>
      <div className="leading-tight">
        <h1
          className={`font-bold text-base tracking-wide ${
            dark ? "text-white" : "text-emerald-900"
          }`}
        >
          Dwarkesh Grand
        </h1>
        <p
          className={`text-[11px] ${
            dark ? "text-emerald-200" : "text-slate-500"
          }`}
        >
          Fatehabad Road, Kundol, 283111
        </p>
      </div>
    </div>
  );
}

function AnimatedWaitBanner({ dark = false, text = "Waking up server..." }) {
  return (
    <div
      className={`rounded-xl border p-3 space-y-2 ${
        dark
          ? "bg-slate-800/70 border-slate-700 text-slate-300"
          : "bg-emerald-50/70 border-emerald-200 text-emerald-900"
      }`}
    >
      <div className="flex items-center justify-between text-xs font-medium">
        <span>{text}</span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.2s]" />
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.1s]" />
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
        </span>
      </div>
      <div
        className={`h-1.5 w-full rounded-full overflow-hidden ${
          dark ? "bg-slate-700" : "bg-emerald-100"
        }`}
      >
        <div className="h-full w-1/2 rounded-full bg-emerald-600 animate-pulse" />
      </div>
    </div>
  );
}

const formatOccupancy = (status) => {
  if (status === "owner_residing") return "Owner Residing";
  if (status === "rented") return "Rented";
  if (status === "vacant") return "Vacant";
  return "Not Set";
};

const getOccupancyNote = (status) => {
  if (status === "owner_residing") return "Owner family is residing";
  if (status === "rented") return "Rentals / Tenants are residing";
  if (status === "vacant") return "Currently unoccupied";
  return "Status not updated";
};

const clampChars = (value, max) => Array.from(value).slice(0, max).join("");

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem("society_theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("society_theme", darkMode ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const occupancyBadgeClass = (status) => {
    if (status === "owner_residing" || status === "rented") {
      return darkMode
        ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
        : "bg-emerald-50 text-emerald-800 border-emerald-200";
    }
    if (status === "vacant") {
      return darkMode
        ? "bg-red-950/60 text-red-300 border-red-800"
        : "bg-red-50 text-red-700 border-red-200";
    }
    return darkMode
      ? "bg-slate-800 text-slate-300 border-slate-700"
      : "bg-slate-100 text-slate-600 border-slate-200";
  };

  const statusBadge = (status) => {
    if (status === "Resolved") {
      return darkMode
        ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
        : "bg-emerald-100 text-emerald-800 border-emerald-200";
    }
    if (status === "Assigned") {
      return darkMode
        ? "bg-blue-950/70 text-blue-300 border-blue-800"
        : "bg-blue-100 text-blue-800 border-blue-200";
    }
    return darkMode
      ? "bg-amber-950/70 text-amber-300 border-amber-800"
      : "bg-amber-100 text-amber-800 border-amber-200";
  };

  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem("society_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loginRole, setLoginRole] = useState("owner");
  const [phone, setPhone] = useState("8888888888");
  const [otp, setOtp] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginSlow, setLoginSlow] = useState(false);
  const [loginLockedByError, setLoginLockedByError] = useState(false);

  const [activeTab, setActiveTab] = useState(() => {
    return sessionStorage.getItem("society_activeTab") || "houses";
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerOpenedAtRef = useRef(0);
  const [toast, setToast] = useState(null);

  const [items, setItems] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [search, setSearch] = useState("");
  const [complaintSearch, setComplaintSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshingAdmin, setRefreshingAdmin] = useState(false);

  const [editing, setEditing] = useState(null);
  const [familyMembersCount, setFamilyMembersCount] = useState("");
  const [occupancyStatus, setOccupancyStatus] = useState("");
  const [viewingFamily, setViewingFamily] = useState(null);
  const [viewingAadhaar, setViewingAadhaar] = useState(null);

  const [assigning, setAssigning] = useState(null);
  const [workerName, setWorkerName] = useState("");
  const [workerPhone, setWorkerPhone] = useState("");
  const [workerRole, setWorkerRole] = useState("Plumber");

  const [myFamily, setMyFamily] = useState([]);
  const [newMember, setNewMember] = useState("");
  const [newRelation, setNewRelation] = useState("Husband");
  const [otherType, setOtherType] = useState("Relative");
  const [rentalAadhaar, setRentalAadhaar] = useState("");
  const [rentalAadhaarName, setRentalAadhaarName] = useState("");
  const [savingFamily, setSavingFamily] = useState(false);

  const [editPhone, setEditPhone] = useState(user?.phone || "");
  const [savingPhone, setSavingPhone] = useState(false);

  // Complaint state (strict 200 chars, no scrollbar)
  const [compTitle, setCompTitle] = useState("");
  const [compCategory, setCompCategory] = useState("Plumbing");
  const [compDesc, setCompDesc] = useState("");
  const [compLimitNotice, setCompLimitNotice] = useState(false);
  const [submittingComp, setSubmittingComp] = useState(false);
  const compDescRef = useRef(null);

  // Feedback state (strict 50 chars, no scrollbar)
  const [resolving, setResolving] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackLimitNotice, setFeedbackLimitNotice] = useState(false);
  const feedbackRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const toggleMobileDrawer = () => {
    setMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        drawerOpenedAtRef.current = Date.now();
      }
      return next;
    });
  };

  const syncTextareaHeight = (el, minPx = 44) => {
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.max(el.scrollHeight, minPx)}px`;
  };

  useLayoutEffect(() => {
    syncTextareaHeight(compDescRef.current, 64);
  }, [compDesc, activeTab, user]);

  useLayoutEffect(() => {
    if (resolving) {
      syncTextareaHeight(feedbackRef.current, 84);
    }
  }, [resolving, feedback]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeDrawer = () => {
      if (window.innerWidth < 768) {
        setMenuOpen(false);
      }
    };
    const handleScroll = () => {
      if (Date.now() - drawerOpenedAtRef.current > 150) {
        closeDrawer();
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [menuOpen]);

  useEffect(() => {
    if (user) {
      sessionStorage.setItem("society_user", JSON.stringify(user));
    } else {
      sessionStorage.removeItem("society_user");
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      sessionStorage.setItem("society_activeTab", activeTab);
    } else {
      sessionStorage.removeItem("society_activeTab");
    }
  }, [user, activeTab]);

  useEffect(() => {
    if (user?.role === "owner" && Array.isArray(user.familyMembers)) {
      const nextJson = JSON.stringify(user.familyMembers);
      setMyFamily((prev) =>
        JSON.stringify(prev) === nextJson ? prev : user.familyMembers,
      );
    }
    if (user?.role === "owner" && user?.phone) {
      setEditPhone((prev) => (prev === user.phone ? prev : user.phone));
    }
  }, [user]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, search]);

  const handleAadhaarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setRentalAadhaar("");
      setRentalAadhaarName("");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast("File size 2MB se kam hona chahiye.", "error");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setRentalAadhaar(reader.result);
      setRentalAadhaarName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const switchLoginRole = (role) => {
    setLoginRole(role);
    setPhone(role === "admin" ? "9999999999" : "8888888888");
    setOtp("");
    setLoginError("");
    setLoginLockedByError(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;

    setLoginError("");
    setLoginLockedByError(false);
    setIsLoggingIn(true);
    setLoginSlow(false);

    const slowTimer = setTimeout(() => {
      setLoginSlow(true);
    }, 5000);

    const controller = new AbortController();
    const abortTimer = setTimeout(() => {
      controller.abort();
    }, 25000);

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          otp: otp.trim(),
          role: loginRole,
        }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || "User not found / invalid credentials.");
        setLoginLockedByError(true);
        return;
      }

      setMenuOpen(false);
      setUser(data);
      if (data.role === "admin") {
        setActiveTab("houses");
      } else {
        setActiveTab("my-family");
        setMyFamily(
          Array.isArray(data.familyMembers) ? data.familyMembers : [],
        );
        setEditPhone(data.phone || "");
      }
    } catch (err) {
      if (err?.name === "AbortError") {
        setLoginError(
          "Server response slow hai. Kripya thodi der baad try karein.",
        );
      } else {
        setLoginError("Server connect nahi ho pa raha. Backend chalu karein.");
      }
      setLoginLockedByError(true);
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(abortTimer);
      setIsLoggingIn(false);
      setLoginSlow(false);
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    sessionStorage.removeItem("society_user");
    sessionStorage.removeItem("society_activeTab");
    setUser(null);
    setOtp("");
    setLoginError("");
    setLoginLockedByError(false);
    setComplaints([]);
    setItems([]);
    setMyFamily([]);
    setEditPhone("");
    setRentalAadhaar("");
    setRentalAadhaarName("");
    setComplaintSearch("");
    setSearch("");
    setCurrentPage(1);
  };

  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") {
      if (activeTab === "houses" || activeTab === "flats") {
        fetchUnits(activeTab);
      } else if (activeTab === "complaints") {
        fetchComplaints();
      }
    } else if (user.role === "owner") {
      if (activeTab === "my-complaints") {
        fetchComplaints(user.unitNumber);
      }
    }
  }, [user, activeTab]);

  const fetchUnits = async (type, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`${API_URL}/${type}`);
      if (!res.ok) throw new Error(`Failed to fetch ${type}`);
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      if (!silent) {
        setItems([]);
        showToast("Data load nahi ho paya.", "error");
      }
    }
    if (!silent) setLoading(false);
  };

  const fetchOwnerUnit = async (currentUser) => {
    if (!currentUser || currentUser.role !== "owner") return;
    try {
      const res = await fetch(`${API_URL}/${currentUser.unitType}`);
      if (!res.ok) return;
      const list = await res.json();
      if (!Array.isArray(list)) return;

      const key =
        currentUser.unitType === "houses" ? "houseNumber" : "flatNumber";
      const latest = list.find((u) => u[key] === currentUser.unitNumber);

      if (latest) {
        setUser((prev) => {
          if (!prev || prev.role !== "owner") return prev;
          const next = {
            ...prev,
            phone: latest.ownerPhone || prev.phone,
            occupancyStatus: latest.occupancyStatus ?? prev.occupancyStatus,
            clubhouseMonthlyLimit:
              latest.clubhouseMonthlyLimit ?? prev.clubhouseMonthlyLimit,
            familyMembers: Array.isArray(latest.familyMembers)
              ? latest.familyMembers
              : prev.familyMembers,
          };
          return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
        });
      }
    } catch {
      // silent fail
    }
  };

  const fetchComplaints = async (unitNumber = "", silent = false) => {
    if (!silent) setLoading(true);
    const savedScrollY = silent ? window.scrollY : null;
    try {
      const url = unitNumber
        ? `${API_URL}/complaints?unitNumber=${encodeURIComponent(unitNumber)}`
        : `${API_URL}/complaints`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch complaints");
      const data = await res.json();
      const nextList = Array.isArray(data) ? data : [];

      setComplaints((prev) =>
        JSON.stringify(prev) === JSON.stringify(nextList) ? prev : nextList,
      );

      if (silent && savedScrollY !== null) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedScrollY, behavior: "instant" });
        });
      }
    } catch {
      if (!silent) {
        setComplaints([]);
        showToast("Complaints load nahi ho payi.", "error");
      }
    }
    if (!silent) setLoading(false);
  };

  const handleAdminManualRefresh = async () => {
    if (refreshingAdmin || user?.role !== "admin") return;
    setRefreshingAdmin(true);
    try {
      if (activeTab === "houses" || activeTab === "flats") {
        await Promise.all([
          fetchUnits(activeTab, true),
          fetchComplaints("", true),
        ]);
      } else {
        await fetchComplaints("", true);
      }
      showToast("Data refreshed!");
    } finally {
      setRefreshingAdmin(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") {
      fetchComplaints("", true);
    } else if (user.role === "owner") {
      fetchOwnerUnit(user);
    }

    const intervalMs = user.role === "admin" ? 45000 : 20000;
    const interval = setInterval(() => {
      if (user.role === "admin") {
        fetchComplaints("", true);
        if (activeTab === "houses" || activeTab === "flats") {
          fetchUnits(activeTab, true);
        }
      } else if (user.role === "owner") {
        fetchOwnerUnit(user);
        if (activeTab === "my-complaints") {
          fetchComplaints(user.unitNumber, true);
        }
      }
    }, intervalMs);

    return () => clearInterval(interval);
  }, [user?.role, user?.unitNumber, user?.unitType, activeTab]);

  const handleUpdatePhone = async (e) => {
    e.preventDefault();
    const cleaned = editPhone.trim();
    if (!/^\d{10}$/.test(cleaned)) {
      showToast("Kripya sahi 10-digit mobile number daalein.", "error");
      return;
    }

    setSavingPhone(true);
    try {
      const res = await fetch(
        `${API_URL}/${user.unitType}/${encodeURIComponent(user.unitNumber)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ownerPhone: cleaned }),
        },
      );
      if (res.ok) {
        setUser((prev) => ({ ...prev, phone: cleaned }));
        showToast("Mobile number successfully update ho gaya!");
      } else {
        showToast("Mobile number update fail ho gaya.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
    setSavingPhone(false);
  };

  const openEdit = (item) => {
    setEditing(item);
    setFamilyMembersCount(item.numberOfFamilyMembers ?? "");
    setOccupancyStatus(item.occupancyStatus ?? "");
  };

  const saveEdit = async () => {
    const id =
      activeTab === "houses" ? editing.houseNumber : editing.flatNumber;
    try {
      const res = await fetch(
        `${API_URL}/${activeTab}/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            numberOfFamilyMembers:
              familyMembersCount === "" ? null : Number(familyMembersCount),
            occupancyStatus,
          }),
        },
      );
      if (res.ok) {
        setEditing(null);
        fetchUnits(activeTab, true);
        showToast(`${id} successfully update ho gaya!`);
      } else {
        showToast("Update fail ho gaya.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
  };

  const openAssign = (c) => {
    setAssigning(c);
    setWorkerName(c.assignedWorker?.name || "");
    setWorkerPhone(c.assignedWorker?.phone || "");
    setWorkerRole(c.assignedWorker?.role || "Plumber");
  };

  const saveAssign = async () => {
    if (!workerName.trim() || !workerPhone.trim()) {
      showToast("Worker ka naam aur phone number zaroori hai!", "error");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/complaints/${assigning._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Assigned",
          assignedWorker: {
            name: workerName.trim(),
            phone: workerPhone.trim(),
            role: workerRole,
          },
        }),
      });
      if (res.ok) {
        setAssigning(null);
        await fetchComplaints("", true);
        showToast("Worker assign ho gaya!");
      } else {
        showToast("Update fail ho gaya.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
  };

  const openResolveModal = (c) => {
    setResolving(c);
    setFeedback("");
    setFeedbackLimitNotice(false);
  };

  const confirmResolve = async () => {
    const trimmed = clampChars(feedback, FEEDBACK_MAX_CHARS).trim();
    if (!trimmed) {
      showToast("Kripya apna feedback likhein!", "error");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/complaints/${resolving._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Resolved",
          feedback: trimmed,
        }),
      });
      if (res.ok) {
        setResolving(null);
        setFeedback("");
        setFeedbackLimitNotice(false);
        await fetchComplaints(user.unitNumber, true);
        showToast("Complaint feedback ke saath resolved ho gayi!");
      } else {
        showToast("Update fail ho gaya.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
  };

  const addFamilyMember = async (e) => {
    e.preventDefault();
    if (!newMember.trim()) return;

    const finalRelation = newRelation === "Other" ? otherType : newRelation;
    const isRental = finalRelation === "Rental";

    const memberObj = {
      name: newMember.trim(),
      relation: finalRelation,
      ...(isRental && rentalAadhaar
        ? {
            aadhaarCard: rentalAadhaar,
            aadhaarFileName: rentalAadhaarName || "id_document",
          }
        : {}),
    };

    const updatedList = [...myFamily, memberObj];
    const newOccupancyStatus = isRental ? "rented" : user.occupancyStatus;

    setSavingFamily(true);

    try {
      const res = await fetch(
        `${API_URL}/${user.unitType}/${encodeURIComponent(user.unitNumber)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            familyMembers: updatedList,
            numberOfFamilyMembers: updatedList.length,
            ...(isRental && { occupancyStatus: "rented" }),
          }),
        },
      );
      if (res.ok) {
        setMyFamily(updatedList);
        setUser((prev) => ({
          ...prev,
          familyMembers: updatedList,
          occupancyStatus: newOccupancyStatus,
        }));
        setNewMember("");
        setRentalAadhaar("");
        setRentalAadhaarName("");
        showToast(
          isRental
            ? `${memberObj.name} add ho gaye — Status 'Rented' update ho gaya!`
            : `${memberObj.name} (${finalRelation}) add ho gaye!`,
        );
      } else {
        showToast("Database update fail ho gaya.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
    setSavingFamily(false);
  };

  const removeFamilyMember = async (idx) => {
    const updatedList = myFamily.filter((_, i) => i !== idx);
    const hasAnyRental = updatedList.some(
      (m) => typeof m !== "string" && m?.relation === "Rental",
    );

    const newOccupancyStatus =
      !hasAnyRental && user.occupancyStatus === "rented"
        ? "owner_residing"
        : user.occupancyStatus;

    setSavingFamily(true);
    try {
      const res = await fetch(
        `${API_URL}/${user.unitType}/${encodeURIComponent(user.unitNumber)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            familyMembers: updatedList,
            numberOfFamilyMembers: updatedList.length,
            ...(newOccupancyStatus !== user.occupancyStatus && {
              occupancyStatus: newOccupancyStatus,
            }),
          }),
        },
      );
      if (res.ok) {
        setMyFamily(updatedList);
        setUser((prev) => ({
          ...prev,
          familyMembers: updatedList,
          occupancyStatus: newOccupancyStatus,
        }));
        showToast("Member remove ho gaye.");
      } else {
        showToast("Database update fail ho gaya.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
    setSavingFamily(false);
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    if (!compTitle.trim()) return;

    setSubmittingComp(true);
    try {
      const res = await fetch(`${API_URL}/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitNumber: user.unitNumber,
          ownerName: user.name,
          ownerPhone: user.phone,
          title: compTitle.trim(),
          category: compCategory,
          description: clampChars(compDesc, COMPLAINT_MAX_CHARS).trim(),
          status: "Pending",
        }),
      });
      if (res.ok) {
        setCompTitle("");
        setCompDesc("");
        setCompLimitNotice(false);
        fetchComplaints(user.unitNumber, true);
        showToast("Complaint submit ho gayi!");
      } else {
        showToast("Complaint submit nahi ho payi.", "error");
      }
    } catch {
      showToast("Server se connect nahi ho pa raha.", "error");
    }
    setSubmittingComp(false);
  };

  const splitMembers = (list) => {
    const family = [];
    const rentals = [];
    if (!Array.isArray(list)) return { family, rentals };

    list.forEach((member, idx) => {
      const relation =
        typeof member === "string" ? "Member" : member?.relation || "Member";
      const entry = { member, idx };
      if (relation === "Rental") {
        rentals.push(entry);
      } else {
        family.push(entry);
      }
    });
    return { family, rentals };
  };

  const { family: ownerFamilyList, rentals: ownerRentalsList } =
    splitMembers(myFamily);

  const pendingCount = complaints.filter(
    (c) => (c.status || "Pending") === "Pending",
  ).length;
  const assignedCount = complaints.filter(
    (c) => c.status === "Assigned",
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.status === "Resolved",
  ).length;

  const filteredAndSortedComplaints = complaints
    .filter((c) => {
      const q = complaintSearch.toLowerCase().trim();
      if (!q) return true;
      const unit = (c.unitNumber || "").toLowerCase();
      const owner = (c.ownerName || "").toLowerCase();
      return unit.includes(q) || owner.includes(q);
    })
    .sort((a, b) => {
      const order = { Pending: 1, Assigned: 2, Resolved: 3 };
      const statusA = order[a.status || "Pending"] || 1;
      const statusB = order[b.status || "Pending"] || 1;
      return statusA - statusB;
    });

  const isRentalSelected = newRelation === "Other" && otherType === "Rental";

  const cardCls = darkMode
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-800";
  const inputCls = darkMode
    ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400 focus:ring-emerald-500"
    : "bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:ring-emerald-500";
  const headingCls = darkMode ? "text-slate-100" : "text-slate-800";
  const subTextCls = darkMode ? "text-slate-400" : "text-slate-500";
  const dividerCls = darkMode ? "divide-slate-800" : "divide-slate-100";

  // ================= LOGIN PAGE =================
  if (!user) {
    const isLoginDisabled = isLoggingIn || loginLockedByError;

    return (
      <div
        className="min-h-screen w-full flex items-center justify-center p-4 bg-cover bg-center bg-no-repeat relative"
        style={{ backgroundImage: "url('/dwarkesh-bg.avif')" }}
      >
        <div
          className={`absolute inset-0 backdrop-blur-[2px] ${
            darkMode ? "bg-slate-950/75" : "bg-slate-900/55"
          }`}
        />

        <button
          type="button"
          onClick={() => setDarkMode((d) => !d)}
          className={`fixed top-4 right-4 z-20 p-2.5 rounded-xl shadow-lg transition ${
            darkMode
              ? "bg-slate-800/90 text-amber-400 hover:bg-slate-700"
              : "bg-white/90 text-slate-700 hover:bg-white"
          }`}
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div
          className={`relative z-10 backdrop-blur-md rounded-2xl shadow-2xl w-full max-w-md p-6 border transition-colors ${
            darkMode
              ? "bg-slate-900/95 border-slate-700 text-slate-100"
              : "bg-white/95 border-white/40 text-slate-800"
          }`}
        >
          <div className="flex flex-col items-center mb-6">
            <DwarkeshLogo dark={darkMode} />
            <span
              className={`mt-3 text-xs font-semibold px-3 py-1 rounded-full border ${
                darkMode
                  ? "bg-emerald-950/70 text-emerald-300 border-emerald-800"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {loginRole === "admin"
                ? "Admin Portal Login"
                : "Resident / Owner Login"}
            </span>
          </div>

          <div
            className={`grid grid-cols-2 gap-2 p-1 rounded-xl mb-5 ${
              darkMode ? "bg-slate-800" : "bg-slate-100"
            }`}
          >
            <button
              type="button"
              disabled={isLoggingIn}
              onClick={() => switchLoginRole("owner")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 ${
                loginRole === "owner"
                  ? darkMode
                    ? "bg-slate-900 text-emerald-400 shadow-sm"
                    : "bg-white text-emerald-700 shadow-sm"
                  : darkMode
                    ? "text-slate-400"
                    : "text-slate-600"
              }`}
            >
              <User size={16} /> Owner
            </button>
            <button
              type="button"
              disabled={isLoggingIn}
              onClick={() => switchLoginRole("admin")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 ${
                loginRole === "admin"
                  ? darkMode
                    ? "bg-slate-900 text-emerald-400 shadow-sm"
                    : "bg-white text-emerald-700 shadow-sm"
                  : darkMode
                    ? "text-slate-400"
                    : "text-slate-600"
              }`}
            >
              <ShieldCheck size={16} /> Admin
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                className={`block text-sm font-medium mb-1 ${
                  darkMode ? "text-slate-300" : "text-slate-700"
                }`}
              >
                Phone Number
              </label>
              <input
                type="text"
                disabled={isLoggingIn}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setLoginError("");
                  setLoginLockedByError(false);
                }}
                placeholder="Enter registered phone"
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 ${inputCls}`}
              />
            </div>

            <div>
              <label
                className={`block text-sm font-medium mb-1 ${
                  darkMode ? "text-slate-300" : "text-slate-700"
                }`}
              >
                OTP Code
              </label>
              <input
                type="text"
                disabled={isLoggingIn}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value);
                  setLoginError("");
                  setLoginLockedByError(false);
                }}
                placeholder="Enter 1234"
                className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 disabled:opacity-60 ${inputCls}`}
              />
            </div>

            {isLoggingIn && loginSlow && (
              <AnimatedWaitBanner
                dark={darkMode}
                text="Server wake ho raha hai, thoda wait karein..."
              />
            )}

            {loginError && (
              <p
                className={`text-sm px-3 py-2 rounded-lg ${
                  darkMode
                    ? "text-red-300 bg-red-950/60 border border-red-800"
                    : "text-red-600 bg-red-50"
                }`}
              >
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoginDisabled}
              className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-900/50 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg text-sm transition flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <span>Signing in</span>
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce" />
                  </span>
                </>
              ) : (
                `Login as ${loginRole === "admin" ? "Admin" : "Owner"}`
              )}
            </button>
          </form>

          <div
            className={`mt-5 pt-4 border-t text-xs space-y-1 ${
              darkMode
                ? "border-slate-800 text-slate-400"
                : "border-slate-200 text-slate-600"
            }`}
          >
            <p
              className={`font-semibold ${
                darkMode ? "text-slate-200" : "text-slate-800"
              }`}
            >
              Testing Credentials:
            </p>
            <p>
              Admin: <code>9999999999</code> | OTP: <code>1234</code>
            </p>
            <p>
              Owner (Flat G-12A): <code>8888888888</code> | OTP:{" "}
              <code>1234</code>
            </p>
            <p>
              Owner (House 46): <code>7777777777</code> | OTP: <code>1234</code>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const filteredUnits = items.filter((item) => {
    const unit = (item.houseNumber || item.flatNumber || "").toLowerCase();
    const owner = (item.ownerName || "").toLowerCase();
    const ph = (item.ownerPhone || "").toLowerCase();
    const q = search.toLowerCase();
    return unit.includes(q) || owner.includes(q) || ph.includes(q);
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUnits.length / ITEMS_PER_PAGE),
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedUnits = filteredUnits.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const viewingSplit = viewingFamily
    ? splitMembers(viewingFamily.familyMembers)
    : { family: [], rentals: [] };

  return (
    <div
      className={`min-h-screen flex flex-col md:flex-row transition-colors ${
        darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition ${
            toast.type === "error" ? "bg-red-600" : "bg-emerald-700"
          }`}
        >
          <CheckCircle2 size={17} /> {toast.message}
        </div>
      )}

      {/* Mobile Top Bar */}
      <div
        className={`md:hidden text-white px-4 py-3 flex items-center justify-between sticky top-0 z-20 ${
          darkMode ? "bg-slate-900 border-b border-slate-800" : "bg-emerald-800"
        }`}
      >
        <DwarkeshLogo dark={true} />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode((d) => !d)}
            className="p-2 rounded-lg hover:bg-white/10"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? (
              <Sun size={18} className="text-amber-300" />
            ) : (
              <Moon size={18} />
            )}
          </button>
          <button onClick={toggleMobileDrawer} aria-label="Toggle Menu">
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Outside-Tap Backdrop */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="md:hidden fixed inset-0 top-[68px] z-20 bg-black/30"
          aria-hidden="true"
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`${
          menuOpen
            ? "flex flex-col fixed inset-x-0 top-[68px] h-fit max-h-[80vh] z-30 overflow-y-auto shadow-2xl rounded-b-2xl"
            : "hidden"
        } md:flex md:flex-col md:static md:inset-auto md:top-0 md:h-screen md:max-h-none md:rounded-none md:shadow-none md:overflow-y-auto justify-between w-full md:w-72 md:sticky text-white p-4 shrink-0 transition-colors ${
          darkMode
            ? "bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800"
            : "bg-emerald-800"
        }`}
      >
        <div>
          <div
            className={`hidden md:block mb-5 pb-4 border-b ${
              darkMode ? "border-slate-800" : "border-emerald-700"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <DwarkeshLogo dark={true} />
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className={`p-2 rounded-lg shrink-0 transition ${
                  darkMode
                    ? "bg-slate-800 hover:bg-slate-700 text-amber-300"
                    : "bg-emerald-900/50 hover:bg-emerald-900 text-emerald-100"
                }`}
                title={
                  darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"
                }
              >
                {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
            <div
              className={`mt-3 px-2.5 py-1.5 rounded-lg text-xs ${
                darkMode
                  ? "bg-slate-800 text-emerald-300"
                  : "bg-emerald-900/60 text-emerald-100"
              }`}
            >
              {user.role === "admin"
                ? "Admin Portal"
                : `Owner: ${user.name} (${user.unitNumber})`}
            </div>
          </div>

          <nav className="space-y-1.5">
            {user.role === "admin" ? (
              <>
                <button
                  onClick={() => {
                    setActiveTab("houses");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "houses"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <Home size={18} /> Houses
                </button>
                <button
                  onClick={() => {
                    setActiveTab("flats");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "flats"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <Building2 size={18} /> Flats
                </button>
                <button
                  onClick={() => {
                    setActiveTab("complaints");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "complaints"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <AlertCircle size={18} /> Complaints
                  </span>
                  {pendingCount > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {pendingCount}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setActiveTab("my-family");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "my-family"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <Users size={18} /> My Unit & Family
                </button>
                <button
                  onClick={() => {
                    setActiveTab("my-complaints");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "my-complaints"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <AlertCircle size={18} /> My Complaints
                </button>
                <button
                  onClick={() => {
                    setActiveTab("clubhouse");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "clubhouse"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <Sparkles size={18} /> Clubhouse
                </button>
                <button
                  onClick={() => {
                    setActiveTab("society-maintenance");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "society-maintenance"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <RupeeReceiptIcon size={18} /> Society Maintenance
                </button>
                <button
                  onClick={() => {
                    setActiveTab("account-settings");
                    setMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
                    activeTab === "account-settings"
                      ? "bg-emerald-600 font-semibold"
                      : darkMode
                        ? "hover:bg-slate-800 text-slate-300"
                        : "hover:bg-emerald-700"
                  }`}
                >
                  <ShieldCheck size={18} /> Account Settings
                </button>
              </>
            )}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className={`mt-6 w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition ${
            darkMode
              ? "bg-slate-800 hover:bg-red-950/70 text-slate-200 hover:text-red-300"
              : "bg-emerald-900/60 hover:bg-emerald-900 text-emerald-100"
          }`}
        >
          <LogOut size={18} /> Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 min-w-0">
        {/* ===== ADMIN: HOUSES / FLATS ===== */}
        {user.role === "admin" &&
          (activeTab === "houses" || activeTab === "flats") && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className={`text-2xl font-bold capitalize ${headingCls}`}>
                    {activeTab} ({filteredUnits.length})
                  </h2>
                  <p className={`text-sm ${subTextCls}`}>
                    Dwarkesh Grand • Admin Registry
                  </p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-72">
                    <Search
                      size={18}
                      className="absolute left-3 top-2.5 text-slate-400"
                    />
                    <input
                      type="text"
                      placeholder="Search unit, name, or phone..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAdminManualRefresh}
                    disabled={refreshingAdmin}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-sm font-medium shrink-0 disabled:opacity-50 ${
                      darkMode
                        ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                    title="Refresh now"
                  >
                    <RefreshCw
                      size={15}
                      className={refreshingAdmin ? "animate-spin" : ""}
                    />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                </div>
              </div>

              {loading ? (
                <p className={subTextCls}>Loading...</p>
              ) : (
                <>
                  <div
                    className={`rounded-xl shadow-sm border overflow-x-auto ${cardCls}`}
                  >
                    <table className="w-full text-sm text-left">
                      <thead
                        className={`uppercase text-xs ${
                          darkMode
                            ? "bg-slate-800/80 text-slate-400"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <tr>
                          <th className="px-4 py-3">Unit</th>
                          <th className="px-4 py-3">Owner</th>
                          <th className="px-4 py-3">Phone</th>
                          <th className="px-4 py-3">Family</th>
                          <th className="px-4 py-3">Rentals</th>
                          <th className="px-4 py-3">Occupancy</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${dividerCls}`}>
                        {paginatedUnits.map((item) => {
                          const { family, rentals } = splitMembers(
                            item.familyMembers,
                          );
                          return (
                            <tr
                              key={item._id}
                              className={
                                darkMode
                                  ? "hover:bg-slate-800/50"
                                  : "hover:bg-slate-50"
                              }
                            >
                              <td className="px-4 py-3 font-semibold">
                                {item.houseNumber || item.flatNumber}
                              </td>
                              <td className="px-4 py-3">
                                {item.ownerName || "-"}
                              </td>
                              <td
                                className={`px-4 py-3 ${
                                  darkMode ? "text-slate-400" : "text-slate-600"
                                }`}
                              >
                                {item.ownerPhone || "-"}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center border text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    item.occupancyStatus === "vacant"
                                      ? darkMode
                                        ? "bg-red-950/60 text-red-300 border-red-800"
                                        : "bg-red-50 text-red-700 border-red-200"
                                      : item.occupancyStatus === "rented"
                                        ? darkMode
                                          ? "bg-slate-800 text-slate-400 border-slate-700"
                                          : "bg-slate-50 text-slate-400 border-slate-200"
                                        : darkMode
                                          ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  }`}
                                >
                                  {family.length}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center border text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    item.occupancyStatus === "vacant"
                                      ? darkMode
                                        ? "bg-red-950/60 text-red-300 border-red-800"
                                        : "bg-red-50 text-red-700 border-red-200"
                                      : item.occupancyStatus === "rented"
                                        ? darkMode
                                          ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                                        : darkMode
                                          ? "bg-slate-800 text-slate-400 border-slate-700"
                                          : "bg-slate-50 text-slate-400 border-slate-200"
                                  }`}
                                >
                                  {rentals.length}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center border text-xs font-semibold px-2.5 py-0.5 rounded-full ${occupancyBadgeClass(
                                    item.occupancyStatus,
                                  )}`}
                                >
                                  {formatOccupancy(item.occupancyStatus)}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                                <button
                                  onClick={() => setViewingFamily(item)}
                                  className={`inline-flex items-center gap-1 font-medium ${
                                    darkMode
                                      ? "text-blue-400 hover:text-blue-300"
                                      : "text-blue-700 hover:text-blue-900"
                                  }`}
                                >
                                  <Eye size={15} /> Members
                                </button>
                                <button
                                  onClick={() => openEdit(item)}
                                  className={`inline-flex items-center gap-1 font-medium ${
                                    darkMode
                                      ? "text-emerald-400 hover:text-emerald-300"
                                      : "text-emerald-700 hover:text-emerald-900"
                                  }`}
                                >
                                  <Edit3 size={15} /> Edit
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-1">
                    <p className={`text-xs ${subTextCls}`}>
                      Showing{" "}
                      <span className="font-semibold">
                        {filteredUnits.length === 0 ? 0 : startIndex + 1}
                      </span>{" "}
                      –{" "}
                      <span className="font-semibold">
                        {Math.min(
                          startIndex + ITEMS_PER_PAGE,
                          filteredUnits.length,
                        )}
                      </span>{" "}
                      of{" "}
                      <span className="font-semibold">
                        {filteredUnits.length}
                      </span>{" "}
                      {activeTab} • Auto-refreshes every 45s
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={safeCurrentPage === 1}
                        className={`px-3 py-1.5 text-xs font-medium border rounded-lg disabled:opacity-40 disabled:cursor-not-allowed ${
                          darkMode
                            ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                            : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        Previous
                      </button>
                      <span
                        className={`text-xs font-semibold px-2 ${headingCls}`}
                      >
                        Page {safeCurrentPage} of {totalPages}
                      </span>
                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={safeCurrentPage === totalPages}
                        className={`px-3 py-1.5 text-xs font-medium border rounded-lg disabled:opacity-40 disabled:cursor-not-allowed ${
                          darkMode
                            ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                            : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

        {/* ===== ADMIN: ALL COMPLAINTS ===== */}
        {user.role === "admin" && activeTab === "complaints" && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className={`text-2xl font-bold ${headingCls}`}>
                  Complaints ({filteredAndSortedComplaints.length})
                </h2>
                <p className={`text-xs ${subTextCls}`}>
                  Auto-refreshes every 45 seconds
                </p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search
                    size={18}
                    className="absolute left-3 top-2.5 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Search by unit or owner name..."
                    value={complaintSearch}
                    onChange={(e) => setComplaintSearch(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAdminManualRefresh}
                  disabled={refreshingAdmin}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-sm font-medium shrink-0 disabled:opacity-50 ${
                    darkMode
                      ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                  title="Refresh now"
                >
                  <RefreshCw
                    size={15}
                    className={refreshingAdmin ? "animate-spin" : ""}
                  />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-5">
              <div
                className={`border rounded-xl p-3 text-center ${
                  darkMode
                    ? "bg-amber-950/40 border-amber-800"
                    : "bg-amber-50 border-amber-200"
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    darkMode ? "text-amber-300" : "text-amber-700"
                  }`}
                >
                  Pending
                </p>
                <p
                  className={`text-2xl font-bold ${
                    darkMode ? "text-amber-200" : "text-amber-900"
                  }`}
                >
                  {pendingCount}
                </p>
              </div>
              <div
                className={`border rounded-xl p-3 text-center ${
                  darkMode
                    ? "bg-blue-950/40 border-blue-800"
                    : "bg-blue-50 border-blue-200"
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    darkMode ? "text-blue-300" : "text-blue-700"
                  }`}
                >
                  Assigned
                </p>
                <p
                  className={`text-2xl font-bold ${
                    darkMode ? "text-blue-200" : "text-blue-900"
                  }`}
                >
                  {assignedCount}
                </p>
              </div>
              <div
                className={`border rounded-xl p-3 text-center ${
                  darkMode
                    ? "bg-emerald-950/40 border-emerald-800"
                    : "bg-emerald-50 border-emerald-200"
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    darkMode ? "text-emerald-300" : "text-emerald-700"
                  }`}
                >
                  Resolved
                </p>
                <p
                  className={`text-2xl font-bold ${
                    darkMode ? "text-emerald-200" : "text-emerald-900"
                  }`}
                >
                  {resolvedCount}
                </p>
              </div>
            </div>

            {loading ? (
              <p className={subTextCls}>Loading...</p>
            ) : filteredAndSortedComplaints.length === 0 ? (
              <p className={`p-6 rounded-xl border ${cardCls} ${subTextCls}`}>
                No complaints found.
              </p>
            ) : (
              <div className="grid gap-4">
                {filteredAndSortedComplaints.map((c) => {
                  const status = c.status || "Pending";
                  return (
                    <div
                      key={c._id}
                      className={`p-4 rounded-xl shadow-sm border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardCls}`}
                    >
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`font-bold ${headingCls}`}>
                            {c.unitNumber}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge(
                              status,
                            )}`}
                          >
                            {status}
                          </span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              darkMode
                                ? "bg-slate-800 text-slate-300"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {c.category}
                          </span>
                        </div>
                        <p className={`font-semibold ${headingCls}`}>
                          {c.title}
                        </p>
                        {c.description && (
                          <p
                            className={`text-sm mt-0.5 ${
                              darkMode ? "text-slate-300" : "text-slate-600"
                            }`}
                          >
                            {c.description}
                          </p>
                        )}
                        <p className={`text-xs mt-1 ${subTextCls}`}>
                          Raised by: {c.ownerName} ({c.ownerPhone})
                        </p>
                        {c.assignedWorker?.name && (
                          <p
                            className={`text-xs mt-1 flex items-center gap-1 ${
                              darkMode ? "text-blue-400" : "text-blue-700"
                            }`}
                          >
                            <Wrench size={13} /> Worker: {c.assignedWorker.name}{" "}
                            ({c.assignedWorker.role}) — {c.assignedWorker.phone}
                          </p>
                        )}
                        {c.feedback && (
                          <div
                            className={`mt-2 border rounded-lg px-3 py-2 text-xs flex items-start gap-1.5 ${
                              darkMode
                                ? "bg-emerald-950/50 border-emerald-800 text-emerald-200"
                                : "bg-emerald-50 border-emerald-200 text-emerald-900"
                            }`}
                          >
                            <MessageSquare
                              size={14}
                              className="shrink-0 mt-0.5 text-emerald-500"
                            />
                            <span>
                              <strong>Owner Feedback:</strong> {c.feedback}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center shrink-0">
                        {status === "Resolved" ? (
                          <div
                            className={`inline-flex items-center gap-1.5 border-2 px-3.5 py-1.5 rounded-lg font-extrabold text-xs uppercase tracking-widest -rotate-3 select-none shadow-sm ${
                              darkMode
                                ? "border-emerald-500 text-emerald-300 bg-emerald-950/60"
                                : "border-emerald-600 text-emerald-700 bg-emerald-50"
                            }`}
                          >
                            <CheckCircle2 size={15} />
                            Resolved
                          </div>
                        ) : (
                          <button
                            onClick={() => openAssign(c)}
                            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
                          >
                            {status === "Pending"
                              ? "Assign Worker"
                              : "Re-assign"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ===== OWNER: MY UNIT & FAMILY ===== */}
        {user.role === "owner" && activeTab === "my-family" && (
          <div className="w-full max-w-5xl space-y-6">
            <div>
              <h2 className={`text-2xl font-bold ${headingCls}`}>
                Welcome, {user.name}
              </h2>
              <p className={`text-sm ${subTextCls}`}>
                Dwarkesh Grand • Unit {user.unitNumber}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
                <div
                  className={`border rounded-xl p-4 ${occupancyBadgeClass(
                    user.occupancyStatus || "owner_residing",
                  )}`}
                >
                  <p className="text-xs font-medium opacity-80">
                    Occupancy Status
                  </p>
                  <p className="text-base font-bold mt-1">
                    {formatOccupancy(user.occupancyStatus || "owner_residing")}
                  </p>
                  <p className="text-[11px] mt-0.5 font-medium opacity-90">
                    {getOccupancyNote(user.occupancyStatus || "owner_residing")}
                  </p>
                </div>

                <div className={`border rounded-xl p-4 ${cardCls}`}>
                  <p className={`text-xs font-medium ${subTextCls}`}>
                    Family Members
                  </p>
                  <p
                    className={`text-base font-bold mt-1 ${
                      darkMode ? "text-emerald-400" : "text-emerald-700"
                    }`}
                  >
                    {ownerFamilyList.length} (incl. Owner)
                  </p>
                </div>

                <div className={`border rounded-xl p-4 ${cardCls}`}>
                  <p className={`text-xs font-medium ${subTextCls}`}>
                    Rentals / Tenants
                  </p>
                  <p
                    className={`text-base font-bold mt-1 ${
                      darkMode ? "text-blue-400" : "text-blue-700"
                    }`}
                  >
                    {ownerRentalsList.length}
                  </p>
                </div>

                <div className={`border rounded-xl p-4 ${cardCls}`}>
                  <p
                    className={`text-xs font-medium flex items-center gap-1 ${subTextCls}`}
                  >
                    <Sparkles size={13} className="text-amber-500" /> Clubhouse
                    Limit
                  </p>
                  <p className={`text-base font-bold mt-1 ${headingCls}`}>
                    {user.clubhouseMonthlyLimit ?? 4} / month
                  </p>
                </div>
              </div>
            </div>

            <div className={`rounded-xl border p-5 ${cardCls}`}>
              <h3 className={`text-base font-bold mb-3 ${headingCls}`}>
                Add Family Member / Rental
              </h3>
              <form onSubmit={addFamilyMember} className="space-y-3">
                <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
                  <input
                    type="text"
                    value={newMember}
                    onChange={(e) => setNewMember(e.target.value)}
                    placeholder="Member name..."
                    className={`flex-1 min-w-[200px] border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                    required
                  />
                  <select
                    value={newRelation}
                    onChange={(e) => {
                      setNewRelation(e.target.value);
                      if (e.target.value !== "Other") {
                        setRentalAadhaar("");
                        setRentalAadhaarName("");
                      }
                    }}
                    className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                  >
                    <option value="Husband">Husband</option>
                    <option value="Son">Son</option>
                    <option value="Daughter">Daughter</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Sister">Sister</option>
                    <option value="Brother">Brother</option>
                    <option value="Other">Other</option>
                  </select>
                  {newRelation === "Other" && (
                    <select
                      value={otherType}
                      onChange={(e) => {
                        setOtherType(e.target.value);
                        if (e.target.value !== "Rental") {
                          setRentalAadhaar("");
                          setRentalAadhaarName("");
                        }
                      }}
                      className={`border rounded-lg px-3 py-2 text-sm font-medium ${
                        darkMode
                          ? "border-emerald-700 bg-emerald-950/60 text-emerald-300"
                          : "border-emerald-400 bg-emerald-50 text-emerald-900"
                      }`}
                    >
                      <option value="Relative">Relative</option>
                      <option value="Rental">Rental</option>
                    </select>
                  )}
                  <button
                    type="submit"
                    disabled={savingFamily}
                    className="inline-flex items-center justify-center gap-1 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-medium"
                  >
                    <Plus size={16} /> Add
                  </button>
                </div>

                {isRentalSelected && (
                  <div
                    className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      darkMode
                        ? "bg-blue-950/30 border-blue-900/70"
                        : "bg-blue-50/70 border-blue-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <Upload
                        size={16}
                        className={darkMode ? "text-blue-400" : "text-blue-700"}
                      />
                      <div>
                        <p
                          className={`font-semibold ${
                            darkMode ? "text-blue-300" : "text-blue-900"
                          }`}
                        >
                          Upload Tenant ID Card (Optional for now)
                        </p>
                        <p className={subTextCls}>
                          JPG, PNG ya PDF (Max 2MB) — Admin members view mein
                          dekh sakega
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shrink-0">
                        <FileText size={14} />
                        {rentalAadhaarName ? "Change File" : "Choose File"}
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleAadhaarUpload}
                          className="hidden"
                        />
                      </label>
                      {rentalAadhaarName && (
                        <span
                          className={`text-xs truncate max-w-[140px] ${headingCls}`}
                          title={rentalAadhaarName}
                        >
                          {rentalAadhaarName}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </form>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div
                className={`rounded-xl border divide-y ${cardCls} ${dividerCls}`}
              >
                <div
                  className={`px-4 py-3 text-xs font-semibold flex items-center justify-between rounded-t-xl ${
                    darkMode
                      ? "bg-emerald-950/50 text-emerald-300"
                      : "bg-emerald-50/70 text-emerald-900"
                  }`}
                >
                  <span>Registered Family Members</span>
                  <span>Total: {ownerFamilyList.length}</span>
                </div>

                {ownerFamilyList.length === 0 ? (
                  <p className={`p-4 text-sm ${subTextCls}`}>
                    No family members added yet.
                  </p>
                ) : (
                  ownerFamilyList.map(({ member, idx }) => {
                    const name =
                      typeof member === "string"
                        ? member
                        : member?.name || "Unnamed";
                    const relation =
                      typeof member === "string"
                        ? "Member"
                        : member?.relation || "Member";
                    const isOwner = relation === "Owner";

                    return (
                      <div
                        key={idx}
                        className="px-4 py-3 flex items-center justify-between"
                      >
                        <div>
                          <span className={`text-sm font-medium ${headingCls}`}>
                            {name}
                          </span>
                          <span
                            className={`ml-2 text-xs border px-2 py-0.5 rounded-full ${
                              darkMode
                                ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {relation}
                          </span>
                        </div>
                        {!isOwner && (
                          <button
                            onClick={() => removeFamilyMember(idx)}
                            disabled={savingFamily}
                            className={`text-xs hover:underline disabled:opacity-50 ${
                              darkMode ? "text-red-400" : "text-red-600"
                            }`}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div
                className={`rounded-xl border divide-y ${
                  darkMode
                    ? "bg-slate-900 border-blue-900/70 divide-slate-800"
                    : "bg-white border-blue-200 divide-slate-100"
                }`}
              >
                <div
                  className={`px-4 py-3 text-xs font-semibold flex items-center justify-between rounded-t-xl ${
                    darkMode
                      ? "bg-blue-950/50 text-blue-300"
                      : "bg-blue-50 text-blue-900"
                  }`}
                >
                  <span>Rentals / Tenants</span>
                  <span>Total: {ownerRentalsList.length}</span>
                </div>

                {ownerRentalsList.length === 0 ? (
                  <p className={`p-4 text-sm ${subTextCls}`}>
                    No rentals/tenants added yet.
                  </p>
                ) : (
                  ownerRentalsList.map(({ member, idx }) => {
                    const name =
                      typeof member === "string"
                        ? member
                        : member?.name || "Unnamed";
                    const hasAadhaar =
                      typeof member !== "string" &&
                      Boolean(member?.aadhaarCard);

                    return (
                      <div
                        key={idx}
                        className="px-4 py-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-sm font-medium ${headingCls}`}>
                            {name}
                          </span>
                          <span
                            className={`text-xs border px-2 py-0.5 rounded-full ${
                              darkMode
                                ? "bg-blue-950/60 text-blue-300 border-blue-800"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                          >
                            Rental
                          </span>
                          {hasAadhaar && (
                            <button
                              type="button"
                              onClick={() =>
                                setViewingAadhaar({
                                  name,
                                  data: member.aadhaarCard,
                                  fileName:
                                    member.aadhaarFileName || "ID Document",
                                })
                              }
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                                darkMode
                                  ? "bg-emerald-950/60 text-emerald-300 border-emerald-800 hover:bg-emerald-900/60"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              }`}
                            >
                              <FileText size={11} /> Document
                            </button>
                          )}
                        </div>
                        <button
                          onClick={() => removeFamilyMember(idx)}
                          disabled={savingFamily}
                          className={`text-xs hover:underline disabled:opacity-50 shrink-0 ${
                            darkMode ? "text-red-400" : "text-red-600"
                          }`}
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== OWNER: MY COMPLAINTS ===== */}
        {user.role === "owner" && activeTab === "my-complaints" && (
          <div className="w-full max-w-5xl space-y-6">
            <div>
              <h2 className={`text-2xl font-bold mb-1 ${headingCls}`}>
                Raise a Complaint
              </h2>
              <p className={`text-sm mb-4 ${subTextCls}`}>
                Report any issue for Unit {user.unitNumber}
              </p>

              <form
                onSubmit={submitComplaint}
                className={`p-5 rounded-xl border space-y-3 ${cardCls}`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={compTitle}
                    onChange={(e) => setCompTitle(e.target.value)}
                    placeholder="Issue title (e.g. Water leakage)"
                    spellCheck={false}
                    className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                    required
                  />
                  <select
                    value={compCategory}
                    onChange={(e) => setCompCategory(e.target.value)}
                    className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                  >
                    <option>Plumbing</option>
                    <option>Electrical</option>
                    <option>Cleaning</option>
                    <option>Security</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <textarea
                    ref={compDescRef}
                    rows={2}
                    maxLength={COMPLAINT_MAX_CHARS}
                    value={compDesc}
                    spellCheck={false}
                    autoCorrect="off"
                    autoCapitalize="off"
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData?.getData("text") || "";
                      const el = e.currentTarget;
                      const start = el.selectionStart ?? compDesc.length;
                      const end = el.selectionEnd ?? compDesc.length;
                      const combined =
                        compDesc.slice(0, start) + pasted + compDesc.slice(end);
                      const capped = clampChars(combined, COMPLAINT_MAX_CHARS);
                      setCompDesc(capped);
                      setCompLimitNotice(combined.length > COMPLAINT_MAX_CHARS);
                    }}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const capped = clampChars(raw, COMPLAINT_MAX_CHARS);
                      setCompDesc(capped);
                      setCompLimitNotice(raw.length > COMPLAINT_MAX_CHARS);
                    }}
                    placeholder="Extra details (max 200 characters)..."
                    style={{
                      overflow: "hidden",
                      resize: "none",
                      minHeight: "64px",
                    }}
                    className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-medium ${
                        compLimitNotice
                          ? darkMode
                            ? "text-amber-400"
                            : "text-amber-700"
                          : "invisible"
                      }`}
                    >
                      Complaint {COMPLAINT_MAX_CHARS} characters mein hi
                      likhein.
                    </span>
                    <span
                      className={`text-[11px] ${
                        compDesc.length >= COMPLAINT_MAX_CHARS
                          ? darkMode
                            ? "text-amber-400 font-semibold"
                            : "text-amber-700 font-semibold"
                          : subTextCls
                      }`}
                    >
                      {compDesc.length}/{COMPLAINT_MAX_CHARS}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingComp}
                  className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-medium"
                >
                  {submittingComp ? "Submitting..." : "Submit Complaint"}
                </button>
              </form>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`text-lg font-bold ${headingCls}`}>
                  My Complaint Status
                </h3>
                <span className={`text-xs ${subTextCls}`}>
                  Auto-updates every 20 sec
                </span>
              </div>
              {loading ? (
                <p className={subTextCls}>Loading...</p>
              ) : complaints.length === 0 ? (
                <p
                  className={`text-sm p-4 rounded-xl border ${cardCls} ${subTextCls}`}
                >
                  No complaints raised yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {complaints.map((c) => {
                    const status = c.status || "Pending";
                    return (
                      <div
                        key={c._id}
                        className={`p-4 rounded-xl border ${cardCls}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`font-semibold ${headingCls}`}>
                            {c.title}
                          </span>
                          {status === "Resolved" ? (
                            <div
                              className={`inline-flex items-center gap-1 border-2 px-2.5 py-0.5 rounded-md font-extrabold text-[10px] uppercase tracking-widest -rotate-2 select-none ${
                                darkMode
                                  ? "border-emerald-500 text-emerald-300 bg-emerald-950/60"
                                  : "border-emerald-600 text-emerald-700 bg-emerald-50"
                              }`}
                            >
                              <CheckCircle2 size={12} /> Resolved
                            </div>
                          ) : (
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge(
                                status,
                              )}`}
                            >
                              {status}
                            </span>
                          )}
                        </div>
                        <p className={`text-xs mb-2 ${subTextCls}`}>
                          {c.category} {c.description && `• ${c.description}`}
                        </p>

                        {c.assignedWorker?.name ? (
                          <div
                            className={`mt-2 border rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              darkMode
                                ? "bg-blue-950/40 border-blue-900"
                                : "bg-blue-50 border-blue-100"
                            }`}
                          >
                            <div>
                              <p
                                className={`text-xs font-semibold ${
                                  darkMode ? "text-blue-300" : "text-blue-600"
                                }`}
                              >
                                Assigned Worker
                              </p>
                              <p
                                className={`text-sm font-medium ${headingCls}`}
                              >
                                {c.assignedWorker.name} ({c.assignedWorker.role}
                                )
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {c.assignedWorker.phone && (
                                <a
                                  href={`tel:${c.assignedWorker.phone}`}
                                  className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-2 rounded-lg"
                                >
                                  <Phone size={14} /> {c.assignedWorker.phone}
                                </a>
                              )}
                              {status === "Assigned" && (
                                <button
                                  onClick={() => openResolveModal(c)}
                                  className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-2 rounded-lg"
                                >
                                  <CheckCircle2 size={14} /> Mark as Resolved
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <p
                            className={`text-xs ${
                              darkMode ? "text-amber-400" : "text-amber-700"
                            }`}
                          >
                            Worker assignment pending...
                          </p>
                        )}

                        {c.feedback && (
                          <div
                            className={`mt-2 border rounded-lg px-3 py-2 text-xs flex items-start gap-1.5 ${
                              darkMode
                                ? "bg-emerald-950/50 border-emerald-800 text-emerald-200"
                                : "bg-emerald-50 border-emerald-200 text-emerald-900"
                            }`}
                          >
                            <MessageSquare
                              size={14}
                              className="shrink-0 mt-0.5 text-emerald-500"
                            />
                            <span>
                              <strong>Your Feedback:</strong> {c.feedback}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== OWNER: CLUBHOUSE ===== */}
        {user.role === "owner" && activeTab === "clubhouse" && (
          <Clubhouse
            user={user}
            darkMode={darkMode}
            showToast={showToast}
            initialTab="logs"
          />
        )}

        {/* ===== OWNER: SOCIETY MAINTENANCE ===== */}
        {user.role === "owner" && activeTab === "society-maintenance" && (
          <SocietyMaintenance
            user={user}
            darkMode={darkMode}
            showToast={showToast}
          />
        )}

        {/* ===== OWNER: ACCOUNT SETTINGS ===== */}
        {user.role === "owner" && activeTab === "account-settings" && (
          <div className="w-full max-w-5xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className={`text-2xl font-bold ${headingCls}`}>
                  Account Settings
                </h2>
                <p className={`text-sm ${subTextCls}`}>
                  Dwarkesh Grand • Unit {user.unitNumber} • Security & Profile
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1.5 rounded-full border self-start sm:self-auto ${
                  darkMode
                    ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                Active Phone: {user.phone}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className={`rounded-xl border p-5 space-y-4 ${cardCls}`}>
                <div>
                  <h3 className={`text-base font-bold ${headingCls}`}>
                    Update Mobile Number
                  </h3>
                  <p className={`text-xs ${subTextCls}`}>
                    Current registered number:{" "}
                    <span className="font-semibold">{user.phone}</span>
                  </p>
                </div>
                <form
                  onSubmit={handleUpdatePhone}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                >
                  <div className="relative flex-1">
                    <Phone
                      size={15}
                      className="absolute left-3 top-2.5 text-slate-400"
                    />
                    <input
                      type="text"
                      maxLength={10}
                      value={editPhone}
                      onChange={(e) =>
                        setEditPhone(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="Enter 10-digit mobile number"
                      className={`w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${inputCls}`}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingPhone || editPhone === user.phone}
                    className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium shrink-0"
                  >
                    {savingPhone ? "Saving..." : "Update Number"}
                  </button>
                </form>
              </div>

              <div
                className={`rounded-xl border p-5 flex items-center justify-between gap-4 ${cardCls}`}
              >
                <div>
                  <h3 className={`text-base font-bold ${headingCls}`}>
                    Reset M-PIN
                  </h3>
                  <p className={`text-xs ${subTextCls}`}>
                    Apna login M-PIN yahan se reset kar payenge (Coming soon)
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border shrink-0 ${
                    darkMode
                      ? "bg-slate-800 text-slate-400 border-slate-700"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  Soon
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Admin View Family & Rentals Modal */}
      {viewingFamily && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-30">
          <div
            className={`rounded-xl p-5 w-full max-w-md shadow-xl border ${cardCls}`}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className={`font-bold text-lg ${headingCls}`}>
                {viewingFamily.houseNumber || viewingFamily.flatNumber} —
                Residents
              </h3>
              <button
                onClick={() => setViewingFamily(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={20} />
              </button>
            </div>

            <div
              className={`border rounded-lg px-3 py-2 mb-4 text-xs flex items-center justify-between ${occupancyBadgeClass(
                viewingFamily.occupancyStatus,
              )}`}
            >
              <span className="font-bold">
                {formatOccupancy(viewingFamily.occupancyStatus)}
              </span>
              <span>{getOccupancyNote(viewingFamily.occupancyStatus)}</span>
            </div>

            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              <div>
                <div
                  className={`text-xs font-semibold px-3 py-1.5 rounded-t-lg border flex items-center justify-between ${
                    darkMode
                      ? "text-emerald-300 bg-emerald-950/60 border-emerald-800"
                      : "text-emerald-800 bg-emerald-50 border-emerald-200"
                  }`}
                >
                  <span>Family Members</span>
                  <span>{viewingSplit.family.length}</span>
                </div>
                <div
                  className={`divide-y border border-t-0 rounded-b-lg ${
                    darkMode
                      ? "border-slate-700 divide-slate-800"
                      : "border-slate-200 divide-slate-100"
                  }`}
                >
                  {viewingSplit.family.length === 0 ? (
                    <p className={`p-3 text-xs ${subTextCls}`}>
                      No family members listed yet.
                    </p>
                  ) : (
                    viewingSplit.family.map(({ member, idx }) => (
                      <div
                        key={idx}
                        className="px-3 py-2 flex items-center justify-between text-sm"
                      >
                        <span className={`font-medium ${headingCls}`}>
                          {typeof member === "string"
                            ? member
                            : member?.name || "Unnamed"}
                        </span>
                        <span
                          className={`text-xs border px-2 py-0.5 rounded-full ${
                            darkMode
                              ? "bg-emerald-950/60 text-emerald-300 border-emerald-800"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {typeof member === "string"
                            ? "Member"
                            : member?.relation || "Member"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <div
                  className={`text-xs font-semibold px-3 py-1.5 rounded-t-lg border flex items-center justify-between ${
                    darkMode
                      ? "text-blue-300 bg-blue-950/60 border-blue-800"
                      : "text-blue-800 bg-blue-50 border-blue-200"
                  }`}
                >
                  <span>Rentals / Tenants</span>
                  <span>{viewingSplit.rentals.length}</span>
                </div>
                <div
                  className={`divide-y border border-t-0 rounded-b-lg ${
                    darkMode
                      ? "border-blue-900/70 divide-slate-800"
                      : "border-blue-200 divide-slate-100"
                  }`}
                >
                  {viewingSplit.rentals.length === 0 ? (
                    <p className={`p-3 text-xs ${subTextCls}`}>
                      No rentals/tenants listed yet.
                    </p>
                  ) : (
                    viewingSplit.rentals.map(({ member, idx }) => {
                      const name =
                        typeof member === "string"
                          ? member
                          : member?.name || "Unnamed";
                      const hasAadhaar =
                        typeof member !== "string" &&
                        Boolean(member?.aadhaarCard);

                      return (
                        <div
                          key={idx}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-sm"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`font-medium ${headingCls}`}>
                              {name}
                            </span>
                            <span
                              className={`text-xs border px-2 py-0.5 rounded-full ${
                                darkMode
                                  ? "bg-blue-950/60 text-blue-300 border-blue-800"
                                  : "bg-blue-50 text-blue-700 border-blue-200"
                              }`}
                            >
                              Rental
                            </span>
                          </div>

                          {hasAadhaar ? (
                            <button
                              type="button"
                              onClick={() =>
                                setViewingAadhaar({
                                  name,
                                  data: member.aadhaarCard,
                                  fileName:
                                    member.aadhaarFileName || "ID Document",
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shrink-0"
                            >
                              <Eye size={13} /> View Document
                            </button>
                          ) : (
                            <span className={`text-[11px] ${subTextCls}`}>
                              No Document
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button
                onClick={() => setViewingFamily(null)}
                className="px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {viewingAadhaar && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div
            className={`rounded-xl p-5 w-full max-w-lg shadow-2xl border ${cardCls}`}
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className={`font-bold text-base ${headingCls}`}>
                  Tenant Document — {viewingAadhaar.name}
                </h3>
                <p className={`text-xs ${subTextCls}`}>
                  {viewingAadhaar.fileName}
                </p>
              </div>
              <button
                onClick={() => setViewingAadhaar(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X size={20} />
              </button>
            </div>

            <div
              className={`rounded-lg border overflow-hidden flex items-center justify-center max-h-[65vh] ${
                darkMode
                  ? "bg-slate-950 border-slate-800"
                  : "bg-slate-100 border-slate-200"
              }`}
            >
              {viewingAadhaar.data.startsWith("data:application/pdf") ? (
                <iframe
                  src={viewingAadhaar.data}
                  title="Tenant PDF"
                  className="w-full h-[60vh]"
                />
              ) : (
                <img
                  src={viewingAadhaar.data}
                  alt={`Document of ${viewingAadhaar.name}`}
                  className="max-h-[60vh] w-auto object-contain"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <a
                href={viewingAadhaar.data}
                download={viewingAadhaar.fileName || "tenant_document"}
                className={`px-4 py-2 text-sm rounded-lg border font-medium ${
                  darkMode
                    ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Download
              </a>
              <button
                onClick={() => setViewingAadhaar(null)}
                className="px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Unit Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-30">
          <div
            className={`rounded-xl p-5 w-full max-w-sm shadow-xl border ${cardCls}`}
          >
            <h3 className={`font-bold text-lg mb-4 ${headingCls}`}>
              Update {editing.houseNumber || editing.flatNumber}
            </h3>
            <label className="block text-sm font-medium mb-1">
              Number of Family Members
            </label>
            <input
              type="number"
              value={familyMembersCount}
              onChange={(e) => setFamilyMembersCount(e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 mb-3 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
            />
            <label className="block text-sm font-medium mb-1">
              Occupancy Status
            </label>
            <select
              value={occupancyStatus}
              onChange={(e) => setOccupancyStatus(e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 mb-5 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
            >
              <option value="">-- Select --</option>
              <option value="owner_residing">Owner Residing</option>
              <option value="rented">Rented</option>
              <option value="vacant">Vacant</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditing(null)}
                className={`px-4 py-2 text-sm rounded-lg ${
                  darkMode ? "hover:bg-slate-800" : "hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                className="px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Assign / Re-assign Worker Modal */}
      {assigning && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-30">
          <div
            className={`rounded-xl p-5 w-full max-w-sm shadow-xl border ${cardCls}`}
          >
            <h3 className={`font-bold text-lg mb-3 ${headingCls}`}>
              {(assigning.status || "Pending") === "Pending"
                ? "Assign Worker"
                : "Re-assign Worker"}{" "}
              ({assigning.unitNumber})
            </h3>
            <label className="block text-sm font-medium mb-1">
              Worker Name
            </label>
            <input
              type="text"
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              placeholder="e.g. Ramesh Kumar"
              className={`w-full border rounded-lg px-3 py-2 mb-3 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
            />
            <label className="block text-sm font-medium mb-1">
              Worker Role
            </label>
            <select
              value={workerRole}
              onChange={(e) => setWorkerRole(e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 mb-3 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
            >
              <option>Plumber</option>
              <option>Electrician</option>
              <option>Carpenter</option>
              <option>Cleaner</option>
              <option>Guard</option>
            </select>
            <label className="block text-sm font-medium mb-1">
              Worker Contact Number
            </label>
            <input
              type="text"
              value={workerPhone}
              onChange={(e) => setWorkerPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className={`w-full border rounded-lg px-3 py-2 mb-5 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setAssigning(null)}
                className={`px-4 py-2 text-sm rounded-lg ${
                  darkMode ? "hover:bg-slate-800" : "hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={saveAssign}
                className="px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg"
              >
                Save & Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Owner Resolve with Feedback Modal */}
      {resolving && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-30">
          <div
            className={`rounded-xl p-5 w-full max-w-sm shadow-xl border ${cardCls}`}
          >
            <h3 className={`font-bold text-lg mb-1 ${headingCls}`}>
              Resolve Complaint
            </h3>
            <p className={`text-xs mb-3 ${subTextCls}`}>{resolving.title}</p>
            <label className="block text-sm font-medium mb-1">
              Feedback (required, max 50 chars)
            </label>
            <textarea
              ref={feedbackRef}
              rows={3}
              maxLength={FEEDBACK_MAX_CHARS}
              value={feedback}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              onPaste={(e) => {
                e.preventDefault();
                const pasted = e.clipboardData?.getData("text") || "";
                const el = e.currentTarget;
                const start = el.selectionStart ?? feedback.length;
                const end = el.selectionEnd ?? feedback.length;
                const combined =
                  feedback.slice(0, start) + pasted + feedback.slice(end);
                const capped = clampChars(combined, FEEDBACK_MAX_CHARS);
                setFeedback(capped);
                setFeedbackLimitNotice(combined.length > FEEDBACK_MAX_CHARS);
              }}
              onChange={(e) => {
                const raw = e.target.value;
                const capped = clampChars(raw, FEEDBACK_MAX_CHARS);
                setFeedback(capped);
                setFeedbackLimitNotice(raw.length > FEEDBACK_MAX_CHARS);
              }}
              placeholder="Kaam kaisa hua? (max 50 chars)"
              style={{
                overflow: "hidden",
                resize: "none",
                minHeight: "84px",
              }}
              className={`w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${inputCls}`}
            />
            <div className="flex items-center justify-between gap-2 mt-1 mb-3">
              <span
                className={`text-[11px] font-medium ${
                  feedbackLimitNotice
                    ? darkMode
                      ? "text-amber-400"
                      : "text-amber-700"
                    : "invisible"
                }`}
              >
                Feedback {FEEDBACK_MAX_CHARS} characters mein hi likhein.
              </span>
              <span
                className={`text-[11px] ${
                  feedback.length >= FEEDBACK_MAX_CHARS
                    ? darkMode
                      ? "text-amber-400 font-semibold"
                      : "text-amber-700 font-semibold"
                    : subTextCls
                }`}
              >
                {feedback.length}/{FEEDBACK_MAX_CHARS}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setResolving(null)}
                className={`px-4 py-2 text-sm rounded-lg ${
                  darkMode ? "hover:bg-slate-800" : "hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                onClick={confirmResolve}
                className="px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-medium"
              >
                Submit & Resolve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
