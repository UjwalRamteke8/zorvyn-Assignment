import Record from "../models/Record.js";

// @desc    Get all records
export const getRecords = async (req, res) => {
  const records = await Record.find().sort({ date: -1 });
  res.status(200).json({ success: true, count: records.length, data: records });
};

// @desc    Create a record
export const createRecord = async (req, res) => {
  try {
    const newRecord = await Record.create(req.body);
    res.status(201).json({ success: true, message: "Record created successfully", data: newRecord });
  } catch (error) {
    res.status(400).json({ success: false, message: "Failed to create record", error: error.message });
  }
};

// @desc    Update a record
export const updateRecord = async (req, res) => {
  const record = await Record.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });

  if (!record) {
    return res.status(404).json({ success: false, message: "Record not found" });
  }

  res.status(200).json({ success: true, message: "Record updated", data: record });
};

// @desc    Delete a record
export const deleteRecord = async (req, res) => {
  const record = await Record.findByIdAndDelete(req.params.id);

  if (!record) {
    return res.status(404).json({ success: false, message: "Record not found" });
  }

  res.status(200).json({ success: true, message: "Record deleted successfully" });
};