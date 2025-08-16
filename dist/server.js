"use strict";
// server.ts
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importStar(require("mongoose"));
const cors_1 = __importDefault(require("cors"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/inventory";
// Middleware
app.use(express_1.default.json());
app.use((0, cors_1.default)({
    origin: ['http://localhost:5173', 'https://inventory-f.vercel.app']
}));
// ================== Mongoose Schemas ===================
// Item Schema
const itemSchema = new mongoose_1.Schema({
    name: { type: String, required: true },
    sku: { type: String, required: true },
    category: { type: String },
    description: { type: String },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    status: { type: String, default: "In Stock" },
}, { timestamps: true });
const Item = mongoose_1.default.model('Item', itemSchema);
;
module.exports = Item;
// Issue Schema
const issueSchema = new mongoose_1.Schema({
    item: { type: mongoose_1.Schema.Types.ObjectId, ref: "Item", required: true },
    quantity: { type: Number, required: true },
    issueDate: { type: Date, required: true },
}, { timestamps: true });
const Issue = (0, mongoose_1.model)("Issue", issueSchema);
// ================== Routes ===================
// ✅ GET all items
app.get("/items", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const items = yield Item.find();
    res.json(items);
}));
// ✅ GET single item by ID
app.get("/items/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const item = yield Item.findById(req.params.id);
        if (!item)
            return res.status(404).json({ error: "Item not found" });
        res.json(item);
    }
    catch (_a) {
        res.status(400).json({ error: "Invalid ID format" });
    }
}));
// ✅ POST create new item
app.post("/items", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const newItem = new Item(req.body);
        const savedItem = yield newItem.save();
        res
            .status(201)
            .json({ message: "Item created successfully", item: savedItem });
    }
    catch (error) {
        res.status(400).json({ error: "Failed to create item", details: error });
    }
}));
// ✅ PUT update item
app.put("/items/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const updatedItem = yield Item.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
        });
        if (!updatedItem)
            return res.status(404).json({ error: "Item not found" });
        if (updatedItem.quantity === 0) {
            updatedItem.status = "Out of Stock";
            yield updatedItem.save();
        }
        res.json({ message: "Item updated successfully", item: updatedItem });
    }
    catch (_a) {
        res.status(400).json({ error: "Update failed" });
    }
}));
// ✅ DELETE item
app.delete("/items/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deletedItem = yield Item.findByIdAndDelete(req.params.id);
        if (!deletedItem)
            res.status(404).json({ error: "Item not found" });
        res.json({ message: "Item deleted successfully" });
    }
    catch (_a) {
        res.status(400).json({ error: "Delete failed" });
    }
}));
// ✅ POST issue item
app.post("/issue/:itemId", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { quantity, issueDate } = req.body;
    const itemId = req.params.itemId;
    try {
        const item = yield Item.findById(itemId);
        if (!item)
            return res.status(404).json({ error: "Item not found" });
        if (quantity > item.quantity) {
            res.status(400).json({ error: "Issue quantity exceeds stock" });
        }
        item.quantity -= quantity;
        if (item.quantity === 0)
            item.status = "Out of Stock";
        yield item.save();
        const newIssue = new Issue({
            item: item._id,
            quantity,
            issueDate: issueDate ? new Date(issueDate) : new Date(),
        });
        const savedIssue = yield newIssue.save();
        res.json({ message: "Item issued successfully", issued: savedIssue });
    }
    catch (error) {
        res.status(400).json({ error: "Issue failed", details: error });
    }
}));
// ✅ GET issue summary
app.get("/issue-summary", (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const summary = yield Issue.aggregate([
            {
                $group: {
                    _id: "$item",
                    totalIssued: { $sum: "$quantity" },
                },
            },
            {
                $lookup: {
                    from: "items",
                    localField: "_id",
                    foreignField: "_id",
                    as: "itemDetails",
                },
            },
            { $unwind: "$itemDetails" },
            {
                $project: {
                    itemName: "$itemDetails.name",
                    sku: "$itemDetails.sku",
                    totalIssued: 1,
                },
            },
        ]);
        res.json(summary);
    }
    catch (_a) {
        res.status(500).json({ error: "Summary fetch failed" });
    }
}));
// ================== Server ===================
mongoose_1.default
    .connect(MONGODB_URI)
    .then(() => {
    console.log("✅ Connected to MongoDB");
    app.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
})
    .catch((err) => {
    console.error("❌ MongoDB connection failed:", err);
});
