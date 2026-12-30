const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
app.use(cors());
// Base64 ID/PDF upload ke liye limit badhayi gayi hai
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || "society_app_prod";

const DEFAULT_MAINTENANCE_AMOUNT = 1750;
const MAX_CLUB_CAPACITY = 4;

let db;

async function connectDB() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DB_NAME);
  console.log(`Connected to MongoDB database: ${DB_NAME}`);
}

const isValidObjectId = (id) => ObjectId.isValid(String(id || ""));

const escapeRegex = (str) =>
  String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const unitFilter = (unitNumber) => ({
  $regex: `^${escapeRegex(String(unitNumber).trim())}$`,
  $options: "i",
});

const getLocalDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatPaidDateTime = (date = new Date()) => {
  const paidOn = getLocalDateKey(date);
  const paidTime = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  return { paidAt: date, paidOn, paidTime };
};

// ================= SORTING HELPERS =================

// Flats sort: G-9, F-9, S-9, T-9 -> G-10, F-10, S-10, T-10
const FLOOR_ORDER = { G: 1, F: 2, S: 3, T: 4 };

const sortFlats = (list) => {
  return list.sort((a, b) => {
    const strA = String(a.flatNumber || "").trim().toUpperCase();
    const strB = String(b.flatNumber || "").trim().toUpperCase();

    const matchA = strA.match(/^([A-Z]+)[-\s]*(\d+)([A-Z]*)$/);
    const matchB = strB.match(/^([A-Z]+)[-\s]*(\d+)([A-Z]*)$/);

    if (matchA && matchB) {
      const numA = parseInt(matchA[2], 10);
      const numB = parseInt(matchB[2], 10);
      if (numA !== numB) return numA - numB;

      const floorA = FLOOR_ORDER[matchA[1]] || 99;
      const floorB = FLOOR_ORDER[matchB[1]] || 99;
      if (floorA !== floorB) return floorA - floorB;

      return matchA[3].localeCompare(matchB[3]);
    }

    return strA.localeCompare(strB, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
};

// Houses sort: 1, 2, 3, ..., 112, 112A, 114...
const sortHouses = (list) => {
  return list.sort((a, b) => {
    const strA = String(a.houseNumber || "").trim().toUpperCase();
    const strB = String(b.houseNumber || "").trim().toUpperCase();

    const matchA = strA.match(/^(\d+)([A-Z]*)$/);
    const matchB = strB.match(/^(\d+)([A-Z]*)$/);

    if (matchA && matchB) {
      const numA = parseInt(matchA[1], 10);
      const numB = parseInt(matchB[1], 10);
      if (numA !== numB) return numA - numB;

      return matchA[2].localeCompare(matchB[2]);
    }

    return strA.localeCompare(strB, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
};

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true, db: DB_NAME });
});

// ================= LOGIN (Dummy OTP Mode) =================
app.post("/api/login", async (req, res) => {
  try {
    const { phone, otp, role } = req.body;

    if (otp !== "1234") {
      return res.status(401).json({ error: "Invalid OTP. Use 1234." });
    }

    // Admin login
    if (role === "admin" && phone === "9999999999") {
      return res.json({
        role: "admin",
        name: "Admin",
        phone,
      });
    }

    // Dummy Flat Owner login (G-12A)
    if (role === "owner" && phone === "8888888888") {
      const flat = await db.collection("flats").findOne({ flatNumber: "G-12A" });
      return res.json({
        role: "owner",
        name: flat?.ownerName || "Adesh Dubey",
        phone: flat?.ownerPhone || phone,
        unitType: "flats",
        unitNumber: "G-12A",
        occupancyStatus: flat?.occupancyStatus || "owner_residing",
        clubhouseMonthlyLimit: flat?.clubhouseMonthlyLimit ?? 4,
        familyMembers: Array.isArray(flat?.familyMembers) ? flat.familyMembers : [],
      });
    }

    // Dummy House Owner login (Unit 46)
    if (role === "owner" && phone === "7777777777") {
      const house = await db.collection("houses").findOne({ houseNumber: "46" });
      return res.json({
        role: "owner",
        name: house?.ownerName || "House 46 Owner",
        phone: house?.ownerPhone || phone,
        unitType: "houses",
        unitNumber: "46",
        occupancyStatus: house?.occupancyStatus || "owner_residing",
        clubhouseMonthlyLimit: house?.clubhouseMonthlyLimit ?? 4,
        familyMembers: Array.isArray(house?.familyMembers)
          ? house.familyMembers
          : [{ name: house?.ownerName || "House 46 Owner", relation: "Owner" }],
      });
    }

    // Real Owner login by registered phone number
    const house = await db.collection("houses").findOne({ ownerPhone: phone });
    if (house) {
      return res.json({
        role: "owner",
        name: house.ownerName || "Owner",
        phone: house.ownerPhone || phone,
        unitType: "houses",
        unitNumber: house.houseNumber,
        occupancyStatus: house.occupancyStatus || "",
        clubhouseMonthlyLimit: house.clubhouseMonthlyLimit ?? 4,
        familyMembers: Array.isArray(house.familyMembers) ? house.familyMembers : [],
      });
    }

    const flat = await db.collection("flats").findOne({ ownerPhone: phone });
    if (flat) {
      return res.json({
        role: "owner",
        name: flat.ownerName || "Owner",
        phone: flat.ownerPhone || phone,
        unitType: "flats",
        unitNumber: flat.flatNumber,
        occupancyStatus: flat.occupancyStatus || "",
        clubhouseMonthlyLimit: flat.clubhouseMonthlyLimit ?? 4,
        familyMembers: Array.isArray(flat.familyMembers) ? flat.familyMembers : [],
      });
    }

    return res.status(404).json({ error: "User not found with this phone number." });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ================= HOUSES =================
app.get("/api/houses", async (req, res) => {
  try {
    const houses = await db.collection("houses").find({}).toArray();
    res.json(sortHouses(houses));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/houses/:id", async (req, res) => {
  try {
    const { numberOfFamilyMembers, occupancyStatus, familyMembers, ownerPhone } = req.body;
    const updateFields = {};

    if (numberOfFamilyMembers !== undefined) {
      updateFields.numberOfFamilyMembers = numberOfFamilyMembers;
    }
    if (occupancyStatus !== undefined) {
      updateFields.occupancyStatus = occupancyStatus;
    }
    if (ownerPhone !== undefined && String(ownerPhone).trim() !== "") {
      updateFields.ownerPhone = String(ownerPhone).trim();
    }
    if (familyMembers !== undefined) {
      updateFields.familyMembers = familyMembers;
      updateFields.numberOfFamilyMembers = Array.isArray(familyMembers)
        ? familyMembers.length
        : numberOfFamilyMembers;
    }

    const result = await db.collection("houses").findOneAndUpdate(
      { houseNumber: req.params.id },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    if (!result) return res.status(404).json({ error: "House not found" });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= FLATS =================
app.get("/api/flats", async (req, res) => {
  try {
    const flats = await db.collection("flats").find({}).toArray();
    res.json(sortFlats(flats));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/flats/:id", async (req, res) => {
  try {
    const { numberOfFamilyMembers, occupancyStatus, familyMembers, ownerPhone } = req.body;
    const updateFields = {};

    if (numberOfFamilyMembers !== undefined) {
      updateFields.numberOfFamilyMembers = numberOfFamilyMembers;
    }
    if (occupancyStatus !== undefined) {
      updateFields.occupancyStatus = occupancyStatus;
    }
    if (ownerPhone !== undefined && String(ownerPhone).trim() !== "") {
      updateFields.ownerPhone = String(ownerPhone).trim();
    }
    if (familyMembers !== undefined) {
      updateFields.familyMembers = familyMembers;
      updateFields.numberOfFamilyMembers = Array.isArray(familyMembers)
        ? familyMembers.length
        : numberOfFamilyMembers;
    }

    const result = await db.collection("flats").findOneAndUpdate(
      { flatNumber: req.params.id },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    if (!result) return res.status(404).json({ error: "Flat not found" });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= COMPLAINTS =================
app.get("/api/complaints", async (req, res) => {
  try {
    const filter = req.query.unitNumber
      ? { unitNumber: unitFilter(req.query.unitNumber) }
      : {};
    const complaints = await db
      .collection("complaints")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/complaints", async (req, res) => {
  try {
    const complaint = {
      ...req.body,
      status: req.body.status || "Pending",
      createdAt: new Date(),
    };
    const result = await db.collection("complaints").insertOne(complaint);
    res.status(201).json({ ...complaint, _id: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/complaints/:id", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid complaint ID" });
    }

    const { status, assignedWorker, feedback } = req.body;
    const updateFields = {};

    if (status) updateFields.status = status;
    if (assignedWorker) updateFields.assignedWorker = assignedWorker;
    if (feedback !== undefined) updateFields.feedback = feedback;
    if (status === "Resolved") updateFields.resolvedAt = new Date();

    const updated = await db.collection("complaints").findOneAndUpdate(
      { _id: new ObjectId(req.params.id) },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    if (!updated) return res.status(404).json({ error: "Complaint not found" });
    res.json(updated);
  } catch (err) {
    console.error("Complaint update error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ================= CLUBHOUSE LOGS (clubhouse_logs) =================
app.get("/api/clubhouse/logs", async (req, res) => {
  try {
    const filter = {};
    if (req.query.unitNumber) {
      filter.unitNumber = unitFilter(req.query.unitNumber);
    }
    if (req.query.date) {
      filter.date = String(req.query.date).trim();
    }

    const logs = await db
      .collection("clubhouse_logs")
      .find(filter)
      .sort({ date: -1, createdAt: -1 })
      .toArray();
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add person entry(ies) under unitNumber + date (4-person concurrent limit)
app.post("/api/clubhouse/logs", async (req, res) => {
  try {
    const { unitNumber, ownerName, date, persons } = req.body;
    if (!unitNumber || !date || !Array.isArray(persons) || persons.length === 0) {
      return res
        .status(400)
        .json({ error: "unitNumber, date, and persons array are required." });
    }

    const cleanUnit = String(unitNumber).trim();
    const cleanDate = String(date).trim();
    const col = db.collection("clubhouse_logs");

    const existing = await col.findOne({
      unitNumber: unitFilter(cleanUnit),
      date: cleanDate,
    });
    const currentInside = existing
      ? (existing.persons || []).filter((p) => !p.exitTime).length
      : 0;

    if (currentInside + persons.length > MAX_CLUB_CAPACITY) {
      return res.status(400).json({
        error: "4 person already in club (per-day limit 4 person at a time as per rule).",
      });
    }

    const formattedPersons = persons.map((p) => ({
      _id: new ObjectId(),
      name: String(p.name || "").trim(),
      relation: String(p.relation || "Family").trim(),
      zone: String(p.zone || "Clubhouse Lounge").trim(),
      entryTime: String(p.entryTime || "").trim(),
      exitTime: p.exitTime || null,
    }));

    if (!existing) {
      const doc = {
        unitNumber: cleanUnit,
        ownerName: String(ownerName || "").trim(),
        date: cleanDate,
        persons: formattedPersons,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const inserted = await col.insertOne(doc);
      return res.status(201).json({ ...doc, _id: inserted.insertedId });
    }

    const updated = await col.findOneAndUpdate(
      { _id: existing._id },
      {
        $push: { persons: { $each: formattedPersons } },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: "after" }
    );
    res.status(201).json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark exitTime for a specific person inside a clubhouse log doc
app.put("/api/clubhouse/logs/:logId/person/:personId/exit", async (req, res) => {
  try {
    const { logId, personId } = req.params;
    if (!isValidObjectId(logId) || !isValidObjectId(personId)) {
      return res.status(400).json({ error: "Invalid logId or personId" });
    }

    const updated = await db.collection("clubhouse_logs").findOneAndUpdate(
      { _id: new ObjectId(logId), "persons._id": new ObjectId(personId) },
      {
        $set: {
          "persons.$.exitTime":
            req.body.exitTime || new Date().toLocaleTimeString("en-IN"),
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) return res.status(404).json({ error: "Log or person not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= CLUBHOUSE BOOKINGS (clubhouse_bookings) =================
app.get("/api/clubhouse/bookings", async (req, res) => {
  try {
    const filter = {};
    if (req.query.unitNumber) {
      filter.unitNumber = unitFilter(req.query.unitNumber);
    }
    const bookings = await db
      .collection("clubhouse_bookings")
      .find(filter)
      .sort({ requestedAt: -1, createdAt: -1 })
      .toArray();
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/clubhouse/booked-dates", async (req, res) => {
  try {
    const booked = await db
      .collection("clubhouse_bookings")
      .find({ status: "Booked" }, { projection: { eventDate: 1, _id: 0 } })
      .toArray();
    const uniqueDates = [...new Set(booked.map((b) => b.eventDate).filter(Boolean))];
    res.json(uniqueDates);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/clubhouse/bookings", async (req, res) => {
  try {
    const {
      unitNumber,
      ownerName,
      ownerPhone,
      eventType,
      guests,
      eventDate,
      timeSlot,
      notes,
    } = req.body;

    if (!unitNumber || !eventDate || !timeSlot) {
      return res
        .status(400)
        .json({ error: "unitNumber, eventDate, and timeSlot are required." });
    }

    const cleanDate = String(eventDate).trim();
    const alreadyBooked = await db.collection("clubhouse_bookings").findOne({
      eventDate: cleanDate,
      status: "Booked",
    });
    if (alreadyBooked) {
      return res.status(400).json({ error: "Yeh date pehle se booked hai." });
    }

    const now = new Date();
    const doc = {
      unitNumber: String(unitNumber).trim(),
      ownerName: String(ownerName || "").trim(),
      ownerPhone: String(ownerPhone || "").trim(),
      eventType: String(eventType || "Party").trim(),
      guests: Number(guests) || 1,
      eventDate: cleanDate,
      timeSlot: String(timeSlot).trim(),
      status: "Requested",
      requestedAt: now,
      confirmedAt: null,
      rejectedAt: null,
      cancelledAt: null,
      rejectionReason: "",
      notes: String(notes || "").trim(),
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("clubhouse_bookings").insertOne(doc);
    res.status(201).json({ ...doc, _id: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/clubhouse/bookings/:id", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const { status, rejectionReason } = req.body;
    const allowed = ["Requested", "Booked", "Rejected", "Cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: "Invalid booking status" });
    }

    const now = new Date();
    const updateFields = { status, updatedAt: now };

    if (status === "Booked") updateFields.confirmedAt = now;
    if (status === "Rejected") {
      updateFields.rejectedAt = now;
      updateFields.rejectionReason = String(rejectionReason || "").trim();
    }
    if (status === "Cancelled") updateFields.cancelledAt = now;

    const updated = await db.collection("clubhouse_bookings").findOneAndUpdate(
      { _id: new ObjectId(req.params.id) },
      { $set: updateFields },
      { returnDocument: "after" }
    );

    if (!updated) return res.status(404).json({ error: "Booking not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= SOCIETY MAINTENANCE (society_maintenance) =================
app.get("/api/maintenance", async (req, res) => {
  try {
    const filter = {};
    if (req.query.unitNumber) {
      filter.unitNumber = unitFilter(req.query.unitNumber);
    }
    if (req.query.year) {
      const yr = Number(req.query.year);
      if (!Number.isNaN(yr)) {
        filter.$or = [{ year: yr }, { year: String(yr) }];
      }
    }

    const records = await db
      .collection("society_maintenance")
      .find(filter)
      .sort({ dueDate: 1 })
      .toArray();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/maintenance/:id/pay", async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid maintenance ID" });
    }

    const col = db.collection("society_maintenance");
    const record = await col.findOne({ _id: new ObjectId(req.params.id) });
    if (!record) {
      return res.status(404).json({ error: "Maintenance record not found" });
    }

    const paidMeta = formatPaidDateTime(new Date());
    let nextStatus = "On Time";
    if (record.status === "Delayed" || paidMeta.paidOn > record.dueDate) {
      nextStatus = "Delayed Paid";
    } else if (paidMeta.paidOn < record.dueDate) {
      nextStatus = "Early Pay";
    }

    const updated = await col.findOneAndUpdate(
      { _id: record._id },
      {
        $set: {
          status: nextStatus,
          ...paidMeta,
          amount: Number(record.amount ?? DEFAULT_MAINTENANCE_AMOUNT),
          updatedAt: paidMeta.paidAt,
        },
      },
      { returnDocument: "after" }
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/maintenance/pay-upcoming", async (req, res) => {
  try {
    const { unitNumber, ownerName, year, month, dueDate, amount } = req.body;
    if (!unitNumber || !month || !dueDate) {
      return res
        .status(400)
        .json({ error: "unitNumber, month, and dueDate are required." });
    }

    const col = db.collection("society_maintenance");
    const cleanUnit = String(unitNumber).trim();
    const cleanMonth = String(month).trim();
    const cleanDueDate = String(dueDate).trim();
    const paidMeta = formatPaidDateTime(new Date());
    const nextStatus = paidMeta.paidOn < cleanDueDate ? "Early Pay" : "On Time";

    const existing = await col.findOne({
      unitNumber: unitFilter(cleanUnit),
      month: cleanMonth,
    });

    if (existing) {
      const updated = await col.findOneAndUpdate(
        { _id: existing._id },
        {
          $set: {
            status: nextStatus,
            ...paidMeta,
            updatedAt: paidMeta.paidAt,
          },
        },
        { returnDocument: "after" }
      );
      return res.json(updated);
    }

    const doc = {
      unitNumber: cleanUnit,
      ownerName: String(ownerName || "").trim(),
      year: Number(year) || Number(cleanDueDate.slice(0, 4)),
      month: cleanMonth,
      amount: Number(amount ?? DEFAULT_MAINTENANCE_AMOUNT),
      dueDate: cleanDueDate,
      status: nextStatus,
      ...paidMeta,
      receiptUrl: "",
      createdAt: paidMeta.paidAt,
      updatedAt: paidMeta.paidAt,
    };

    const result = await col.insertOne(doc);
    res.status(201).json({ ...doc, _id: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err);
  });