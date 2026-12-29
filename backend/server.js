const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
app.use(cors());
// Base64 Aadhaar image/PDF upload ke liye limit badhayi gayi hai
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || "society_app_prod";

let db;

async function connectDB() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DB_NAME);
  console.log(`Connected to MongoDB database: ${DB_NAME}`);
}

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
    const filter = req.query.unitNumber ? { unitNumber: req.query.unitNumber } : {};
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

    if (!updated) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    res.json(updated);
  } catch (err) {
    console.error("Complaint update error:", err);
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