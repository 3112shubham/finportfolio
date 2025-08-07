const db = require("../models");
const Transaction = db.transactions;

// Create and Save a new Transaction
exports.create = async (req, res) => {
  try {
    // Validate request
    if (!req.body.type || !req.body.assetId) {
      return res.status(400).send({
        message: "Transaction type and asset ID are required"
      });
    }

    // Create a Transaction
    const transaction = {
      type: req.body.type,
      quantity: req.body.quantity,
      pricePerUnit: req.body.pricePerUnit,
      totalAmount: req.body.quantity * req.body.pricePerUnit,
      assetId: req.body.assetId
    };

    // Save Transaction in the database
    const data = await Transaction.create(transaction);
    res.send(data);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while creating the Transaction."
    });
  }
};

// Retrieve all Transactions for an Asset
exports.findAllForAsset = async (req, res) => {
  try {
    const assetId = req.params.assetId;
    
    const data = await Transaction.findAll({ 
      where: { assetId: assetId },
      order: [['tDate', 'DESC']]
    });
    
    res.send(data);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while retrieving transactions."
    });
  }
};

// Find a single Transaction with an id
exports.findOne = async (req, res) => {
  try {
    const id = req.params.id;
    const data = await Transaction.findByPk(id, { include: ["asset"] });
    
    if (data) {
      res.send(data);
    } else {
      res.status(404).send({
        message: `Cannot find Transaction with id=${id}.`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Error retrieving Transaction with id=" + id
    });
  }
};